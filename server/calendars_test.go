package main

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"fmt"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"sync"
	"testing"
	"time"
)

// feed is a calendar served over HTTP, as a subscription would be.
type feed struct {
	mu       sync.Mutex
	body     []byte
	status   int
	delay    time.Duration
	requests int
	srv      *httptest.Server
}

func newFeed(t *testing.T, body []byte) *feed {
	f := &feed{body: body, status: 200}
	f.srv = httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		f.mu.Lock()
		f.requests++
		body, status, delay := f.body, f.status, f.delay
		f.mu.Unlock()
		time.Sleep(delay)
		etag := `"` + shortHash(string(body)) + `"`
		if status == 200 && r.Header.Get("If-None-Match") == etag {
			w.WriteHeader(http.StatusNotModified)
			return
		}
		w.Header().Set("ETag", etag)
		w.Header().Set("Content-Type", "text/calendar")
		w.WriteHeader(status)
		w.Write(body)
	}))
	t.Cleanup(f.srv.Close)
	return f
}

func (f *feed) set(body []byte, status int) {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.body, f.status = body, status
}

func (f *feed) count() int {
	f.mu.Lock()
	defer f.mu.Unlock()
	return f.requests
}

// A timetable around "now", so it stays inside the two-year window whenever the tests run.
func timetable(title string) []byte {
	day := time.Now().AddDate(0, 0, 1).Format("20060102")
	return ics("X-WR-CALNAME:Rozvrh",
		"BEGIN:VEVENT", "UID:lecture", "SUMMARY:"+title, "LOCATION:K 324",
		"DTSTART;TZID=Europe/Prague:"+day+"T080000", "DTEND;TZID=Europe/Prague:"+day+"T094000",
		"RRULE:FREQ=WEEKLY;COUNT=3", "END:VEVENT",
		"BEGIN:VEVENT", "UID:holiday", "SUMMARY:Volno", "DTSTART;VALUE=DATE:"+day, "END:VEVENT")
}

func (e *testEnv) send(method, path, contentType string, body []byte) (int, map[string]any) {
	e.t.Helper()
	req, _ := http.NewRequest(method, e.http.URL+path, bytes.NewReader(body))
	req.Header.Set("Authorization", "Bearer "+e.token)
	if contentType != "" {
		req.Header.Set("Content-Type", contentType)
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		e.t.Fatal(err)
	}
	defer resp.Body.Close()
	var out map[string]any
	json.NewDecoder(resp.Body).Decode(&out)
	return resp.StatusCode, out
}

func (e *testEnv) addURL(address string, extra map[string]any) map[string]any {
	e.t.Helper()
	body := map[string]any{"url": address}
	for k, v := range extra {
		body[k] = v
	}
	code, out := e.request("POST", "/api/v1/calendars", e.token, body)
	if code != 201 {
		e.t.Fatalf("add: %d %v", code, out)
	}
	return out
}

func (e *testEnv) events(id string) (int, map[string]any) {
	e.t.Helper()
	return e.request("GET", "/api/v1/calendars/"+id+"/events", e.token, nil)
}

