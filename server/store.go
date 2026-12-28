package main

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"time"

	_ "modernc.org/sqlite"
)

// Each entry is one schema version; PRAGMA user_version records how many have run.
// Never edit a migration that has shipped: append a new one instead.
var migrations = []string{`
	CREATE TABLE sync_state (
		id  INTEGER PRIMARY KEY CHECK (id = 1),
		rev INTEGER NOT NULL
	);
	INSERT INTO sync_state (id, rev) VALUES (1, 0);

	-- Tasks and events. start/end hold 'YYYY-MM-DD' for all-day items and an
	-- RFC 3339 datetime with UTC offset otherwise; both may span several days.
	CREATE TABLE items (
		id         TEXT PRIMARY KEY,
		title      TEXT NOT NULL,
		notes      TEXT NOT NULL DEFAULT '',
		start      TEXT,
		"end"      TEXT,
		all_day    INTEGER NOT NULL DEFAULT 0,
		tz         TEXT NOT NULL DEFAULT 'Europe/Prague',
		rrule      TEXT,
		reminders  TEXT NOT NULL DEFAULT '[]',
		done_at    TEXT,
		created_at TEXT NOT NULL,
		updated_at TEXT NOT NULL,
		deleted_at TEXT,
		rev        INTEGER NOT NULL
	);
	CREATE INDEX items_rev ON items (rev);

	-- Yearly countdowns such as birthdays; the year of date only counts when year_known.
	CREATE TABLE countdowns (
		id         TEXT PRIMARY KEY,
		name       TEXT NOT NULL,
		date       TEXT NOT NULL,
		year_known INTEGER NOT NULL DEFAULT 0,
		kind       TEXT NOT NULL DEFAULT 'birthday',
		reminders  TEXT NOT NULL DEFAULT '[]',
		created_at TEXT NOT NULL,
		updated_at TEXT NOT NULL,
		deleted_at TEXT,
		rev        INTEGER NOT NULL
	);
	CREATE INDEX countdowns_rev ON countdowns (rev);

	-- One row per client device; only a hash of its token is stored.
	CREATE TABLE devices (
		id           INTEGER PRIMARY KEY,
		name         TEXT NOT NULL UNIQUE,
		token_hash   TEXT NOT NULL UNIQUE,
		created_at   TEXT NOT NULL,
		last_seen_at TEXT,
		revoked_at   TEXT
	);
`, `
	-- Background calendars (read-only iCalendar feeds or uploaded files), see calendars.go.
	-- data keeps the last good .ics, so events can be expanded again and restored.
	CREATE TABLE calendars (
		id              TEXT PRIMARY KEY,
		name            TEXT NOT NULL,
		color           TEXT NOT NULL,
		source          TEXT NOT NULL,
		url             TEXT,
		hidden          INTEGER NOT NULL DEFAULT 0,
		data            TEXT,
		data_hash       TEXT,
		etag            TEXT,
		last_modified   TEXT,
		last_attempt_at TEXT,
		last_fetch_at   TEXT,
		last_error      TEXT,
		error_code      TEXT,
		expanded_on     TEXT,
		events_hash     TEXT,
		event_count     INTEGER NOT NULL DEFAULT 0,
		events_rev      INTEGER NOT NULL DEFAULT 0,
		created_at      TEXT NOT NULL,
		updated_at      TEXT NOT NULL,
		deleted_at      TEXT,
		rev             INTEGER NOT NULL
	);
	CREATE INDEX calendars_rev ON calendars (rev);

	-- Occurrences in a window of one year back and one year ahead; repeats are expanded.
	CREATE TABLE calendar_events (
		calendar_id TEXT NOT NULL REFERENCES calendars (id) ON DELETE CASCADE,
		uid         TEXT NOT NULL,
		occurrence  TEXT NOT NULL,
		title       TEXT NOT NULL,
		notes       TEXT NOT NULL DEFAULT '',
		location    TEXT NOT NULL DEFAULT '',
		start       TEXT NOT NULL,
		"end"       TEXT,
		all_day     INTEGER NOT NULL DEFAULT 0,
		tz          TEXT NOT NULL,
		rrule       TEXT,
		PRIMARY KEY (calendar_id, uid, occurrence)
	);
`, `
	-- Which data this is: a new id after a restore (and for a new database), so
	-- clients know to drop their copy and download everything again.
	ALTER TABLE sync_state ADD COLUMN data_id TEXT NOT NULL DEFAULT '';
`, `
	-- palette: the place (1-16) of a colour taken from the phone's wallpaper, NULL for a fixed colour.
	-- position: the user's order of the calendars, from 1. The calendars get a new rev, so clients fetch them again.
	ALTER TABLE calendars ADD COLUMN palette INTEGER;
	ALTER TABLE calendars ADD COLUMN position INTEGER NOT NULL DEFAULT 0;
` + positionsByAge + `
	UPDATE sync_state SET rev = rev + 1 WHERE EXISTS (SELECT 1 FROM calendars WHERE deleted_at IS NULL);
	UPDATE calendars SET rev = (SELECT rev FROM sync_state WHERE id = 1) WHERE deleted_at IS NULL;
`}

