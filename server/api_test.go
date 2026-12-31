package main

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"net/http/httputil"
	"net/url"
	"path/filepath"
	"strings"
	"testing"
	"testing/fstest"
	"time"
)

const t1 = "2026-11-24T10:00:00Z"
const t2 = "2026-11-24T11:00:00Z"

type testEnv struct {
	t       *testing.T
	db      *sql.DB
	mirrors *Mirrors
	http    *httptest.Server
	token   string
	dir     string
	api     *server
}

func newTestEnv(t *testing.T) *testEnv {
	t.Helper()
	dir := t.TempDir()
	t.Setenv("CHECKTHAT_DB", filepath.Join(dir, "checkthat.db"))
	t.Setenv("CHECKTHAT_URL", "http://127.0.0.1:9")
	db, err := openDB(filepath.Join(dir, "checkthat.db"))
	if err != nil {
		t.Fatal(err)
	}
	// Test folders are plain directories, not mounts, so the mount check is off.
	mirrors := newMirrors(db, filepath.Join(dir, "mirrors"), 14, false)
	desktop := fstest.MapFS{
		desktopInstaller: {Data: []byte("#!/bin/sh\nSERVER=\"{{SERVER}}\"\n")},
		desktopArchive:   {Data: []byte("archive")},
	}
	api := &server{db: db, mirrors: mirrors, desktop: desktop}
	srv := httptest.NewServer(api.routes())
	token, err := createDevice(db, "test")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { srv.Close(); db.Close() })
	return &testEnv{t: t, db: db, mirrors: mirrors, http: srv, token: token, dir: dir, api: api}
}