func TestSubscribingToAnAddress(t *testing.T) {
	prague(t)
	e := newTestEnv(t)
	f := newFeed(t, timetable("Statika"))
	webcal := strings.Replace(f.srv.URL, "http://", "webcal://", 1) + "/rozvrh.ics"
	_, err := normalizeCalendarURL(webcal)
	if err != nil {
		t.Fatal(err)
	}

	cal := e.addURL(f.srv.URL+"/rozvrh.ics", nil)
	eq(t, cal["name"].(string), "Rozvrh") // from X-WR-CALNAME
	eq(t, cal["color"].(string), "#2FA39A")
	eq(t, cal["source"].(string), "url")
	eq(t, int(cal["event_count"].(float64)), 4)
	if cal["last_fetch_at"] == nil || cal["last_error"] != nil {
		t.Fatalf("want a successful fetch: %v", cal)
	}

	code, out := e.events(cal["id"].(string))
	if code != 200 {
		t.Fatalf("events: %d", code)
	}
	events := list(out["events"])
	eq(t, len(events), 4)
	first := obj(events[0])
	eq(t, first["title"].(string), "Volno")
	eq(t, first["all_day"].(bool), true)
	lecture := obj(events[1])
	eq(t, lecture["location"].(string), "K 324")
	eq(t, lecture["rrule"].(string), "FREQ=WEEKLY;COUNT=3")
	if out["events_rev"].(float64) != cal["events_rev"].(float64) {
		t.Fatal("events_rev differs")
	}

	// Sync carries the calendar's metadata; older fields stay as they were.
	pulled := e.pull(0)
	eq(t, len(list(pulled["calendars"])), 1)
	eq(t, len(list(pulled["items"])), 0)

	// A second calendar takes the next free colour; the same name gets a number.
	second := e.addURL(f.srv.URL+"/rozvrh.ics", nil)
	eq(t, second["name"].(string), "Rozvrh 2")
	eq(t, second["color"].(string), "#E08A3C")
}

func TestRefreshUsesETagAndKeepsDataOnErrors(t *testing.T) {
	prague(t)
	e := newTestEnv(t)
	f := newFeed(t, timetable("Statika"))
	cal := e.addURL(f.srv.URL, map[string]any{"name": "Škola", "color": "zelená"})
	id := cal["id"].(string)
	eq(t, cal["color"].(string), "#6DAE4F")
	rev := cal["rev"].(float64)

	// Unchanged (304): the check is recorded, events stay.
	_, after := e.request("POST", "/api/v1/calendars/"+id+"/refresh", e.token, nil)
	if after["events_rev"].(float64) != cal["events_rev"].(float64) {
		t.Fatal("events_rev must not change when nothing changed")
	}

	// The feed breaks: the error is shown, the last good events stay.
	f.set([]byte("Not found"), 404)
	_, broken := e.request("POST", "/api/v1/calendars/"+id+"/refresh", e.token, nil)
	eq(t, broken["error_code"].(string), "http_status")
	if !strings.Contains(broken["last_error"].(string), "404") || broken["rev"].(float64) <= rev {
		t.Fatalf("want a recorded 404: %v", broken)
	}
	_, out := e.events(id)
	eq(t, len(list(out["events"])), 4)

	// Something that is not a calendar is an error too.
	f.set([]byte("<html>login</html>"), 200)
	_, notCal := e.request("POST", "/api/v1/calendars/"+id+"/refresh", e.token, nil)
	eq(t, notCal["error_code"].(string), "not_ical")

	// It works again with new data: error gone, events_rev up, new title.
	f.set(timetable("Dynamika"), 200)
	_, fixed := e.request("POST", "/api/v1/calendars/"+id+"/refresh", e.token, nil)
	if fixed["last_error"] != nil || fixed["events_rev"].(float64) <= cal["events_rev"].(float64) {
		t.Fatalf("want a clean refresh: %v", fixed)
	}
	_, out = e.events(id)
	eq(t, obj(list(out["events"])[1])["title"].(string), "Dynamika")
}

func TestABadAddressIsRefusedAtOnce(t *testing.T) {
	e := newTestEnv(t)
	f := newFeed(t, []byte("<html>nope</html>"))
	for _, c := range []struct{ url, code string }{
		{"ftp://example.com/a.ics", "invalid_url"},
		{"kalendář", "invalid_url"},
		{"http://127.0.0.1:9/a.ics", "unreachable"},
		{f.srv.URL, "not_ical"},
	} {
		code, out := e.request("POST", "/api/v1/calendars", e.token, map[string]any{"url": c.url})
		if code != 422 || out["code"] != c.code {
			t.Errorf("%s: want 422 %s, got %d %v", c.url, c.code, code, out)
		}
	}
	f.set([]byte("x"), 500)
	if code, out := e.request("POST", "/api/v1/calendars", e.token, map[string]any{"url": f.srv.URL}); out["code"] != "http_status" {
		t.Errorf("500: %d %v", code, out)
	}
	if code, out := e.request("POST", "/api/v1/calendars", e.token, map[string]any{"url": f.srv.URL, "color": "#000000"}); out["code"] != "invalid_color" {
		t.Errorf("colour: %d %v", code, out)
	}
	eq(t, len(list(e.pull(0)["calendars"])), 0)
}

