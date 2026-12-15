package main

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"testing"
	"time"
)

func titlesIn(t *testing.T, path string) []string {
	t.Helper()
	db, err := sql.Open("sqlite", "file:"+path+"?mode=ro&immutable=1")
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	titles, err := columnStrings(db, "SELECT title FROM items ORDER BY title")
	if err != nil {
		t.Fatal(err)
	}
	return titles
}

func weekendItem(id, title string) map[string]any {
	return item(map[string]any{"id": id, "title": title,
		"start": "2026-11-28T08:00:00+01:00", "end": "2026-11-29T16:00:00+01:00"})
}

func TestEveryMirrorGetsDBAndJSON(t *testing.T) {
	e := newTestEnv(t)
	for _, name := range []string{"nas", "disk"} {
		os.MkdirAll(filepath.Join(e.dir, "mirrors", name), 0o755)
	}
	e.push([]map[string]any{weekendItem("x1", "Víkendová akce")}, nil)
	e.mirrors.CopyNow()

	for _, name := range []string{"nas", "disk"} {
		folder := filepath.Join(e.dir, "mirrors", name)
		if got := titlesIn(t, filepath.Join(folder, "checkthat.db")); len(got) != 1 || got[0] != "Víkendová akce" {
			t.Fatalf("%s: %v", name, got)
		}
		data, _ := os.ReadFile(filepath.Join(folder, "checkthat.json"))
		var exported struct{ Items []Item }
		json.Unmarshal(data, &exported)
		if len(exported.Items) != 1 || exported.Items[0].ID != "x1" {
			t.Fatalf("%s json: %s", name, data)
		}
	}
	// Written out once for both folders, and that copy cleared away
	if left, _ := filepath.Glob(filepath.Join(e.dir, ".mirror-copy.db*")); len(left) != 0 {
		t.Errorf("left behind: %v", left)
	}
	_, out := e.request("GET", "/api/v1/health", "", nil)
	var names []string
	for _, m := range list(out["mirrors"]) {
		if obj(m)["ok"] != true {
			t.Fatalf("mirror not ok: %v", m)
		}
		names = append(names, obj(m)["name"].(string))
	}
	if strings.Join(names, ",") != "disk,nas" {
		t.Fatalf("mirrors %v", names)
	}
}

func TestAChangeReachesMirrorsOnItsOwn(t *testing.T) {
	e := newTestEnv(t)
	os.MkdirAll(filepath.Join(e.dir, "mirrors", "nas"), 0o755)
	e.mirrors.Start()
	defer e.mirrors.Stop()
	e.push([]map[string]any{weekendItem("x1", "Automaticky")}, nil)
	target := filepath.Join(e.dir, "mirrors", "nas", "checkthat.db")
	deadline := time.Now().Add(10 * time.Second)
	for time.Now().Before(deadline) {
		if _, err := os.Stat(target); err == nil {
			if got := titlesIn(t, target); len(got) == 1 && got[0] == "Automaticky" {
				return
			}
		}
		time.Sleep(200 * time.Millisecond)
	}
	t.Fatal("the change did not reach the mirror")
}

func TestABrokenMirrorIsReportedAndOthersStillWork(t *testing.T) {
	e := newTestEnv(t)
	os.MkdirAll(filepath.Join(e.dir, "mirrors", "good"), 0o755)
	os.MkdirAll(filepath.Join(e.dir, "mirrors", "broken", "checkthat.db", "x"), 0o755) // a folder where the file should go
	e.push([]map[string]any{weekendItem("x1", "A")}, nil)
	states := map[string]MirrorState{}
	for _, s := range e.mirrors.CopyNow() {
		states[s.Name] = s
	}
	if !states["good"].OK {
		t.Fatalf("good: %+v", states["good"])
	}
	if states["broken"].OK || states["broken"].Error == nil {
		t.Fatalf("broken: %+v", states["broken"])
	}
}

func TestHealthTellsWhatFailedOnlyToADevice(t *testing.T) {
	e := newTestEnv(t)
	os.MkdirAll(filepath.Join(e.dir, "mirrors", "broken", "checkthat.db", "x"), 0o755)
	e.push([]map[string]any{weekendItem("x1", "A")}, nil)
	e.mirrors.CopyNow()
	// Asked from another machine (the test server itself is on this one)
	errorOf := func(token string) string {
		req := httptest.NewRequest("GET", "/api/v1/health", nil)
		req.RemoteAddr = "192.0.2.7:40000"
		if token != "" {
			req.Header.Set("Authorization", "Bearer "+token)
		}
		rec := httptest.NewRecorder()
		e.http.Config.Handler.ServeHTTP(rec, req)
		var out map[string]any
		json.Unmarshal(rec.Body.Bytes(), &out)
		return obj(list(out["mirrors"])[0])["error"].(string)
	}
	eq(t, errorOf(""), "failed")
	if detail := errorOf(e.token); detail == "failed" || detail == "" {
		t.Fatalf("a device should see what failed, got %q", detail)
	}
	// and `checkthat status` in the container (this machine) too
	_, out := e.request("GET", "/api/v1/health", "", nil)
	if detail := obj(list(out["mirrors"])[0])["error"].(string); detail == "failed" {
		t.Fatalf("this machine should see what failed")
	}
	// but not the internet through a reverse proxy on this machine
	req, _ := http.NewRequest("GET", e.http.URL+"/api/v1/health", nil)
	req.Header.Set("X-Forwarded-For", "203.0.113.9")
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	var proxied map[string]any
	json.NewDecoder(resp.Body).Decode(&proxied)
	eq(t, obj(list(proxied["mirrors"])[0])["error"].(string), "failed")
}

