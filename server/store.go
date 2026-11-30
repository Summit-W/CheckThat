package main

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"os"
	"path/filepath"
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
`}

const (
	itemColumns      = `id, title, notes, start, "end", all_day, tz, rrule, reminders, done_at, created_at, updated_at, deleted_at, rev`
	countdownColumns = `id, name, date, year_known, kind, reminders, created_at, updated_at, deleted_at, rev`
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
	return nil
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

// restoreFrom replaces all tasks and countdowns with those in a backup copy.
// The device tokens in use now are kept, so no device has to be set up again,
// and every restored record gets a revision above anything a client has seen,
// so all clients download the restored data again.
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
	for _, step := range []string{
		"DELETE FROM main.items",
		"INSERT INTO main.items (" + itemColumns + ") SELECT " + itemColumns + " FROM src.items",
		"DELETE FROM main.countdowns",
		"INSERT INTO main.countdowns (" + countdownColumns + ") SELECT " + countdownColumns + " FROM src.countdowns",
	} {
		if _, err := tx.Exec(step); err != nil {
			return err
		}
	}
	rev := max(oldRev, srcRev)
	for _, table := range []string{"items", "countdowns"} {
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
	if _, err := tx.Exec("UPDATE main.sync_state SET rev = ? WHERE id = 1", rev); err != nil {
		return err
	}
	return tx.Commit()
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