func TestSlowAndHugeFeeds(t *testing.T) {
	e := newTestEnv(t)
	service := newCalendarService(e.db, nil)
	service.client.Timeout = 100 * time.Millisecond
	service.maxSize = 1000
	slow := newFeed(t, timetable("x"))
	slow.delay = 300 * time.Millisecond
	if _, err := service.Add(NewCalendar{URL: slow.srv.URL}); err == nil || err.(*calError).Code != "unreachable" {
		t.Fatalf("want a timeout, got %v", err)
	}
	huge := newFeed(t, append(timetable("x"), bytes.Repeat([]byte(" "), 2000)...))
	if _, err := service.Add(NewCalendar{URL: huge.srv.URL}); err == nil || err.(*calError).Code != "too_large" {
		t.Fatalf("want too_large, got %v", err)
	}
}

func TestUploadingFiles(t *testing.T) {
	prague(t)
	e := newTestEnv(t)

	// A plain text/calendar body, name and colour in the query.
	code, cal := e.send("POST", "/api/v1/calendars?name=Sm%C4%9Bny&color=red", "text/calendar", timetable("Směna"))
	if code != 201 {
		t.Fatalf("upload: %d %v", code, cal)
	}
	eq(t, cal["name"].(string), "Směny")
	eq(t, cal["source"].(string), "file")
	eq(t, cal["color"].(string), "#D9605A")
	id := cal["id"].(string)

	// Multipart, as a phone's file picker sends it; without a name the calendar's own is used.
	var buf bytes.Buffer
	mw := multipart.NewWriter(&buf)
	part, _ := mw.CreateFormFile("file", "svatky.ics")
	part.Write(ics("BEGIN:VEVENT", "UID:s", "SUMMARY:Svátek", "DTSTART;VALUE=DATE:"+time.Now().Format("20060102"), "END:VEVENT"))
	mw.Close()
	code, second := e.send("POST", "/api/v1/calendars", mw.FormDataContentType(), buf.Bytes())
	if code != 201 {
		t.Fatalf("multipart: %d %v", code, second)
	}
	eq(t, second["name"].(string), "svatky")

	// Not a calendar: refused, shown at the field.
	code, out := e.send("POST", "/api/v1/calendars", "text/calendar", []byte("hello"))
	if code != 422 || out["code"] != "not_ical" {
		t.Fatalf("want not_ical, got %d %v", code, out)
	}

	// A newer file replaces the events.
	code, updated := e.send("PUT", "/api/v1/calendars/"+id+"/file", "text/calendar", timetable("Noční"))
	if code != 200 || updated["events_rev"].(float64) <= cal["events_rev"].(float64) {
		t.Fatalf("newer file: %d %v", code, updated)
	}
	_, events := e.events(id)
	eq(t, obj(list(events["events"])[1])["title"].(string), "Noční")

	// Refreshing a file only expands it again.
	code, _ = e.request("POST", "/api/v1/calendars/"+id+"/refresh", e.token, nil)
	eq(t, code, 200)
}