// positionsByAge orders the calendars as they were added: when positions came, and after restoring a backup without them.
const positionsByAge = `
	UPDATE calendars SET position = (SELECT COUNT(*) FROM calendars AS o WHERE o.deleted_at IS NULL
		AND (o.created_at, o.id) <= (calendars.created_at, calendars.id)) WHERE deleted_at IS NULL;
`

const (
	itemColumns      = `id, title, notes, start, "end", all_day, tz, rrule, reminders, done_at, created_at, updated_at, deleted_at, rev`
	countdownColumns = `id, name, date, year_known, kind, reminders, created_at, updated_at, deleted_at, rev`

	calendarStoredColumns = `id, name, color, source, url, hidden, data, data_hash, etag, last_modified, last_attempt_at,
		last_fetch_at, last_error, error_code, expanded_on, events_hash, event_count, events_rev, created_at, updated_at, deleted_at, rev, palette, position`
	calendarEventColumns = `calendar_id, uid, occurrence, title, notes, location, start, "end", all_day, tz, rrule`
)

// querier is what *sql.DB and *sql.Tx have in common.
type querier interface {
	Exec(query string, args ...any) (sql.Result, error)
	Query(query string, args ...any) (*sql.Rows, error)
	QueryRow(query string, args ...any) *sql.Row
}

// openDB opens the database, creating and migrating it when needed. One
// connection serves the whole process: plenty for one user, and writes never
// wait on each other inside the process.
func openDB(path string) (*sql.DB, error) {
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return nil, err
	}
	dsn := "file:" + path +
		"?_pragma=busy_timeout(5000)&_pragma=foreign_keys(1)&_pragma=journal_mode(WAL)" +
		"&_pragma=temp_store(2)&_txlock=immediate" // temp_store: the image has no /tmp
	db, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	db.SetConnMaxIdleTime(0)
	if err := migrate(db); err != nil {
		db.Close()
		return nil, err
	}
	return db, nil
}

func migrate(db *sql.DB) error {
	var version int
	if err := db.QueryRow("PRAGMA user_version").Scan(&version); err != nil {
		return err
	}
	for i := version; i < len(migrations); i++ {
		tx, err := db.Begin()
		if err != nil {
			return err
		}
		if _, err := tx.Exec(migrations[i]); err != nil {
			tx.Rollback()
			return fmt.Errorf("migration %d: %w", i+1, err)
		}
		if _, err := tx.Exec(fmt.Sprintf("PRAGMA user_version = %d", i+1)); err != nil {
			tx.Rollback()
			return err
		}
		if err := tx.Commit(); err != nil {
			return err
		}
	}
	_, err := db.Exec("UPDATE sync_state SET data_id = ? WHERE id = 1 AND data_id = ''", newDataID())
	return err
}

// newDataID names one set of data (see migration 3).
func newDataID() string {
	b := make([]byte, 8)
	rand.Read(b)
	return hex.EncodeToString(b)
}

func currentDataID(q querier) (string, error) {
	var id string
	err := q.QueryRow("SELECT data_id FROM sync_state WHERE id = 1").Scan(&id)
	return id, err
}

func currentRev(q querier) (int64, error) {
	var rev int64
	err := q.QueryRow("SELECT rev FROM sync_state WHERE id = 1").Scan(&rev)
	return rev, err
}

// nextRev takes the next revision number; call it inside a write transaction.
func nextRev(tx *sql.Tx) (int64, error) {
	if _, err := tx.Exec("UPDATE sync_state SET rev = rev + 1 WHERE id = 1"); err != nil {
		return 0, err
	}
	return currentRev(tx)
}

func utcNow() string {
	return time.Now().UTC().Format(time.RFC3339)
}

// backupTo writes a consistent, compact copy of the database to target,
// safely while the server runs.
func backupTo(db *sql.DB, target string) error {
	if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
		return err
	}
	if err := os.Remove(target); err != nil && !errors.Is(err, os.ErrNotExist) {
		return err
	}
	_, err := db.Exec("VACUUM INTO ?", target)
	return err
}

