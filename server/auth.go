package main

import (
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"log"
	"strings"
	"time"
)

// Each device has its own bearer token. Only a SHA-256 hash of it is stored.

var errDeviceExists = errors.New("device exists")

func hashToken(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}

// createDevice registers a device and returns its token, which cannot be shown again.
func createDevice(db *sql.DB, name string) (string, error) {
	var exists int
	if err := db.QueryRow("SELECT COUNT(*) FROM devices WHERE name = ?", name).Scan(&exists); err != nil {
		return "", err
	}
	if exists > 0 {
		return "", errDeviceExists
	}
	raw := make([]byte, 32)
	if _, err := rand.Read(raw); err != nil {
		return "", err
	}
	token := base64.RawURLEncoding.EncodeToString(raw)
	_, err := db.Exec("INSERT INTO devices (name, token_hash, created_at) VALUES (?, ?, ?)",
		name, hashToken(token), utcNow())
	return token, err
}

func revokeDevice(db *sql.DB, name string) (bool, error) {
	res, err := db.Exec("UPDATE devices SET revoked_at = ? WHERE name = ? AND revoked_at IS NULL", utcNow(), name)
	if err != nil {
		return false, err
	}
	n, err := res.RowsAffected()
	return n == 1, err
}

// deleteDevice removes a device for good (revoked or not), so its name is free again.
func deleteDevice(db *sql.DB, name string) (bool, error) {
	res, err := db.Exec("DELETE FROM devices WHERE name = ?", name)
	if err != nil {
		return false, err
	}
	n, err := res.RowsAffected()
	return n == 1, err
}

type device struct {
	Name       string
	LastSeenAt *string
	Revoked    bool
}

func listDevices(db *sql.DB) ([]device, error) {
	rows, err := db.Query("SELECT name, last_seen_at, revoked_at IS NOT NULL FROM devices ORDER BY id")
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []device
	for rows.Next() {
		var d device
		var seen sql.NullString
		if err := rows.Scan(&d.Name, &seen, &d.Revoked); err != nil {
			return nil, err
		}
		d.LastSeenAt = ptrString(seen)
		out = append(out, d)
	}
	return out, rows.Err()
}

// deviceForToken returns the name of the active device holding token, or "" if there is none.
func deviceForToken(db *sql.DB, authorization string) (string, error) {
	token, ok := strings.CutPrefix(authorization, "Bearer ")
	if !ok || token == "" {
		return "", nil
	}
	var id int64
	var name string
	err := db.QueryRow("SELECT id, name FROM devices WHERE token_hash = ? AND revoked_at IS NULL",
		hashToken(strings.TrimSpace(token))).Scan(&id, &name)
	if errors.Is(err, sql.ErrNoRows) {
		return "", nil
	}
	if err != nil {
		return "", err
	}
	// Desktops sync every minute: a write every few minutes tells "last seen" just as well
	cutoff := time.Now().UTC().Add(-5 * time.Minute).Format(time.RFC3339)
	// (only bookkeeping: a write that fails, e.g. busy during a backup, doesn't refuse the request)
	if _, err := db.Exec("UPDATE devices SET last_seen_at = ? WHERE id = ? AND (last_seen_at IS NULL OR last_seen_at < ?)",
		utcNow(), id, cutoff); err != nil {
		log.Printf("warning: noting when %q was last seen: %v", name, err)
	}
	return name, nil
}