// A file over 1 MB from a phone's file picker, on a system without a temporary folder
// (the Docker image is FROM scratch)
func TestALargeMultipartUploadNeedsNoTempFolder(t *testing.T) {
	prague(t)
	t.Setenv("TMPDIR", filepath.Join(t.TempDir(), "missing"))
	e := newTestEnv(t)
	lines := []string{}
	day := time.Now()
	for i := 0; len(strings.Join(lines, "\r\n")) < 2<<20; i++ {
		lines = append(lines, "BEGIN:VEVENT", fmt.Sprintf("UID:e%d", i), "SUMMARY:"+strings.Repeat("Přednáška ", 20),
			"DTSTART;VALUE=DATE:"+day.AddDate(0, 0, i%300).Format("20060102"), "END:VEVENT")
	}
	var buf bytes.Buffer
	mw := multipart.NewWriter(&buf)
	part, _ := mw.CreateFormFile("file", "velky.ics")
	part.Write(ics(lines...))
	mw.Close()
	code, out := e.send("POST", "/api/v1/calendars", mw.FormDataContentType(), buf.Bytes())
	if code != 201 {
		t.Fatalf("a 2 MB multipart upload: %d %v", code, out)
	}
}

func TestEditingHidingAndDeleting(t *testing.T) {
	prague(t)
	e := newTestEnv(t)
	_, a := e.send("POST", "/api/v1/calendars?name=A", "text/calendar", timetable("x"))
	_, b := e.send("POST", "/api/v1/calendars?name=B", "text/calendar", timetable("y"))
	id := a["id"].(string)
	since := int(e.pull(0)["rev"].(float64))

	code, out := e.request("PATCH", "/api/v1/calendars/"+id, e.token, map[string]any{"name": "Práce", "color": "#c9a43a", "hidden": true})
	if code != 200 {
		t.Fatalf("patch: %d %v", code, out)
	}
	eq(t, out["name"].(string), "Práce")
	eq(t, out["color"].(string), "#C9A43A")
	eq(t, out["hidden"].(bool), true)
	if out["events_rev"].(float64) != a["events_rev"].(float64) {
		t.Fatal("a new name must not make clients download the events again")
	}
	changed := list(e.pull(since)["calendars"])
	eq(t, len(changed), 1)

	code, out = e.request("POST", "/api/v1/calendars/"+id, e.token, map[string]any{"name": "b"}) // POST works as PATCH too
	if code != 409 || out["code"] != "name_taken" {
		t.Fatalf("want name_taken, got %d %v", code, out)
	}

	// A subscription can replace the file.
	f := newFeed(t, timetable("z"))
	code, out = e.request("PATCH", "/api/v1/calendars/"+b["id"].(string), e.token, map[string]any{"url": f.srv.URL})
	if code != 200 || out["source"] != "url" || out["url"] != f.srv.URL {
		t.Fatalf("url: %d %v", code, out)
	}

	code, out = e.request("DELETE", "/api/v1/calendars/"+id, e.token, nil)
	if code != 200 || out["deleted_at"] == nil {
		t.Fatalf("delete: %d %v", code, out)
	}
	if code, _ := e.events(id); code != 404 {
		t.Fatalf("events of a deleted calendar: %d", code)
	}
	tomb := list(e.pull(since)["calendars"])
	found := false
	for _, c := range tomb {
		found = found || (obj(c)["id"] == id && obj(c)["deleted_at"] != nil)
	}
	if !found {
		t.Fatal("deletion must reach clients")
	}
	if code, _ := e.request("PATCH", "/api/v1/calendars/"+id, e.token, map[string]any{"hidden": false}); code != 404 {
		t.Fatalf("patching a deleted calendar: %d", code)
	}
	var n int
	e.db.QueryRow("SELECT COUNT(*) FROM calendar_events WHERE calendar_id = ?", id).Scan(&n)
	eq(t, n, 0)
}

func TestCalendarAPINeedsAToken(t *testing.T) {
	e := newTestEnv(t)
	for _, path := range []string{"/api/v1/calendars", "/api/v1/calendars/x/events"} {
		if code, _ := e.request("GET", path, "", nil); code != 401 {
			t.Errorf("%s: %d", path, code)
		}
	}
}