func (e *testEnv) request(method, path, token string, body any) (int, map[string]any) {
	e.t.Helper()
	var reader *bytes.Reader
	if body != nil {
		data, _ := json.Marshal(body)
		reader = bytes.NewReader(data)
	} else {
		reader = bytes.NewReader(nil)
	}
	req, _ := http.NewRequest(method, e.http.URL+path, reader)
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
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

func (e *testEnv) push(items []map[string]any, countdowns []map[string]any) map[string]any {
	e.t.Helper()
	if items == nil {
		items = []map[string]any{}
	}
	if countdowns == nil {
		countdowns = []map[string]any{}
	}
	code, out := e.request("POST", "/api/v1/sync", e.token, map[string]any{"items": items, "countdowns": countdowns})
	if code != 200 {
		e.t.Fatalf("push: %d %v", code, out)
	}
	return out
}

func (e *testEnv) pull(since int) map[string]any {
	e.t.Helper()
	code, out := e.request("GET", "/api/v1/sync?since="+itoa(since), e.token, nil)
	if code != 200 {
		e.t.Fatalf("pull: %d %v", code, out)
	}
	return out
}

func itoa(n int) string { b, _ := json.Marshal(n); return string(b) }

func item(overrides map[string]any) map[string]any {
	it := map[string]any{
		"id": "a1", "title": "Konzultace – projekt", "start": "2026-11-30T14:00:00+01:00",
		"created_at": t1, "updated_at": t1,
	}
	for k, v := range overrides {
		it[k] = v
	}
	return it
}

func list(v any) []any         { return v.([]any) }
func obj(v any) map[string]any { return v.(map[string]any) }

func TestHealthNeedsNoToken(t *testing.T) {
	e := newTestEnv(t)
	code, out := e.request("GET", "/api/v1/health", "", nil)
	if code != 200 || out["status"] != "ok" {
		t.Fatalf("%d %v", code, out)
	}
}

// Devices reach the server over HTTPS through a reverse proxy, also under a path
func TestBehindAnHTTPSProxy(t *testing.T) {
	e := newTestEnv(t)
	target, err := url.Parse(e.http.URL)
	if err != nil {
		t.Fatal(err)
	}
	for _, prefix := range []string{"", "/checkthat"} {
		proxy := httptest.NewTLSServer(http.StripPrefix(prefix, &httputil.ReverseProxy{Rewrite: func(r *httputil.ProxyRequest) {
			r.SetURL(target)
			r.SetXForwarded()
			if prefix != "" {
				r.Out.Header.Set("X-Forwarded-Prefix", prefix)
			}
		}}))
		defer proxy.Close()
		ask := func(method, path, token, body string) (int, string) {
			t.Helper()
			req, err := http.NewRequest(method, proxy.URL+prefix+path, strings.NewReader(body))
			if err != nil {
				t.Fatal(err)
			}
			if token != "" {
				req.Header.Set("Authorization", "Bearer "+token)
			}
			resp, err := proxy.Client().Do(req)
			if err != nil {
				t.Fatal(err)
			}
			defer resp.Body.Close()
			answer, err := io.ReadAll(resp.Body)
			if err != nil {
				t.Fatal(err)
			}
			return resp.StatusCode, string(answer)
		}
		if code, body := ask("GET", "/api/v1/health", "", ""); code != 200 || !strings.Contains(body, `"ok"`) {
			t.Errorf("%q health: %d %s", prefix, code, body)
		}
		if code, _ := ask("GET", "/api/v1/sync", "wrong", ""); code != 401 {
			t.Errorf("%q wrong token: %d", prefix, code)
		}
		if code, body := ask("GET", "/api/v1/sync", e.token, ""); code != 200 {
			t.Errorf("%q sync: %d %s", prefix, code, body)
		}
		// The installer knows the address from outside
		if code, body := ask("GET", "/desktop/install", "", ""); code != 200 || !strings.Contains(body, `SERVER="`+proxy.URL+prefix+`"`) {
			t.Errorf("%q install: %d %s", prefix, code, body)
		}
	}
}

func TestSyncNeedsAValidToken(t *testing.T) {
	e := newTestEnv(t)
	if code, _ := e.request("GET", "/api/v1/sync", "", nil); code != 401 {
		t.Fatalf("no token: %d", code)
	}
	if code, _ := e.request("GET", "/api/v1/sync", "nope", nil); code != 401 {
		t.Fatalf("wrong token: %d", code)
	}
}

func TestRevokedTokenIsRefused(t *testing.T) {
	e := newTestEnv(t)
	if ok, _ := revokeDevice(e.db, "test"); !ok {
		t.Fatal("revoke failed")
	}
	if code, _ := e.request("GET", "/api/v1/sync", e.token, nil); code != 401 {
		t.Fatalf("revoked token: %d", code)
	}
}

func TestPushThenPullReturnsOnlyNewerChanges(t *testing.T) {
	e := newTestEnv(t)
	res := e.push([]map[string]any{item(nil)}, nil)
	if res["rev"] != 1.0 || len(list(res["applied"])) != 1 || len(list(res["stale"])) != 0 {
		t.Fatalf("push result %v", res)
	}
	all := e.pull(0)
	items := list(all["items"])
	if len(items) != 1 || obj(items[0])["id"] != "a1" || obj(items[0])["rev"] != 1.0 {
		t.Fatalf("pull %v", all)
	}
	if len(list(e.pull(1)["items"])) != 0 {
		t.Fatal("since=1 should be empty")
	}
}

func TestLaterWriteWinsAndOlderOneIsStale(t *testing.T) {
	e := newTestEnv(t)
	e.push([]map[string]any{item(map[string]any{"title": "nová verze", "updated_at": t2})}, nil)
	res := e.push([]map[string]any{item(map[string]any{"title": "stará verze", "updated_at": t1})}, nil)
	if stale := list(res["stale"]); len(stale) != 1 || stale[0] != "a1" {
		t.Fatalf("stale %v", res)
	}
	if title := obj(list(e.pull(0)["items"])[0])["title"]; title != "nová verze" {
		t.Fatalf("title %v", title)
	}
}

// A device whose clock runs years ahead: the server's clock decides. Its change is stored
// as of the server's now, and a later change from another device still wins.
func TestAClockAheadDoesNotWinForEver(t *testing.T) {
	e := newTestEnv(t)
	at := func(s string) func() time.Time {
		return func() time.Time { v, _ := time.Parse(time.RFC3339, s); return v }
	}
	defer func(old func() time.Time) { serverNow = old }(serverNow)

	serverNow = at(t1)
	e.push([]map[string]any{item(map[string]any{"title": "z budoucnosti", "updated_at": "2099-01-01T00:00:00Z"})}, nil)
	stored := obj(list(e.pull(0)["items"])[0])
	eq(t, stored["updated_at"].(string), t1)
	eq(t, stored["created_at"].(string) <= t1, true)

	serverNow = at(t2)
	res := e.push([]map[string]any{item(map[string]any{"title": "pozdější", "updated_at": "2026-11-24T10:30:00Z"})}, nil)
	if len(list(res["stale"])) != 0 {
		t.Fatalf("the later change was refused: %v", res)
	}

	// Stored before the server kept stamps back: counts as now, so it doesn't win either
	if _, err := e.db.Exec("UPDATE items SET updated_at = '2099-01-01T00:00:00Z' WHERE id = 'a1'"); err != nil {
		t.Fatal(err)
	}
	res = e.push([]map[string]any{item(map[string]any{"title": "ještě pozdější", "updated_at": t2})}, nil)
	if len(list(res["stale"])) != 0 {
		t.Fatalf("an old stamp from the future still won: %v", res)
	}
	eq(t, obj(list(e.pull(0)["items"])[0])["title"].(string), "ještě pozdější")
}

func TestRepeatedSendDoesNotMakeANewRev(t *testing.T) {
	e := newTestEnv(t)
	it := item(map[string]any{"id": "r1", "title": "Konzultace"})
	first := e.push([]map[string]any{it}, nil)
	again := e.push([]map[string]any{it}, nil)
	if again["rev"] != first["rev"] || len(list(again["applied"])) != 1 {
		t.Fatalf("a repeated send should be applied without a new rev: %v then %v", first, again)
	}
	// Same updated_at, other content (a client from before stampAfter): the later write still wins
	other := item(map[string]any{"id": "r1", "title": "Konzultace B-201"})
	if out := e.push([]map[string]any{other}, nil); out["rev"] == first["rev"] {
		t.Fatalf("other content with the same updated_at should be stored: %v", out)
	}
	if got := obj(list(e.pull(0)["items"])[0])["title"]; got != "Konzultace B-201" {
		t.Errorf("title %v", got)
	}
}

func TestDeletionIsDeliveredAsATombstone(t *testing.T) {
	e := newTestEnv(t)
	e.push([]map[string]any{item(nil)}, nil)
	e.push([]map[string]any{item(map[string]any{"updated_at": t2, "deleted_at": t2})}, nil)
	changes := list(e.pull(1)["items"])
	if len(changes) != 1 || obj(changes[0])["deleted_at"] == nil {
		t.Fatalf("changes %v", changes)
	}
}

func TestTimedEventOverSeveralDays(t *testing.T) {
	e := newTestEnv(t)
	e.push([]map[string]any{item(map[string]any{
		"title": "Víkendová akce", "start": "2026-11-28T08:00:00+01:00", "end": "2026-11-29T16:00:00+01:00",
		"reminders": []any{map[string]any{"kind": "before", "minutes": 60}},
	})}, nil)
	it := obj(list(e.pull(0)["items"])[0])
	if it["start"] != "2026-11-28T08:00:00+01:00" || it["end"] != "2026-11-29T16:00:00+01:00" {
		t.Fatalf("range %v", it)
	}
	if r := obj(list(it["reminders"])[0]); r["kind"] != "before" || r["minutes"] != 60.0 {
		t.Fatalf("reminder %v", r)
	}
}

func TestAllDayRangeAndYearlyRepeat(t *testing.T) {
	e := newTestEnv(t)
	e.push([]map[string]any{
		item(map[string]any{"id": "ntk", "title": "Prázdniny", "all_day": true, "start": "2026-12-27", "end": "2026-12-31"}),
		item(map[string]any{"id": "nso", "title": "Předplatné", "all_day": true, "start": "2027-03-08",
			"rrule":     "RRULE:FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=8",
			"reminders": []any{map[string]any{"kind": "day", "days_before": 0, "at": "09:00"}}}),
	}, nil)
	byID := map[string]map[string]any{}
	for _, v := range list(e.pull(0)["items"]) {
		byID[obj(v)["id"].(string)] = obj(v)
	}
	if byID["ntk"]["all_day"] != true || byID["ntk"]["end"] != "2026-12-31" {
		t.Fatalf("ntk %v", byID["ntk"])
	}
	if byID["nso"]["rrule"] != "FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=8" {
		t.Fatalf("nso %v", byID["nso"])
	}
}

func TestInvalidItemsAreRejected(t *testing.T) {
	e := newTestEnv(t)
	bad := []map[string]any{
		item(map[string]any{"all_day": true, "start": "2026-11-28T08:00:00+01:00"}),
		item(map[string]any{"start": "2026-11-28T08:00:00"}),
		item(map[string]any{"start": "2026-11-29T16:00:00+01:00", "end": "2026-11-28T08:00:00+01:00"}),
		item(map[string]any{"start": nil, "end": "2026-11-28T08:00:00+01:00"}),
		item(map[string]any{"tz": "Mars/Olympus"}),
		item(map[string]any{"rrule": "každý rok"}),
		item(map[string]any{"title": ""}),
		item(map[string]any{"id": "s mezerou"}),
		item(map[string]any{"reminders": []any{map[string]any{"kind": "day", "minutes": 5}}}),
	}
	for _, it := range bad {
		if code, out := e.request("POST", "/api/v1/sync", e.token, map[string]any{"items": []any{it}}); code != 422 {
			t.Errorf("expected 422 for %v, got %d %v", it, code, out)
		}
	}
}

// A newer app may send fields this server doesn't know yet: its changes must not be refused
func TestUnknownFieldsAreIgnored(t *testing.T) {
	e := newTestEnv(t)
	it := item(map[string]any{"color": "red", "reminders": []any{map[string]any{"kind": "before", "minutes": 5, "sound": "bell"}}})
	code, out := e.request("POST", "/api/v1/sync", e.token, map[string]any{"items": []any{it}, "habits": []any{}})
	if code != 200 || len(out["applied"].([]any)) != 1 {
		t.Fatalf("sync: %d %v", code, out)
	}
	code, out = e.request("POST", "/api/v1/calendars", e.token, map[string]any{"name": "Práce", "url": newFeed(t, timetable("Porada")).srv.URL, "icon": "x"})
	if code != 201 {
		t.Fatalf("add a calendar: %d %v", code, out)
	}
	code, out = e.request("POST", "/api/v1/calendars/"+out["id"].(string), e.token, map[string]any{"hidden": true, "icon": "x"})
	if code != 200 || out["hidden"] != true {
		t.Fatalf("change a calendar: %d %v", code, out)
	}
}

func TestTooLargeUploadIsRefusedAs413(t *testing.T) {
	e := newTestEnv(t)
	huge := item(map[string]any{"notes": strings.Repeat("x", maxBody)})
	if code, out := e.request("POST", "/api/v1/sync", e.token, map[string]any{"items": []any{huge}}); code != 413 {
		t.Errorf("expected 413, got %d %v", code, out)
	}
}

func TestUndatedItemIsAllowed(t *testing.T) {
	e := newTestEnv(t)
	e.push([]map[string]any{item(map[string]any{"start": nil})}, nil)
	if obj(list(e.pull(0)["items"])[0])["start"] != nil {
		t.Fatal("start should be null")
	}
}

func TestCountdownRoundtrip(t *testing.T) {
	e := newTestEnv(t)
	e.push(nil, []map[string]any{{
		"id": "cd1", "name": "Nový rok", "date": "2027-01-01", "kind": "other",
		"reminders": []any{
			map[string]any{"kind": "day", "days_before": 3, "at": "09:00"},
			map[string]any{"kind": "day", "days_before": 0, "at": "09:00"},
		},
		"created_at": t1, "updated_at": t1,
	}})
	cd := obj(list(e.pull(0)["countdowns"])[0])
	if cd["date"] != "2027-01-01" || cd["year_known"] != false || len(list(cd["reminders"])) != 2 {
		t.Fatalf("countdown %v", cd)
	}
}

func TestCountdownRejectsTimedReminders(t *testing.T) {
	e := newTestEnv(t)
	code, _ := e.request("POST", "/api/v1/sync", e.token, map[string]any{"countdowns": []any{map[string]any{
		"id": "cd1", "name": "X", "date": "2027-01-01",
		"reminders":  []any{map[string]any{"kind": "before", "minutes": 5}},
		"created_at": t1, "updated_at": t1,
	}}})
	if code != 422 {
		t.Fatalf("got %d", code)
	}
}

func TestSinceMustBeANumber(t *testing.T) {
	e := newTestEnv(t)
	if code, _ := e.request("GET", "/api/v1/sync?since=abc", e.token, nil); code != 422 {
		t.Fatalf("got %d", code)
	}
}

func TestCLITokens(t *testing.T) {
	newTestEnv(t)
	var out, errOut bytes.Buffer
	if run([]string{"token", "create", "telefon"}, &out, &errOut) != 0 {
		t.Fatal(errOut.String())
	}
	if hint := out.String(); !strings.Contains(hint, "curl -fsSL http://<server>:<port>/desktop/install | sh -s ") ||
		!strings.Contains(hint, "Replace http://<server>:<port> with") {
		t.Fatal(hint)
	}
	if run([]string{"token", "create", "telefon"}, &out, &errOut) != 1 {
		t.Fatal("duplicate device accepted")
	}
	out.Reset()
	run([]string{"token", "list"}, &out, &errOut)
	if !strings.Contains(out.String(), "telefon") {
		t.Fatal(out.String())
	}
	if run([]string{"token", "revoke", "telefon"}, &out, &errOut) != 0 {
		t.Fatal("revoke failed")
	}
	if run([]string{"token", "revoke", "telefon"}, &out, &errOut) != 1 {
		t.Fatal("second revoke should fail")
	}
	// Deleted, the revoked device is gone from the list and its name can be used again
	if run([]string{"token", "delete", "telefon"}, &out, &errOut) != 0 {
		t.Fatal("delete failed: " + errOut.String())
	}
	out.Reset()
	run([]string{"token", "list"}, &out, &errOut)
	if strings.Contains(out.String(), "telefon") {
		t.Fatal(out.String())
	}
	if run([]string{"token", "delete", "telefon"}, &out, &errOut) != 1 {
		t.Fatal("deleting a missing device should fail")
	}
	if run([]string{"token", "create", "telefon"}, &out, &errOut) != 0 {
		t.Fatal("the name is not free again: " + errOut.String())
	}
}

func TestDeletedTokenIsRefused(t *testing.T) {
	e := newTestEnv(t)
	if ok, _ := deleteDevice(e.db, "test"); !ok {
		t.Fatal("delete failed")
	}
	if code, _ := e.request("GET", "/api/v1/sync", e.token, nil); code != 401 {
		t.Fatalf("deleted token: %d", code)
	}
}

func TestUnknownCommandShowsUsage(t *testing.T) {
	var out, errOut bytes.Buffer
	if run([]string{"nesmysl"}, &out, &errOut) != 2 || !strings.Contains(errOut.String(), "checkthat status") {
		t.Fatalf("usage not shown: %q", errOut.String())
	}
}

func get(t *testing.T, url string) (int, string) {
	t.Helper()
	resp, err := http.Get(url)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	body, _ := io.ReadAll(resp.Body)
	return resp.StatusCode, string(body)
}

func TestDesktopInstallerKnowsTheServerAddress(t *testing.T) {
	e := newTestEnv(t)
	code, body := get(t, e.http.URL+"/desktop/install")
	if code != 200 || !strings.Contains(body, `SERVER="`+e.http.URL+`"`) {
		t.Fatalf("%d %q", code, body)
	}
	if code, body := get(t, e.http.URL+"/desktop/version"); code != 200 || strings.TrimSpace(body) != version {
		t.Fatalf("version %d %q", code, body)
	}
	if code, body := get(t, e.http.URL+"/desktop/checkthat-desktop.tar.gz"); code != 200 || body != "archive" {
		t.Fatalf("archive %d %q", code, body)
	}
}

func TestDesktopEndpointsWithoutAWidgetAnswerNotFound(t *testing.T) {
	e := newTestEnv(t)
	plain := httptest.NewServer((&server{db: e.db, mirrors: e.mirrors, desktop: desktopDist()}).routes())
	defer plain.Close()
	for _, path := range []string{"/desktop/install", "/desktop/version", "/desktop/checkthat-desktop.tar.gz"} {
		if code, _ := get(t, plain.URL+path); code != 404 {
			t.Errorf("%s: %d", path, code)
		}
	}
}

func TestTokenIsTheLastLineOfTheOutput(t *testing.T) {
	e := newTestEnv(t)
	var out, errOut bytes.Buffer
	if run([]string{"token", "create", "desktop"}, &out, &errOut) != 0 {
		t.Fatal(errOut.String())
	}
	lines := strings.Split(strings.TrimSpace(out.String()), "\n")
	token := lines[len(lines)-1]
	if code, _ := e.request("GET", "/api/v1/sync", token, nil); code != 200 {
		t.Fatalf("last line %q is not a working token", token)
	}
	if !strings.Contains(out.String(), "/desktop/install | sh -s "+token) {
		t.Fatal(out.String())
	}
}
