package main

// The sync API.
//
// Every stored change takes the next value of a global revision counter. A
// client remembers the highest rev it has seen and asks for everything newer
// with GET /api/v1/sync?since=<rev>; deletions arrive as records with
// deleted_at set. Clients send their changes with POST /api/v1/sync. When two
// versions of a record meet, the one with the later updated_at wins.
//
// Background calendars come along as "calendars" (metadata only, server-owned,
// changed through /api/v1/calendars); their events are fetched per calendar
// when events_rev changes. Older clients simply ignore the field.

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"log"
	"net"
	"net/http"
	"strconv"
)

const maxBody = 5 << 20 // 5 MB is far more than a full sync of one person's tasks

type server struct {
	db      *sql.DB
	mirrors *Mirrors
	desktop fs.FS          // the desktop widget this server hands out, see desktop.go
	windows *windowsWidget // the widget for Windows, see windows.go (nil: none)

	calendars *calendarService // background calendars, see calendars.go
}

type health struct {
	Status  string        `json:"status"`
	Version string        `json:"version"`
	Mirrors []MirrorState `json:"mirrors"`
}

func (s *server) routes() http.Handler {
	if s.calendars == nil {
		s.calendars = newCalendarService(s.db, s.mirrors.Notify)
	}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/v1/health", s.health)
	mux.HandleFunc("GET /api/v1/sync", s.withDevice(s.pull))
	mux.HandleFunc("POST /api/v1/sync", s.withDevice(s.push))
	s.calendarRoutes(mux)
	s.desktopRoutes(mux)
	s.windowsRoutes(mux)
	return mux
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	enc := json.NewEncoder(w)
	enc.SetEscapeHTML(false)
	enc.Encode(v)
}

func fail(w http.ResponseWriter, status int, detail string) {
	writeJSON(w, status, map[string]string{"detail": detail})
}

func internalError(w http.ResponseWriter, err error) {
	log.Printf("error: %v", err)
	fail(w, http.StatusInternalServerError, "internal error")
}

// health is unauthenticated: Docker and `checkthat status` use it, and it shows the live copies.
// What went wrong with a copy (it may name folders) only to this machine (`checkthat status` in
// the container) or a device; anyone else sees that it failed.
func (s *server) health(w http.ResponseWriter, r *http.Request) {
	mirrors := s.mirrors.States()
	if !fromThisMachine(r) {
		if name, err := deviceForToken(s.db, r.Header.Get("Authorization")); err != nil || name == "" {
			for i := range mirrors {
				if mirrors[i].Error != nil {
					failed := "failed"
					mirrors[i].Error = &failed
				}
			}
		}
	}
	writeJSON(w, http.StatusOK, health{Status: "ok", Version: version, Mirrors: mirrors})
}

// (a reverse proxy on the same machine also connects from loopback, but says it forwards)
func fromThisMachine(r *http.Request) bool {
	for _, header := range []string{"Forwarded", "X-Forwarded-For", "X-Forwarded-Host", "X-Real-Ip"} {
		if r.Header.Get(header) != "" {
			return false
		}
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return false
	}
	ip := net.ParseIP(host)
	return ip != nil && ip.IsLoopback()
}

func (s *server) withDevice(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		name, err := deviceForToken(s.db, r.Header.Get("Authorization"))
		if err != nil {
			internalError(w, err)
			return
		}
		if name == "" {
			w.Header().Set("WWW-Authenticate", "Bearer")
			fail(w, http.StatusUnauthorized, "missing or invalid device token")
			return
		}
		next(w, r)
	}
}

func (s *server) pull(w http.ResponseWriter, r *http.Request) {
	since := int64(0)
	if v := r.URL.Query().Get("since"); v != "" {
		n, err := strconv.ParseInt(v, 10, 64)
		if err != nil || n < 0 {
			fail(w, http.StatusUnprocessableEntity, "since must be a whole number ≥ 0")
			return
		}
		since = n
	}
	tx, err := s.db.Begin()
	if err != nil {
		internalError(w, err)
		return
	}
	defer tx.Rollback()
	var out syncPull
	if out.Rev, err = currentRev(tx); err == nil {
		out.DataID, err = currentDataID(tx)
	}
	if err == nil {
		if out.Items, err = queryItems(tx, "WHERE rev > ? ORDER BY rev", since); err == nil {
			if out.Countdowns, err = queryCountdowns(tx, "WHERE rev > ? ORDER BY rev", since); err == nil {
				out.Calendars, err = queryCalendars(tx, "WHERE rev > ? ORDER BY rev", since)
			}
		}
	}
	if err != nil {
		internalError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, out)
}

func (s *server) push(w http.ResponseWriter, r *http.Request) {
	var body syncPush
	// Fields it doesn't know (from a newer app) are ignored, see shared/sync.md
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBody)).Decode(&body); err != nil {
		var tooBig *http.MaxBytesError
		if errors.As(err, &tooBig) {
			fail(w, http.StatusRequestEntityTooLarge, "request too large")
			return
		}
		fail(w, http.StatusUnprocessableEntity, "invalid JSON: "+err.Error())
		return
	}
	if len(body.Items) > 1000 || len(body.Countdowns) > 1000 {
		fail(w, http.StatusUnprocessableEntity, "at most 1000 items and 1000 countdowns per request")
		return
	}
	for i := range body.Items {
		if err := body.Items[i].normalize(); err != nil {
			fail(w, http.StatusUnprocessableEntity, fmt.Sprintf("items[%d]: %v", i, err))
			return
		}
	}
	for i := range body.Countdowns {
		if err := body.Countdowns[i].normalize(); err != nil {
			fail(w, http.StatusUnprocessableEntity, fmt.Sprintf("countdowns[%d]: %v", i, err))
			return
		}
	}

	result := syncPushResult{Applied: []string{}, Stale: []string{}}
	err := func() error {
		tx, err := s.db.Begin()
		if err != nil {
			return err
		}
		defer tx.Rollback()
		record := func(id string, stored bool) {
			if stored {
				result.Applied = append(result.Applied, id)
			} else {
				result.Stale = append(result.Stale, id)
			}
		}
		for _, it := range body.Items {
			stored, err := upsertItem(tx, it)
			if err != nil {
				return err
			}
			record(it.ID, stored)
		}
		for _, cd := range body.Countdowns {
			stored, err := upsertCountdown(tx, cd)
			if err != nil {
				return err
			}
			record(cd.ID, stored)
		}
		if result.Rev, err = currentRev(tx); err != nil {
			return err
		}
		return tx.Commit()
	}()
	if err != nil {
		internalError(w, err)
		return
	}
	if len(result.Applied) > 0 {
		s.mirrors.Notify()
	}
	writeJSON(w, http.StatusOK, result)
}
