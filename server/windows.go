package main

// The server also hands out the widget for Windows, so a Windows computer that can
// reach the server installs and updates it from here, with no GitHub access of its own:
//
//	irm http://<server>:<port>/windows/install | iex
//
// The installer (install.ps1) is small and built into the binary like the desktop widget.
// The program itself (checkthat-windows.zip, ~65 MB: it brings its own .NET and Windows
// App SDK) is not in the image, so servers without Windows computers stay small. The
// first time a computer asks for it, the server downloads the zip of its own version from
// the GitHub release, checks it against the SHA-256 the release build put into the binary,
// and keeps it in the data folder (<data>/windows/<version>/). Without internet access the
// same file can be put there by hand; it is checked the same way.

import (
	"context"
	"crypto/sha256"
	"embed"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

const (
	windowsInstaller = "install.ps1"
	windowsArchive   = "checkthat-windows.zip"
)

// windowsSHA256 is set by the release build (-ldflags -X main.windowsSHA256=…): the
// checksum of the release's checkthat-windows.zip. Empty: this build has no Windows widget.
var windowsSHA256 = ""

// releasesURL is where the releases of this build are (the release build sets its repository's);
// CHECKTHAT_RELEASES_URL overrides it, e.g. for a mirror.
var releasesURL = "https://github.com/Summit-W/CheckThat/releases"

// The release build copies windows/packaging/install.ps1 in here (server/Dockerfile)
//
//go:embed windowsdist
var windowsFiles embed.FS

type windowsWidget struct {
	files   fs.FS  // install.ps1
	sha256  string // of the zip; empty: none in this build
	source  string // where the zip of this version is downloaded from
	dir     string // where it is kept: <data>/windows/<version>
	client  *http.Client
	mu      sync.Mutex // one download at a time
	checked bool       // the kept zip matched sha256 once already
}

func windowsDist() *windowsWidget {
	files, _ := fs.Sub(windowsFiles, "windowsdist")
	releases := strings.TrimRight(env("CHECKTHAT_RELEASES_URL", releasesURL), "/")
	return &windowsWidget{
		files:  files,
		sha256: windowsSHA256,
		source: releases + "/download/v" + version + "/" + windowsArchive,
		dir:    filepath.Join(filepath.Dir(dbPath()), "windows", version),
		client: &http.Client{Timeout: 10 * time.Minute},
	}
}

// available: this build carries the Windows widget (release images do)
func (ww *windowsWidget) available() bool {
	if ww == nil || ww.sha256 == "" {
		return false
	}
	_, err := fs.Stat(ww.files, windowsInstaller)
	return err == nil
}

// archive returns the path of the checked zip, downloading it first when needed.
func (ww *windowsWidget) archive(ctx context.Context) (string, error) {
	ww.mu.Lock()
	defer ww.mu.Unlock()
	path := filepath.Join(ww.dir, windowsArchive)
	if ww.checked {
		if _, err := os.Stat(path); err == nil {
			return path, nil
		}
		ww.checked = false
	}
	if sum, err := fileSHA256(path); err == nil && sum == ww.sha256 {
		ww.checked = true
		return path, nil
	}
	if err := ww.download(ctx, path); err != nil {
		return "", err
	}
	ww.checked = true
	ww.dropOlder()
	return path, nil
}

func (ww *windowsWidget) download(ctx context.Context, path string) error {
	if err := os.MkdirAll(ww.dir, 0o755); err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, "GET", ww.source, nil)
	if err != nil {
		return err
	}
	resp, err := ww.client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("%s: HTTP %d", ww.source, resp.StatusCode)
	}
	tmp, err := os.CreateTemp(ww.dir, windowsArchive+".*")
	if err != nil {
		return err
	}
	defer os.Remove(tmp.Name()) // gone after the rename, or left over from a failure
	hash := sha256.New()
	_, err = io.Copy(io.MultiWriter(tmp, hash), resp.Body)
	if closeErr := tmp.Close(); err == nil {
		err = closeErr
	}
	if err != nil {
		return err
	}
	if sum := hex.EncodeToString(hash.Sum(nil)); sum != ww.sha256 {
		return fmt.Errorf("%s: checksum %s, expected %s", ww.source, sum, ww.sha256)
	}
	return os.Rename(tmp.Name(), path)
}

// dropOlder removes the zips of earlier versions: only this server's version is handed out.
func (ww *windowsWidget) dropOlder() {
	parent := filepath.Dir(ww.dir)
	entries, _ := os.ReadDir(parent)
	for _, e := range entries {
		if e.IsDir() && e.Name() != filepath.Base(ww.dir) {
			os.RemoveAll(filepath.Join(parent, e.Name()))
		}
	}
}

func fileSHA256(path string) (string, error) {
	f, err := os.Open(path)
	if err != nil {
		return "", err
	}
	defer f.Close()
	hash := sha256.New()
	if _, err := io.Copy(hash, f); err != nil {
		return "", err
	}
	return hex.EncodeToString(hash.Sum(nil)), nil
}

func (s *server) windowsRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /windows/install", s.windowsInstall)
	mux.HandleFunc("GET /windows/version", s.windowsVersion)
	mux.HandleFunc("GET /windows/"+windowsArchive, s.windowsDownload)
}

const noWindows = "This server build does not include the Windows widget.\n"

func (s *server) windowsInstall(w http.ResponseWriter, r *http.Request) {
	if !s.windows.available() {
		http.Error(w, noWindows, http.StatusNotFound)
		return
	}
	script, err := fs.ReadFile(s.windows.files, windowsInstaller)
	if err != nil {
		http.Error(w, noWindows, http.StatusNotFound)
		return
	}
	// Ready by the time the script asks for it
	go s.windows.archive(context.Background())
	// The address the computer used to reach the server is the one the widget will use.
	// PowerShell reads the charset to decode the Czech messages.
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.Write([]byte(strings.ReplaceAll(string(script), "{{SERVER}}", requestBase(r))))
}

func (s *server) windowsVersion(w http.ResponseWriter, r *http.Request) {
	if !s.windows.available() {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.Write([]byte(version + "\n"))
}

// Streamed from the disk, never held in memory whole (the server keeps to ~20 MB)
func (s *server) windowsDownload(w http.ResponseWriter, r *http.Request) {
	if !s.windows.available() {
		http.NotFound(w, r)
		return
	}
	// The download goes on even when this computer gives up waiting: the next one gets it
	path, err := s.windows.archive(context.Background())
	if err != nil {
		log.Printf("windows widget: %v", err)
		msg := fmt.Sprintf("The server could not get the Windows widget %s: %v\n"+
			"Put %s of release v%s into %s on the server.\n", version, err, windowsArchive, version, s.windows.dir)
		if errors.Is(err, context.DeadlineExceeded) {
			http.Error(w, msg, http.StatusGatewayTimeout)
			return
		}
		http.Error(w, msg, http.StatusBadGateway)
		return
	}
	file, err := os.Open(path)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	defer file.Close()
	info, err := file.Stat()
	if err != nil {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", "application/zip")
	w.Header().Set("Content-Disposition", `attachment; filename="`+windowsArchive+`"`)
	http.ServeContent(w, r, windowsArchive, info.ModTime(), file)
}