func TestDueRefreshesAndANewDay(t *testing.T) {
	prague(t)
	e := newTestEnv(t)
	f := newFeed(t, timetable("x"))
	service := newCalendarService(e.db, nil)
	now := time.Now()
	service.now = func() time.Time { return now }
	if _, err := service.Add(NewCalendar{URL: f.srv.URL}); err != nil {
		t.Fatal(err)
	}
	if _, err := service.Add(NewCalendar{Name: "file", Data: timetable("y")}); err != nil {
		t.Fatal(err)
	}
	service.RefreshDue()
	eq(t, f.count(), 1) // just added: nothing due

	now = now.Add(time.Hour)
	service.RefreshDue()
	eq(t, f.count(), 2)

	// Two years later everything has left the window.
	now = now.AddDate(2, 0, 0)
	service.RefreshDue()
	cals, _ := queryCalendars(e.db, "WHERE deleted_at IS NULL")
	for _, c := range cals {
		eq(t, c.EventCount, 0)
	}
}

func TestCalendarCLI(t *testing.T) {
	prague(t)
	e := newTestEnv(t)
	f := newFeed(t, timetable("x"))
	file := filepath.Join(e.dir, "smeny.ics")
	os.WriteFile(file, timetable("Směna"), 0o644)
	stdin = bytes.NewReader(timetable("Ze vstupu"))
	t.Cleanup(func() { stdin = os.Stdin })

	runOK := func(args ...string) string {
		t.Helper()
		var out, errOut bytes.Buffer
		if code := run(args, &out, &errOut); code != 0 {
			t.Fatalf("%v: %d %s", args, code, errOut.String())
		}
		return out.String()
	}
	runOK("calendar", "add", "Rozvrh", f.srv.URL, "--color", "pink")
	runOK("calendar", "add", "Směny", file)
	runOK("calendar", "add", "Práce", "-")
	listed := runOK("calendar", "list")
	for _, want := range []string{"Rozvrh", "pink", "url", "Směny", "file", "Práce", "4 events"} {
		if !strings.Contains(listed, want) {
			t.Fatalf("list lacks %q:\n%s", want, listed)
		}
	}
	runOK("calendar", "refresh", "rozvrh")
	f.set(nil, 500)
	var out, errOut bytes.Buffer
	if code := run([]string{"calendar", "refresh", "Rozvrh"}, &out, &errOut); code != 1 || !strings.Contains(errOut.String(), "500") {
		t.Fatalf("want a failed refresh: %d %s", code, errOut.String())
	}
	if status := runOK("status"); !strings.Contains(status, "Calendars") || !strings.Contains(status, "✗ Rozvrh") {
		t.Fatalf("status:\n%s", status)
	}
	runOK("calendar", "remove", "Práce")
	if code := run([]string{"calendar", "remove", "Práce"}, &out, &errOut); code != 1 {
		t.Fatal("removing twice must fail")
	}
	if code := run([]string{"calendar", "add", "Rozvrh", file}, &out, &errOut); code != 1 {
		t.Fatal("a taken name must fail")
	}
}

func TestCalendarsAreInCopiesAndComeBackWithARestore(t *testing.T) {
	prague(t)
	e := newTestEnv(t)
	_, cal := e.send("POST", "/api/v1/calendars?name=Rozvrh", "text/calendar", timetable("x"))
	mirror := filepath.Join(e.dir, "mirrors", "nas")
	os.MkdirAll(mirror, 0o755)
	e.mirrors.CopyNow()
	data, _ := os.ReadFile(filepath.Join(mirror, mirrorJSONFile))
	if !strings.Contains(string(data), `"name": "Rozvrh"`) {
		t.Fatal("the JSON copy lacks the calendar")
	}

	e.request("DELETE", "/api/v1/calendars/"+cal["id"].(string), e.token, nil)
	before := e.pull(0)["rev"].(float64)
	if err := restoreFrom(e.db, filepath.Join(mirror, mirrorDBFile)); err != nil {
		t.Fatal(err)
	}
	cals := list(e.pull(int(before))["calendars"])
	eq(t, len(cals), 1)
	restored := obj(cals[0])
	if restored["deleted_at"] != nil || restored["events_rev"].(float64) <= before {
		t.Fatalf("want the calendar back with new events: %v", restored)
	}
	_, events := e.events(cal["id"].(string))
	eq(t, len(list(events["events"])), 4)
}

