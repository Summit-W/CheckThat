package main

// The server also hands out the widget for Windows, so a Windows computer that can
// reach the server installs and updates it from here, with no GitHub access:
//
//	irm http://<server>:<port>/windows/install | iex
//
// Unlike the Plasma widget it is a large download (the program brings its own .NET and
// Windows App SDK), so it isn't built into the binary: the release image puts
// install.ps1 and checkthat-windows.zip into CHECKTHAT_WINDOWS_DIR
// (/usr/share/checkthat/windows) and the server streams them from there.

import (
	"io"
	"io/fs"
	"net/http"
	"os"
	"strings"
	"time"
)

const (
	windowsInstaller = "install.ps1"
	windowsArchive   = "checkthat-windows.zip"
)

func windowsDist() fs.FS {
	dir := os.Getenv("CHECKTHAT_WINDOWS_DIR")
	if dir == "" {
		dir = "/usr/share/checkthat/windows"
	}
	return os.DirFS(dir)
}

func (s *server) windowsRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /windows/install", s.windowsInstall)
	mux.HandleFunc("GET /windows/version", s.windowsVersion)
	mux.HandleFunc("GET /windows/"+windowsArchive, s.windowsDownload)
}

// hasWindows: this build carries the Windows widget (images from a release do)
func (s *server) hasWindows() bool {
	if s.windows == nil {
		return false
	}
	_, err := fs.Stat(s.windows, windowsArchive)
	return err == nil
}

func (s *server) windowsInstall(w http.ResponseWriter, r *http.Request) {
	if !s.hasWindows() {
		http.Error(w, "This server build does not include the Windows widget.\n", http.StatusNotFound)
		return
	}
	script, err := fs.ReadFile(s.windows, windowsInstaller)
	if err != nil {
		http.Error(w, "This server build does not include the Windows widget.\n", http.StatusNotFound)
		return
	}
	// The address the computer used to reach the server is the one the widget will use.
	// PowerShell reads the charset to decode the Czech messages.
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.Write([]byte(strings.ReplaceAll(string(script), "{{SERVER}}", requestBase(r))))
}

func (s *server) windowsVersion(w http.ResponseWriter, r *http.Request) {
	if !s.hasWindows() {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.Write([]byte(version + "\n"))
}

// Streamed from the disk, never held in memory whole (the server keeps to ~20 MB)
func (s *server) windowsDownload(w http.ResponseWriter, r *http.Request) {
	if s.windows == nil {
		http.NotFound(w, r)
		return
	}
	file, err := s.windows.Open(windowsArchive)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	defer file.Close()
	info, err := file.Stat()
	seeker, ok := file.(io.ReadSeeker)
	if err != nil || !ok {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", "application/zip")
	w.Header().Set("Content-Disposition", `attachment; filename="`+windowsArchive+`"`)
	modified := time.Time{}
	if info != nil {
		modified = info.ModTime()
	}
	http.ServeContent(w, r, windowsArchive, modified, seeker)
}
