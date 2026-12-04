package main

// The server also hands out the desktop widget (the Plasma widget, the GNOME
// Shell extension and the Cinnamon desklet, in one archive), so a computer that can reach
// the server installs and updates it from here, with no GitHub access:
//
//	curl -fsSL http://<server>:<port>/desktop/install | sh -s <token>
//
// The image build puts the widget archive and its installer into desktopdist/.

import (
	"embed"
	"io/fs"
	"net/http"
	"regexp"
	"strings"
)

//go:embed desktopdist
var desktopFiles embed.FS

const (
	desktopInstaller = "install.sh"
	desktopArchive   = "checkthat-desktop.tar.gz"
)

func desktopDist() fs.FS {
	dist, _ := fs.Sub(desktopFiles, "desktopdist")
	return dist
}

func (s *server) desktopRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /desktop/install", s.desktopInstall)
	mux.HandleFunc("GET /desktop/version", s.desktopVersion)
	mux.HandleFunc("GET /desktop/"+desktopArchive, s.desktopDownload)
}

func (s *server) desktopInstall(w http.ResponseWriter, r *http.Request) {
	script, err := fs.ReadFile(s.desktop, desktopInstaller)
	if err != nil {
		http.Error(w, "This server build does not include the desktop widget.\n", http.StatusNotFound)
		return
	}
	// The address the computer used to reach the server is the one the widget will use.
	w.Header().Set("Content-Type", "text/x-shellscript; charset=utf-8")
	w.Write([]byte(strings.ReplaceAll(string(script), "{{SERVER}}", requestBase(r))))
}

// requestBase is the address the client used, also behind a reverse proxy
// that terminates HTTPS (X-Forwarded-Proto, X-Forwarded-Host and
// X-Forwarded-Prefix). It goes into a shell script, so anything that is not
// a plain host, port or path falls back to the Host header.
func requestBase(r *http.Request) string {
	first := func(name string) string {
		return strings.TrimSpace(strings.Split(r.Header.Get(name), ",")[0])
	}
	scheme := "http"
	if r.TLS != nil {
		scheme = "https"
	}
	if p := strings.ToLower(first("X-Forwarded-Proto")); p == "http" || p == "https" {
		scheme = p
	}
	host := r.Host
	if h := first("X-Forwarded-Host"); safeHost.MatchString(h) {
		host = h
	}
	prefix := strings.TrimRight(first("X-Forwarded-Prefix"), "/")
	if !safePath.MatchString(prefix) {
		prefix = ""
	}
	if !safeHost.MatchString(host) {
		host = "localhost"
	}
	return scheme + "://" + host + prefix
}

var (
	safeHost = regexp.MustCompile(`^[A-Za-z0-9.\-_\[\]:]+$`)
	safePath = regexp.MustCompile(`^(/[A-Za-z0-9.\-_~]+)*$`)
)

func (s *server) desktopVersion(w http.ResponseWriter, r *http.Request) {
	if _, err := fs.Stat(s.desktop, desktopArchive); err != nil {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.Write([]byte(version + "\n"))
}

func (s *server) desktopDownload(w http.ResponseWriter, r *http.Request) {
	data, err := fs.ReadFile(s.desktop, desktopArchive)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", "application/gzip")
	w.Header().Set("Content-Disposition", `attachment; filename="`+desktopArchive+`"`)
	w.Write(data)
}