func calendarNames(v any) string {
	var names []string
	for _, c := range list(v) {
		names = append(names, obj(c)["name"].(string))
	}
	return strings.Join(names, " ")
}

func TestColoursFromAWallpaper(t *testing.T) {
	prague(t)
	e := newTestEnv(t)
	f := newFeed(t, timetable("x"))
	cal := e.addURL(f.srv.URL, map[string]any{"name": "A", "color": "#fedcba", "palette": 3})
	eq(t, cal["color"], "#FEDCBA")
	eq(t, cal["palette"], 3.0)
	// Files carry it in the address
	code, file := e.send("POST", "/api/v1/calendars?name=B&color=%23123456&palette=16", "text/calendar", timetable("y"))
	eq(t, code, 201)
	eq(t, file["palette"], 16.0)

	id := cal["id"].(string)
	patch := func(body map[string]any) (int, map[string]any) {
		return e.request("PATCH", "/api/v1/calendars/"+id, e.token, body)
	}
	// Another change leaves the colour be; a new wallpaper sends both
	_, out := patch(map[string]any{"hidden": true})
	eq(t, out["palette"], 3.0)
	_, out = patch(map[string]any{"color": "#ABCDEF", "palette": 3})
	eq(t, out["color"], "#ABCDEF")
	// The same again brings no new rev
	rev := out["rev"]
	_, out = patch(map[string]any{"color": "#ABCDEF", "palette": 3})
	eq(t, out["rev"], rev)

	for _, bad := range []map[string]any{
		{"palette": 3}, {"color": "#ABCDEF"}, {"color": "#ABCDE", "palette": 3}, {"color": "teal", "palette": 3},
		{"color": "#ABCDEF", "palette": 0}, {"color": "#ABCDEF", "palette": 17},
	} {
		code, answer := patch(bad)
		if code != 422 || answer["code"] != "invalid_color" {
			t.Errorf("%v: %d %v", bad, code, answer)
		}
	}
	// A colour alone (an older app) is a fixed one again, even when it looks the same
	patch(map[string]any{"color": "#2FA39A", "palette": 1})
	_, out = patch(map[string]any{"color": "#2FA39A"})
	if out["palette"] != nil || out["color"] != "#2FA39A" {
		t.Fatalf("want a fixed colour: %v", out)
	}
	var stdout, stderr bytes.Buffer
	run([]string{"calendar", "list"}, &stdout, &stderr)
	if text := stdout.String(); !strings.Contains(text, "auto") || !strings.Contains(text, "teal") {
		t.Fatalf("list:\n%s", text)
	}
}