func TestAMirrorThatGoesAwayIsReportedAsFailing(t *testing.T) {
	e := newTestEnv(t)
	nas := filepath.Join(e.dir, "mirrors", "nas")
	os.MkdirAll(nas, 0o755)
	e.push([]map[string]any{weekendItem("x1", "A")}, nil)
	if states := e.mirrors.CopyNow(); len(states) != 1 || !states[0].OK {
		t.Fatalf("first copy: %+v", states)
	}
	os.RemoveAll(nas) // unmounted
	states := e.mirrors.CopyNow()
	if len(states) != 1 || states[0].OK || states[0].Error == nil || states[0].LastCopy == nil {
		t.Fatalf("after the folder went: %+v", states)
	}
}

func TestPreviousDayIsKeptInHistoryAndOldDaysPruned(t *testing.T) {
	e := newTestEnv(t)
	target := filepath.Join(e.dir, "mirrors", "nas")
	os.MkdirAll(filepath.Join(target, "historie"), 0o755)
	live := filepath.Join(target, "checkthat.db")
	if err := backupTo(e.db, live); err != nil {
		t.Fatal(err)
	}
	threeDaysAgo := time.Now().Add(-72 * time.Hour)
	os.Chtimes(live, threeDaysAgo, threeDaysAgo)
	os.WriteFile(filepath.Join(target, "historie", "2020-01-01.db"), nil, 0o644)

	e.mirrors.CopyNow()

	matches, _ := filepath.Glob(filepath.Join(target, "historie", "*.db"))
	sort.Strings(matches)
	want := threeDaysAgo.In(localZone()).Format(dateLayout) + ".db"
	if len(matches) != 1 || filepath.Base(matches[0]) != want {
		t.Fatalf("history %v, want %s", matches, want)
	}
}

func TestOnlyMountedFoldersCountInTheContainer(t *testing.T) {
	e := newTestEnv(t)
	os.MkdirAll(filepath.Join(e.dir, "mirrors", "plain"), 0o755)
	if got := newMirrors(e.db, filepath.Join(e.dir, "mirrors"), 14, true).Targets(); len(got) != 0 {
		t.Fatalf("plain folder counted as a mirror: %v", got)
	}
}

func TestRestoreBringsDataBackAndKeepsDevices(t *testing.T) {
	e := newTestEnv(t)
	e.push([]map[string]any{weekendItem("old", "Před zálohou")}, nil)
	backup := filepath.Join(e.dir, "zaloha.db")
	var out, errOut bytes.Buffer
	if run([]string{"backup", backup}, &out, &errOut) != 0 {
		t.Fatal(errOut.String())
	}
	e.push([]map[string]any{weekendItem("new", "Po záloze")}, nil)
	revBefore := int(e.pull(0)["rev"].(float64))
	idBefore, _ := e.pull(0)["data_id"].(string)
	if len(idBefore) != 16 {
		t.Fatalf("data_id %q", idBefore)
	}
	phone, err := createDevice(e.db, "telefon")
	if err != nil {
		t.Fatal(err)
	}

	if run([]string{"restore", backup}, &out, &errOut) != 0 {
		t.Fatal(errOut.String())
	}

	// A new data_id tells the clients to drop their copy (the item from after the backup too)
	if id := e.pull(0)["data_id"]; id == idBefore || id == "" {
		t.Errorf("data_id after restore %v, before %v", id, idBefore)
	}
	after := list(e.pull(revBefore)["items"])
	if len(after) != 1 || obj(after[0])["title"] != "Před zálohou" {
		t.Fatalf("after restore %v", after)
	}
	if code, _ := e.request("GET", "/api/v1/sync", phone, nil); code != 200 {
		t.Fatalf("token created after the backup stopped working: %d", code)
	}
	if _, err := os.Stat(filepath.Join(e.dir, "backups", "before-restore.db")); err != nil {
		t.Fatal("no safety copy before restore")
	}
}

func TestRestoreOfAMissingFileFailsCleanly(t *testing.T) {
	e := newTestEnv(t)
	var out, errOut bytes.Buffer
	if run([]string{"restore", filepath.Join(e.dir, "nic.db")}, &out, &errOut) != 1 {
		t.Fatal("restore of a missing file should fail")
	}
}

func TestStatusWorksWithoutARunningServer(t *testing.T) {
	newTestEnv(t)
	var out, errOut bytes.Buffer
	if run([]string{"status"}, &out, &errOut) != 0 {
		t.Fatal(errOut.String())
	}
	if !strings.Contains(out.String(), "Items") || !strings.Contains(out.String(), "server is not running") {
		t.Fatal(out.String())
	}
}

func TestMountinfoEscapes(t *testing.T) {
	if got := unescapeMount(`/mirrors/můj\040disk`); got != "/mirrors/můj disk" {
		t.Fatalf("got %q", got)
	}
}
