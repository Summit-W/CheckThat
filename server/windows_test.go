package main

import (
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func windowsServer(t *testing.T, files map[string]string) *httptest.Server {
	t.Helper()
	e := newTestEnv(t)
	dir := t.TempDir()
	for name, data := range files {
		if err := os.WriteFile(filepath.Join(dir, name), []byte(data), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	srv := httptest.NewServer((&server{db: e.db, mirrors: e.mirrors, desktop: e.api.desktop, windows: os.DirFS(dir)}).routes())
	t.Cleanup(srv.Close)
	return srv
}

func TestWindowsWidgetIsHandedOut(t *testing.T) {
	script, err := os.ReadFile("../windows/packaging/install.ps1")
	if err != nil {
		t.Fatal(err)
	}
	srv := windowsServer(t, map[string]string{windowsInstaller: string(script), windowsArchive: "zip archive"})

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
	if code, body := get(t, srv.URL+"/windows/"+windowsArchive); code != 200 || body != "zip archive" {
		t.Fatalf("archive %d %q", code, body)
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

func TestWindowsEndpointsWithoutTheWidgetAnswerNotFound(t *testing.T) {
	// The installer alone (as in images built outside a release) is not enough
	for _, files := range []map[string]string{{}, {windowsInstaller: "Write-Host '{{SERVER}}'"}} {
		srv := windowsServer(t, files)
		for _, path := range []string{"/windows/install", "/windows/version", "/windows/" + windowsArchive} {
			if code, _ := get(t, srv.URL+path); code != 404 {
				t.Errorf("%v %s: %d", files, path, code)
			}
		}
	}
	e := newTestEnv(t)
	for _, path := range []string{"/windows/install", "/windows/version", "/windows/" + windowsArchive} {
		if code, _ := get(t, e.http.URL+path); code != 404 {
			t.Errorf("no folder %s: %d", path, code)
		}
	}
}