func TestOrderOfCalendars(t *testing.T) {
	prague(t)
	e := newTestEnv(t)
	ids := map[string]string{}
	for _, name := range []string{"A", "B", "C", "D"} {
		_, cal := e.send("POST", "/api/v1/calendars?name="+name, "text/calendar", timetable("x"))
		ids[name] = cal["id"].(string)
	}
	order := func(body any) (int, map[string]any) {
		return e.request("PUT", "/api/v1/calendars/order", e.token, body)
	}
	before := int(e.pull(0)["rev"].(float64))
	// Unknown ids are skipped, those not named stay behind in their order
	code, out := order(map[string]any{"ids": []string{ids["C"], "nope", ids["B"], ids["C"]}})
	eq(t, code, 200)
	eq(t, calendarNames(out["calendars"]), "C B A D")
	// Only the moved ones come with the next sync, without their events
	changed := list(e.pull(before)["calendars"])
	eq(t, len(changed), 2) // B and D keep their places
	for _, c := range changed {
		if obj(c)["events_rev"].(float64) > float64(before) {
			t.Error("the events did not change")
		}
	}
	// The same order again is no change
	rev := e.pull(0)["rev"]
	order(map[string]any{"ids": []string{ids["C"], ids["B"], ids["A"], ids["D"]}})
	eq(t, e.pull(0)["rev"], rev)
	_, listed := e.request("GET", "/api/v1/calendars", e.token, nil)
	eq(t, calendarNames(listed["calendars"]), "C B A D")
	// A new one goes last, also after one was deleted
	e.request("DELETE", "/api/v1/calendars/"+ids["B"], e.token, nil)
	e.send("POST", "/api/v1/calendars?name=E", "text/calendar", timetable("x"))
	_, listed = e.request("GET", "/api/v1/calendars", e.token, nil)
	eq(t, calendarNames(listed["calendars"]), "C A D E")
	if code, _ := order(map[string]any{}); code != 422 {
		t.Errorf("without ids: %d", code)
	}
}

// oldDatabase is one from before migration 4 (0.15.3), with two calendars and a deleted one.
func oldDatabase(t *testing.T, path string) {
	t.Helper()
	db, err := sql.Open("sqlite", "file:"+path)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	for _, m := range append(slices.Clone(migrations[:3]), `PRAGMA user_version = 3;
		INSERT INTO calendars (id, name, color, source, created_at, updated_at, deleted_at, rev, events_rev) VALUES
			('b', 'Later', '#E08A3C', 'file', '2026-11-02T00:00:00Z', '2026-11-02T00:00:00Z', NULL, 4, 4),
			('a', 'First', '#2FA39A', 'file', '2026-11-01T00:00:00Z', '2026-11-01T00:00:00Z', NULL, 5, 5),
			('c', 'Gone', '#2FA39A', 'file', '2026-10-01T00:00:00Z', '2026-10-01T00:00:00Z', '2026-10-02T00:00:00Z', 3, 3);
		INSERT INTO calendar_events (calendar_id, uid, occurrence, title, start, tz) VALUES ('a', 'u', 'o', 'Event', '2026-11-20', '');
		UPDATE sync_state SET rev = 5, data_id = 'old'`) {
		if _, err := db.Exec(m); err != nil {
			t.Fatal(err)
		}
	}
}

func TestOlderDatabaseGetsPositions(t *testing.T) {
	path := filepath.Join(t.TempDir(), "old.db")
	oldDatabase(t, path)
	db, err := openDB(path)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	list, err := queryCalendars(db, "WHERE rev > 5"+calendarOrder)
	if err != nil || len(list) != 2 {
		t.Fatalf("want both calendars with a new rev: %v %v", list, err)
	}
	if a, b := list[0], list[1]; a.ID != "a" || a.Position != 1 || b.Position != 2 || a.Palette != nil || a.EventsRev != 5 {
		t.Fatalf("%+v", list)
	}
}

func TestRestoreOfABackupWithoutPositions(t *testing.T) {
	e := newTestEnv(t)
	e.send("POST", "/api/v1/calendars?name=Now&color=%23123456&palette=2", "text/calendar", timetable("x"))
	backup := filepath.Join(t.TempDir(), "old.db")
	oldDatabase(t, backup)
	if err := restoreFrom(e.db, backup); err != nil {
		t.Fatal(err)
	}
	_, listed := e.request("GET", "/api/v1/calendars", e.token, nil)
	eq(t, calendarNames(listed["calendars"]), "First Later")
	first := obj(list(listed["calendars"])[0])
	eq(t, first["position"], 1.0)
	_, events := e.events("a")
	eq(t, len(list(events["events"])), 1)
}
