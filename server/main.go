// CheckThat server: syncs tasks, events and countdowns for one person and
// keeps live copies of the data in extra folders.
//
// One small binary does everything: `checkthat serve` runs the server, the
// other commands manage it (see `checkthat help`).
package main

import (
	"context"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"strconv"
	"strings"
	"syscall"
	"time"
)

// version is set at build time: -ldflags "-X main.version=0.2.0".
var version = "dev"

const defaultPort = "16384"

func env(name, fallback string) string {
	if v := os.Getenv(name); v != "" {
		return v
	}
	return fallback
}

func dbPath() string     { return env("CHECKTHAT_DB", "checkthat.db") }
func mirrorsDir() string { return env("CHECKTHAT_MIRRORS_DIR", "/mirrors") }
func listenPort() string { return env("CHECKTHAT_PORT", defaultPort) }

// listenAddr is where the server listens: CHECKTHAT_ADDR ("host:port") if set,
// otherwise every interface on CHECKTHAT_PORT.
func listenAddr() string { return env("CHECKTHAT_ADDR", ":"+listenPort()) }

// publicURL is how devices reach the server, if the admin has told us
// (CHECKTHAT_PUBLIC_URL, e.g. https://tasks.example.com). Used only in hints.
func publicURL() string {
	if u := strings.TrimRight(os.Getenv("CHECKTHAT_PUBLIC_URL"), "/"); u != "" {
		return u
	}
	return "http://<server>:" + listenPort()
}

func historyDays() int {
	n, err := strconv.Atoi(env("CHECKTHAT_HISTORY_DAYS", "14"))
	if err != nil || n < 0 {
		return 14
	}
	return n
}

func localZone() *time.Location {
	if zone, err := time.LoadLocation(env("TZ", "UTC")); err == nil {
		return zone
	}
	return time.UTC
}

// dropRoot: inside the container every command starts as root. The server and
// all commands switch to PUID/PGID (1000 = the first user on most distros), so the
// data volume and every live copy on the host belong to that user. Before
// that, the server hands it the data folder and any copy folder Docker has
// just created (empty and owned by root), so no folder has to be prepared.
func dropRoot(chownDir string, adopt ...string) error {
	if os.Getuid() != 0 || os.Getenv("PUID") == "" {
		return nil
	}
	uid, err := strconv.Atoi(os.Getenv("PUID"))
	if err != nil {
		return fmt.Errorf("PUID must be a number: %w", err)
	}
	gid, err := strconv.Atoi(env("PGID", os.Getenv("PUID")))
	if err != nil {
		return fmt.Errorf("PGID must be a number: %w", err)
	}
	if chownDir != "" {
		os.MkdirAll(chownDir, 0o755)
		filepath.WalkDir(chownDir, func(path string, _ fs.DirEntry, err error) error {
			if err == nil {
				os.Lchown(path, uid, gid)
			}
			return nil
		})
	}
	for _, dir := range adopt {
		var st syscall.Stat_t
		entries, err := os.ReadDir(dir)
		if err == nil && len(entries) == 0 && syscall.Stat(dir, &st) == nil && st.Uid == 0 {
			os.Lchown(dir, uid, gid)
		}
	}
	if err := syscall.Setgroups(nil); err != nil {
		return err
	}
	if err := syscall.Setgid(gid); err != nil {
		return err
	}
	return syscall.Setuid(uid)
}

func serve(stdout io.Writer) error {
	if err := dropRoot(filepath.Dir(dbPath()), newMirrors(nil, mirrorsDir(), 0, true).Targets()...); err != nil {
		return err
	}
	db, err := openDB(dbPath())
	if err != nil {
		return err
	}
	defer db.Close()

	mirrors := newMirrors(db, mirrorsDir(), historyDays(), true)
	mirrors.Start()
	calendars := newCalendarService(db, mirrors.Notify)
	calendars.Start()
	httpServer := &http.Server{
		Addr:              listenAddr(),
		Handler:           (&server{db: db, mirrors: mirrors, desktop: desktopDist(), windows: windowsDist(), calendars: calendars}).routes(),
		ReadHeaderTimeout: 10 * time.Second,
	}

	names := []string{}
	for _, t := range mirrors.Targets() {
		names = append(names, filepath.Base(t))
	}
	copies := "none"
	if len(names) > 0 {
		copies = strings.Join(names, ", ")
	}
	fmt.Fprintf(stdout, "CheckThat %s · listening on %s · data %s · copies: %s\n", version, listenAddr(), dbPath(), copies)

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)
	errs := make(chan error, 1)
	go func() { errs <- httpServer.ListenAndServe() }()

	select {
	case err := <-errs:
		calendars.Stop()
		mirrors.Stop()
		return err
	case <-stop:
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		httpServer.Shutdown(ctx)
		calendars.Stop()
		mirrors.Stop() // a last copy of anything not copied yet
		return nil
	}
}

func main() {
	log.SetFlags(0)
	code := run(os.Args[1:], os.Stdout, os.Stderr)
	os.Exit(code)
}

var errUsage = errors.New("usage")