// restoreFrom replaces all tasks, countdowns and calendars with those in a backup copy.
// The device tokens in use now are kept, so no device has to be set up again,
// and the data gets a new data_id, so all clients drop their copy and download
// the restored data again (also what the backup lacks disappears from them).
// Every restored record still gets a revision above anything a client has seen,
// for clients from before data_id.
func restoreFrom(db *sql.DB, source string) error {
	source, err := filepath.Abs(source)
	if err != nil {
		return err
	}
	if info, err := os.Stat(source); err != nil || info.IsDir() {
		return fmt.Errorf("%s does not exist", source)
	}
	ctx := context.Background()
	conn, err := db.Conn(ctx)
	if err != nil {
		return err
	}
	defer conn.Close()

	// immutable=1: read a copy even from a read-only folder, without lock files next to it
	if _, err := conn.ExecContext(ctx, "ATTACH DATABASE ? AS src", "file:"+source+"?mode=ro&immutable=1"); err != nil {
		return fmt.Errorf("cannot open %s: %w", source, err)
	}
	defer conn.ExecContext(ctx, "DETACH DATABASE src")

	var tables int
	if err := conn.QueryRowContext(ctx,
		"SELECT COUNT(*) FROM src.sqlite_master WHERE type = 'table' AND name IN ('items', 'countdowns', 'sync_state')",
	).Scan(&tables); err != nil || tables != 3 {
		return fmt.Errorf("%s is not a CheckThat backup", source)
	}

	tx, err := conn.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var oldRev, srcRev int64
	if err := tx.QueryRow("SELECT rev FROM main.sync_state WHERE id = 1").Scan(&oldRev); err != nil {
		return err
	}
	if err := tx.QueryRow("SELECT rev FROM src.sync_state WHERE id = 1").Scan(&srcRev); err != nil {
		return err
	}
	if _, err := copyTable(tx, "items", itemColumns); err != nil {
		return err
	}
	if _, err := copyTable(tx, "countdowns", countdownColumns); err != nil {
		return err
	}
	// Background calendars too, when the backup has them (older ones do not:
	// then the calendars in use now stay).
	renumber := []string{"items", "countdowns"}
	var hasCalendars int
	if err := tx.QueryRow("SELECT COUNT(*) FROM src.sqlite_master WHERE type = 'table' AND name IN ('calendars', 'calendar_events')").
		Scan(&hasCalendars); err != nil {
		return err
	}
	if hasCalendars == 2 {
		missing, err := copyTable(tx, "calendars", calendarStoredColumns) // (takes the events with it)
		if err != nil {
			return err
		}
		if slices.Contains(missing, "position") {
			if _, err := tx.Exec(positionsByAge); err != nil {
				return err
			}
		}
		if _, err := copyTable(tx, "calendar_events", calendarEventColumns); err != nil {
			return err
		}
		renumber = append(renumber, "calendars")
	}
	rev := max(oldRev, srcRev)
	for _, table := range renumber {
		ids, err := columnStrings(tx, "SELECT id FROM main."+table+" ORDER BY rev")
		if err != nil {
			return err
		}
		for _, id := range ids {
			rev++
			if _, err := tx.Exec("UPDATE main."+table+" SET rev = ? WHERE id = ?", rev, id); err != nil {
				return err
			}
		}
	}
	// Clients download every restored calendar's events again.
	if _, err := tx.Exec("UPDATE main.calendars SET events_rev = rev"); err != nil {
		return err
	}
	if _, err := tx.Exec("UPDATE main.sync_state SET rev = ?, data_id = ? WHERE id = 1", rev, newDataID()); err != nil {
		return err
	}
	return tx.Commit()
}

// copyTable replaces a table with the one in the attached backup. Columns an older backup
// lacks keep their defaults; they are returned.
func copyTable(tx *sql.Tx, table, columns string) (missing []string, err error) {
	have, err := columnStrings(tx, "SELECT name FROM pragma_table_info(?, 'src')", table)
	if err != nil {
		return nil, err
	}
	var shared []string
	for _, column := range strings.Split(columns, ",") {
		column = strings.TrimSpace(column)
		if name := strings.Trim(column, `"`); slices.Contains(have, name) {
			shared = append(shared, column)
		} else {
			missing = append(missing, name)
		}
	}
	if _, err := tx.Exec("DELETE FROM main." + table); err != nil {
		return nil, err
	}
	list := strings.Join(shared, ", ")
	_, err = tx.Exec("INSERT INTO main." + table + " (" + list + ") SELECT " + list + " FROM src." + table)
	return missing, err
}

func columnStrings(q querier, query string, args ...any) ([]string, error) {
	rows, err := q.Query(query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []string
	for rows.Next() {
		var s string
		if err := rows.Scan(&s); err != nil {
			return nil, err
		}
		out = append(out, s)
	}
	return out, rows.Err()
}
