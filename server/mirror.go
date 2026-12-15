package main

// Live copies of all data in extra folders ("mirrors").
//
// Every folder mounted into /mirrors/<name> receives, a moment after each change:
//
//	checkthat.db        a consistent copy of the whole database
//	checkthat.json      the same tasks, countdowns and calendars as readable JSON
//	historie/<day>.db   the state at the end of each day with changes, kept for 14 days
//
// Copying runs in its own goroutine, so a slow or unavailable folder (an
// unmounted NAS, say) never delays sync. Failed folders are retried every
// minute and reported by /api/v1/health and `checkthat status`.

import (
	"bufio"
	"bytes"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

const (
	mirrorDBFile   = "checkthat.db"
	mirrorJSONFile = "checkthat.json"
	historyDir     = "historie"
	settleDelay    = time.Second      // let a burst of changes finish before copying
	retryInterval  = 60 * time.Second // how often failed or newly added folders are retried
)

type MirrorState struct {
	Name     string  `json:"name"`
	OK       bool    `json:"ok"`
	LastCopy *string `json:"last_copy"`
	Error    *string `json:"error"`
}

type Mirrors struct {
	db           *sql.DB
	root         string
	historyDays  int
	requireMount bool // in the container only real mounts count, so a stray folder is never a mirror

	stateMu sync.Mutex
	states  map[string]MirrorState

	copyMu      sync.Mutex
	mirroredRev int64

	dirty atomic.Bool
	wake  chan struct{}
	stop  chan struct{}
	done  chan struct{}
}

func newMirrors(db *sql.DB, root string, historyDays int, requireMount bool) *Mirrors {
	m := &Mirrors{
		db: db, root: root, historyDays: historyDays, requireMount: requireMount,
		states: map[string]MirrorState{}, mirroredRev: -1,
		wake: make(chan struct{}, 1), stop: make(chan struct{}), done: make(chan struct{}),
	}
	m.dirty.Store(true)
	return m
}

// Targets lists the mirror folders in a stable order.
func (m *Mirrors) Targets() []string {
	entries, err := os.ReadDir(m.root)
	if err != nil {
		if !errors.Is(err, fs.ErrNotExist) {
			log.Printf("warning: reading the mirrors folder %s: %v", m.root, err)
		}
		return nil
	}
	var mounts map[string]bool
	if m.requireMount {
		mounts = mountPoints()
	}
	var out []string
	for _, e := range entries {
		path := filepath.Join(m.root, e.Name())
		if !e.IsDir() || strings.HasPrefix(e.Name(), ".") || (m.requireMount && !mounts[path]) {
			continue
		}
		out = append(out, path)
	}
	return out
}

// States reports how the last copy to each folder went.
func (m *Mirrors) States() []MirrorState {
	m.stateMu.Lock()
	defer m.stateMu.Unlock()
	out := make([]MirrorState, 0, len(m.states))
	for _, s := range m.states {
		out = append(out, s)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Name < out[j].Name })
	return out
}

// Notify says the data changed: copy it to every mirror shortly.
func (m *Mirrors) Notify() {
	m.dirty.Store(true)
	select {
	case m.wake <- struct{}{}:
	default:
	}
}

func (m *Mirrors) Start() {
	m.Notify() // first copy right away, so a newly added folder fills at once
	go m.run()
}

// Stop finishes a pending copy and ends the copy goroutine.
func (m *Mirrors) Stop() {
	close(m.stop)
	<-m.done
}

func (m *Mirrors) run() {
	defer close(m.done)
	for {
		select {
		case <-m.stop:
			if m.dirty.Load() {
				m.CopyNow()
			}
			return
		case <-m.wake:
			select {
			case <-time.After(settleDelay):
			case <-m.stop:
			}
		case <-time.After(retryInterval):
		}
		if m.dirty.Load() || m.outOfDate() {
			m.CopyNow()
		}
	}
}

