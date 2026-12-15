package main

// Managing background calendars over the API (the Android app uses it):
//
//	GET    /api/v1/calendars                 all calendars
//	POST   /api/v1/calendars                 add: JSON {name, color, url}, multipart (name, color, url or file)
//	                                         or a .ics body (text/calendar) with ?name=&color=&filename=
//	PATCH  /api/v1/calendars/{id}            JSON {name, color, hidden, url}, each optional
//	POST   /api/v1/calendars/{id}            the same (Java's HttpURLConnection can't send PATCH)
//	PUT    /api/v1/calendars/{id}/file       a newer file (body or multipart "file")
//	POST   /api/v1/calendars/{id}/refresh    download again now
//	DELETE /api/v1/calendars/{id}
//	GET    /api/v1/calendars/{id}/events     {calendar_id, events_rev, events}
//
// Errors the user can fix answer 422 (409 for a taken name) with
// {"detail": "…", "code": "invalid_url" | "unreachable" | "http_status" |
// "not_ical" | "too_large" | "too_many_events" | "invalid_name" |
// "invalid_color" | "name_taken"}.

import (
	"bytes"
	"encoding/json"
	"errors"
	"io"
	"mime"
	"net/http"
	"path/filepath"
)

func (s *server) calendarRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/v1/calendars", s.withDevice(s.listCalendars))
	mux.HandleFunc("POST /api/v1/calendars", s.withDevice(s.addCalendar))
	mux.HandleFunc("PATCH /api/v1/calendars/{id}", s.withDevice(s.patchCalendar))
	mux.HandleFunc("POST /api/v1/calendars/{id}", s.withDevice(s.patchCalendar))
	mux.HandleFunc("PUT /api/v1/calendars/{id}/file", s.withDevice(s.uploadCalendar))
	mux.HandleFunc("POST /api/v1/calendars/{id}/refresh", s.withDevice(s.refreshCalendar))
	mux.HandleFunc("DELETE /api/v1/calendars/{id}", s.withDevice(s.deleteCalendar))
	mux.HandleFunc("GET /api/v1/calendars/{id}/events", s.withDevice(s.calendarEvents))
}

func calendarResult(w http.ResponseWriter, status int, cal *Calendar, err error) {
	var cerr *calError
	var tooBig *http.MaxBytesError
	switch {
	case errors.As(err, &cerr):
		writeJSON(w, cerr.Status, map[string]string{"detail": cerr.Detail, "code": cerr.Code})
	case errors.As(err, &tooBig):
		writeJSON(w, http.StatusRequestEntityTooLarge, map[string]string{"detail": "the calendar is larger than 5 MB", "code": "too_large"})
	case err != nil:
		internalError(w, err)
	case cal == nil:
		writeJSON(w, http.StatusNotFound, map[string]string{"detail": errCalendarNotFound.Detail, "code": "not_found"})
	default:
		writeJSON(w, status, cal)
	}
}

func (s *server) listCalendars(w http.ResponseWriter, r *http.Request) {
	list, err := queryCalendars(s.db, "WHERE deleted_at IS NULL ORDER BY created_at, id")
	if err != nil {
		internalError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"calendars": list})
}

// calendarUpload reads a .ics file from a multipart form ("file") or the plain body.
func calendarUpload(w http.ResponseWriter, r *http.Request) (data []byte, form map[string]string, err error) {
	r.Body = http.MaxBytesReader(w, r.Body, maxBody+1<<20)
	form = map[string]string{}
	mediaType, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if mediaType == "multipart/form-data" {
		// All in memory (the body is capped above): the image has no /tmp for larger parts
		if err := r.ParseMultipartForm(maxBody + 1<<20); err != nil {
			return nil, nil, err
		}
		for _, key := range []string{"name", "color", "url"} {
			form[key] = r.FormValue(key)
		}
		if file, header, err := r.FormFile("file"); err == nil {
			defer file.Close()
			form["filename"] = filepath.Base(header.Filename)
			data, err = io.ReadAll(file)
			return data, form, err
		}
		return nil, form, nil
	}
	query := r.URL.Query()
	for _, key := range []string{"name", "color", "filename"} {
		form[key] = query.Get(key)
	}
	data, err = io.ReadAll(r.Body)
	return data, form, err
}

func (s *server) addCalendar(w http.ResponseWriter, r *http.Request) {
	data, form, err := calendarUpload(w, r)
	if err != nil {
		calendarResult(w, 0, nil, err)
		return
	}
	in := NewCalendar{Name: form["name"], Color: form["color"], URL: form["url"], Data: data, FileName: form["filename"]}
	mediaType, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if mediaType == "application/json" || (mediaType == "" && bytes.HasPrefix(bytes.TrimSpace(data), []byte("{"))) {
		var body struct {
			Name  string `json:"name"`
			Color string `json:"color"`
			URL   string `json:"url"`
		}
		dec := json.NewDecoder(bytes.NewReader(data))
		dec.DisallowUnknownFields()
		if err := dec.Decode(&body); err != nil {
			fail(w, http.StatusUnprocessableEntity, "invalid JSON: "+err.Error())
			return
		}
		in = NewCalendar{Name: body.Name, Color: body.Color, URL: body.URL}
	}
	cal, err := s.calendars.Add(in)
	calendarResult(w, http.StatusCreated, cal, err)
}

func (s *server) patchCalendar(w http.ResponseWriter, r *http.Request) {
	var patch CalendarPatch
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 64<<10))
	dec.DisallowUnknownFields()
	if err := dec.Decode(&patch); err != nil {
		fail(w, http.StatusUnprocessableEntity, "invalid JSON: "+err.Error())
		return
	}
	cal, err := s.calendars.Update(r.PathValue("id"), patch)
	calendarResult(w, http.StatusOK, cal, err)
}

func (s *server) uploadCalendar(w http.ResponseWriter, r *http.Request) {
	data, _, err := calendarUpload(w, r)
	if err != nil {
		calendarResult(w, 0, nil, err)
		return
	}
	cal, err := s.calendars.Upload(r.PathValue("id"), data)
	calendarResult(w, http.StatusOK, cal, err)
}

func (s *server) refreshCalendar(w http.ResponseWriter, r *http.Request) {
	cal, err := s.calendars.Refresh(r.PathValue("id"))
	calendarResult(w, http.StatusOK, cal, err)
}

func (s *server) deleteCalendar(w http.ResponseWriter, r *http.Request) {
	cal, err := s.calendars.Remove(r.PathValue("id"))
	calendarResult(w, http.StatusOK, cal, err)
}

func (s *server) calendarEvents(w http.ResponseWriter, r *http.Request) {
	tx, err := s.db.Begin()
	if err != nil {
		internalError(w, err)
		return
	}
	defer tx.Rollback()
	cal, err := calendarByID(tx, r.PathValue("id"))
	if err != nil || cal == nil {
		calendarResult(w, 0, cal, err)
		return
	}
	events, err := queryCalendarEvents(tx, cal.ID)
	if err != nil {
		internalError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"calendar_id": cal.ID, "events_rev": cal.EventsRev, "events": events})
}
