package main

import (
	"crypto/sha256"
	"encoding/hex"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync/atomic"
	"testing"
	"testing/fstest"
)

const testZip = "zip archive"

func sumOf(data string) string {
	sum := sha256.Sum256([]byte(data))
	return hex.EncodeToString(sum[:])
}

// releases stands in for GitHub: it serves the zip of this version and counts the downloads.
func releases(t *testing.T, zip string) (*httptest.Server, *atomic.Int32) {
	t.Helper()
	var downloads atomic.Int32
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/download/v"+version+"/"+windowsArchive {
			http.NotFound(w, r)
			return
		}
		downloads.Add(1)
		io.WriteString(w, zip)
	}))
	t.Cleanup(srv.Close)
	return srv, &downloads
}

func windowsServer(t *testing.T, ww *windowsWidget) *httptest.Server {
	t.Helper()
	e := newTestEnv(t)
	srv := httptest.NewServer((&server{db: e.db, mirrors: e.mirrors, desktop: e.api.desktop, windows: ww}).routes())
	t.Cleanup(srv.Close)
	return srv
}

func testWidget(t *testing.T, installer, sum, source string) *windowsWidget {
	files := fstest.MapFS{}
	if installer != "" {
		files[windowsInstaller] = &fstest.MapFile{Data: []byte(installer)}
	}
	return &windowsWidget{files: files, sha256: sum, source: source,
		dir: filepath.Join(t.TempDir(), "windows", version), client: http.DefaultClient}
}

func TestWindowsWidgetIsHandedOut(t *testing.T) {
	script, err := os.ReadFile("../windows/packaging/install.ps1")
	if err != nil {
		t.Fatal(err)
	}
	gh, downloads := releases(t, testZip)
	ww := testWidget(t, string(script), sumOf(testZip), gh.URL+"/download/v"+version+"/"+windowsArchive)
	// A zip of an older version is cleared away once this one is here
	old := filepath.Join(filepath.Dir(ww.dir), "0.0.1")
	os.MkdirAll(old, 0o755)
	srv := windowsServer(t, ww)

	resp, err := http.Get(srv.URL + "/windows/install")
	if err != nil {
		t.Fatal(err)
	}
	body, _ := io.ReadAll(resp.Body)
	resp.Body.Close()
	if resp.StatusCode != 200 || resp.Header.Get("Content-Type") != "text/plain; charset=utf-8" {
		t.Fatalf("install: %d %s", resp.StatusCode, resp.Header.Get("Content-Type"))
	}
	if !strings.Contains(string(body), "$Server = '"+srv.URL+"'") || strings.Contains(string(body), "{{SERVER}}") {
		t.Fatalf("the installer doesn't know the server:\n%s", body)
	}
	if code, body := get(t, srv.URL+"/windows/version"); code != 200 || strings.TrimSpace(body) != version {
		t.Fatalf("version %d %q", code, body)
	}
	if code, body := get(t, srv.URL+"/windows/"+windowsArchive); code != 200 || body != testZip {
		t.Fatalf("archive %d %q", code, body)
	}
	if code, _ := get(t, srv.URL+"/windows/"+windowsArchive); code != 200 {
		t.Fatalf("second download %d", code)
	}
	// Downloaded from the release once (the installer may have started it), kept after that
	if n := downloads.Load(); n != 1 {
		t.Errorf("downloaded from the release %d times", n)
	}
	if _, err := os.Stat(old); !os.IsNotExist(err) {
		t.Error("the older version is still kept")
	}

	// A download that broke off continues where it stopped
	req, _ := http.NewRequest("GET", srv.URL+"/windows/"+windowsArchive, nil)
	req.Header.Set("Range", "bytes=4-")
	resp, err = http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	part, _ := io.ReadAll(resp.Body)
	resp.Body.Close()
	if resp.StatusCode != http.StatusPartialContent || string(part) != "archive" {
		t.Fatalf("range: %d %q", resp.StatusCode, part)
	}
}

func TestWindowsZipWithAWrongChecksumIsRefused(t *testing.T) {
	gh, _ := releases(t, "something else")
	ww := testWidget(t, "Write-Host '{{SERVER}}'", sumOf(testZip), gh.URL+"/download/v"+version+"/"+windowsArchive)
	srv := windowsServer(t, ww)
	if code, body := get(t, srv.URL+"/windows/"+windowsArchive); code != http.StatusBadGateway || !strings.Contains(body, ww.dir) {
		t.Fatalf("archive %d %q", code, body)
	}
	if entries, _ := os.ReadDir(ww.dir); len(entries) != 0 {
		t.Errorf("left behind: %v", entries)
	}
}

func TestWindowsZipPutThereByHandIsUsed(t *testing.T) {
	// No way to the release (a server without internet access): the zip copied in by hand
	ww := testWidget(t, "Write-Host '{{SERVER}}'", sumOf(testZip), "http://127.0.0.1:1/unreachable")
	os.MkdirAll(ww.dir, 0o755)
	os.WriteFile(filepath.Join(ww.dir, windowsArchive), []byte(testZip), 0o644)
	srv := windowsServer(t, ww)
	if code, body := get(t, srv.URL+"/windows/"+windowsArchive); code != 200 || body != testZip {
		t.Fatalf("archive %d %q", code, body)
	}
}

func TestWindowsEndpointsWithoutTheWidgetAnswerNotFound(t *testing.T) {
	// Builds outside a release know no checksum; the installer alone is not enough
	for _, ww := range []*windowsWidget{testWidget(t, "", "", ""), testWidget(t, "Write-Host '{{SERVER}}'", "", ""),
		testWidget(t, "", sumOf(testZip), ""), windowsDist()} {
		srv := windowsServer(t, ww)
		for _, path := range []string{"/windows/install", "/windows/version", "/windows/" + windowsArchive} {
			if code, _ := get(t, srv.URL+path); code != 404 {
				t.Errorf("%s: %d", path, code)
			}
		}
	}
	e := newTestEnv(t)
	for _, path := range []string{"/windows/install", "/windows/version", "/windows/" + windowsArchive} {
		if code, _ := get(t, e.http.URL+path); code != 404 {
			t.Errorf("no widget %s: %d", path, code)
		}
	}
}