// outOfDate: a folder failed, appeared or vanished, or the data changed outside the API (a restore).
func (m *Mirrors) outOfDate() bool {
	targets := m.Targets()
	m.stateMu.Lock()
	upToDate := len(m.states) == len(targets)
	for _, t := range targets {
		if s, ok := m.states[filepath.Base(t)]; !ok || !s.OK {
			upToDate = false
		}
	}
	m.stateMu.Unlock()
	if !upToDate {
		return true
	}
	if len(targets) == 0 {
		return false
	}
	rev, err := currentRev(m.db)
	m.copyMu.Lock()
	defer m.copyMu.Unlock()
	return err == nil && rev != m.mirroredRev
}

// CopyNow copies the current data to every mirror and returns how each copy went.
func (m *Mirrors) CopyNow() []MirrorState {
	m.copyMu.Lock()
	defer m.copyMu.Unlock()
	m.dirty.Store(false)

	targets := m.Targets()
	fresh := map[string]MirrorState{}
	if len(targets) > 0 {
		rev, revErr := currentRev(m.db)
		snapshot, exportErr := exportJSON(m.db)
		// With several folders the database is written out once, next to itself, and that
		// file copied to each (not read back from a folder, which may be a network share)
		from, copyErr := "", error(nil)
		if len(targets) > 1 {
			from, copyErr = m.localCopy()
			defer os.Remove(from)
		}
		for _, target := range targets {
			state := MirrorState{Name: filepath.Base(target)}
			err := exportErr
			if err == nil {
				err = copyErr
			}
			if err == nil {
				err = m.copyOne(target, snapshot, from)
			}
			if err != nil {
				msg := err.Error()
				state.Error = &msg
				log.Printf("copy to %s failed: %v", target, err)
			} else {
				now := utcNow()
				state.OK, state.LastCopy = true, &now
			}
			fresh[state.Name] = state
		}
		if revErr == nil {
			m.mirroredRev = rev
		}
	}

	m.stateMu.Lock()
	for name, s := range fresh {
		if prev, ok := m.states[name]; ok && !s.OK {
			s.LastCopy = prev.LastCopy
			fresh[name] = s
		}
	}
	// A folder that was a mirror and isn't now (a NAS unmounted, a disk gone) stays in the
	// report as failing: backups stopped, and that must not look like nothing's wrong
	for name, prev := range m.states {
		if _, still := fresh[name]; !still {
			msg := "the folder is gone or not mounted"
			prev.OK, prev.Error = false, &msg
			fresh[name] = prev
		}
	}
	m.states = fresh
	m.stateMu.Unlock()
	return m.States()
}

// localCopy writes the database out once next to the database file itself.
func (m *Mirrors) localCopy() (string, error) {
	var seq int
	var name, file string
	if err := m.db.QueryRow("PRAGMA database_list").Scan(&seq, &name, &file); err != nil {
		return "", err
	}
	path := filepath.Join(filepath.Dir(file), ".mirror-copy.db")
	if err := backupTo(m.db, path); err != nil {
		os.Remove(path)
		return "", err
	}
	return path, nil
}

// copyOne writes the database and the JSON export into one folder. The database comes
// from `from`, a copy written out already, or straight from the database.
func (m *Mirrors) copyOne(target string, snapshot []byte, from string) error {
	live := filepath.Join(target, mirrorDBFile)
	if m.historyDays > 0 {
		if err := m.archivePreviousDay(target, live); err != nil {
			return err
		}
	}
	tmp := filepath.Join(target, "."+mirrorDBFile+".tmp")
	write := func() error { return backupTo(m.db, tmp) }
	if from != "" {
		write = func() error { return copyFile(from, tmp) }
	}
	if err := write(); err != nil {
		os.Remove(tmp)
		return err
	}
	if err := os.Rename(tmp, live); err != nil {
		os.Remove(tmp)
		return err
	}
	tmpJSON := filepath.Join(target, "."+mirrorJSONFile+".tmp")
	if err := os.WriteFile(tmpJSON, snapshot, 0o644); err != nil {
		return err
	}
	return os.Rename(tmpJSON, filepath.Join(target, mirrorJSONFile))
}

// archivePreviousDay keeps the previous copy as that day's snapshot before the
// first copy of a new day, and drops snapshots older than historyDays.
func (m *Mirrors) archivePreviousDay(target, live string) error {
	zone := localZone()
	today := time.Now().In(zone)
	history := filepath.Join(target, historyDir)
	if info, err := os.Stat(live); err == nil && !info.IsDir() {
		copiedOn := info.ModTime().In(zone).Format(dateLayout)
		snapshot := filepath.Join(history, copiedOn+".db")
		if copiedOn < today.Format(dateLayout) {
			if _, err := os.Stat(snapshot); os.IsNotExist(err) {
				if err := os.MkdirAll(history, 0o755); err != nil {
					return err
				}
				if err := copyFile(live, snapshot); err != nil {
					return err
				}
			}
		}
	}
	cutoff := today.AddDate(0, 0, -m.historyDays).Format(dateLayout)
	old, _ := filepath.Glob(filepath.Join(history, "*.db"))
	for _, path := range old {
		day := strings.TrimSuffix(filepath.Base(path), ".db")
		if _, err := time.Parse(dateLayout, day); err == nil && day < cutoff {
			os.Remove(path)
		}
	}
	return nil
}

func copyFile(src, dst string) error {
	in, err := os.Open(src)
	if err != nil {
		return err
	}
	defer in.Close()
	info, err := in.Stat()
	if err != nil {
		return err
	}
	out, err := os.Create(dst)
	if err != nil {
		return err
	}
	if _, err := io.Copy(out, in); err != nil {
		out.Close()
		return err
	}
	if err := out.Close(); err != nil {
		return err
	}
	return os.Chtimes(dst, info.ModTime(), info.ModTime())
}

// exportJSON returns all tasks and countdowns (deleted ones too, marked by deleted_at) as JSON.
func exportJSON(db *sql.DB) ([]byte, error) {
	tx, err := db.Begin()
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()
	var data struct {
		ExportedAt string      `json:"exported_at"`
		Rev        int64       `json:"rev"`
		Items      []Item      `json:"items"`
		Countdowns []Countdown `json:"countdowns"`
		Calendars  []Calendar  `json:"calendars"` // without events; the .ics itself is in the database copy
	}
	data.ExportedAt = utcNow()
	if data.Rev, err = currentRev(tx); err != nil {
		return nil, err
	}
	if data.Items, err = queryItems(tx, "ORDER BY start IS NULL, start, title"); err != nil {
		return nil, err
	}
	if data.Countdowns, err = queryCountdowns(tx, "ORDER BY substr(date, 6), name"); err != nil {
		return nil, err
	}
	if data.Calendars, err = queryCalendars(tx, "ORDER BY created_at, id"); err != nil {
		return nil, err
	}
	var buf bytes.Buffer
	enc := json.NewEncoder(&buf)
	enc.SetEscapeHTML(false)
	enc.SetIndent("", "  ")
	if err := enc.Encode(data); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

// mountPoints lists this process's mount points from /proc/self/mountinfo.
func mountPoints() map[string]bool {
	f, err := os.Open("/proc/self/mountinfo")
	if err != nil {
		return map[string]bool{}
	}
	defer f.Close()
	out := map[string]bool{}
	scanner := bufio.NewScanner(f)
	for scanner.Scan() {
		fields := strings.Fields(scanner.Text())
		if len(fields) > 4 {
			out[unescapeMount(fields[4])] = true
		}
	}
	return out
}

// unescapeMount decodes the octal escapes (\040 for a space) used in mountinfo.
func unescapeMount(s string) string {
	if !strings.Contains(s, `\`) {
		return s
	}
	var b strings.Builder
	for i := 0; i < len(s); i++ {
		if s[i] == '\\' && i+3 < len(s) {
			var c int
			if _, err := fmt.Sscanf(s[i+1:i+4], "%3o", &c); err == nil {
				b.WriteByte(byte(c))
				i += 3
				continue
			}
		}
		b.WriteByte(s[i])
	}
	return b.String()
}
