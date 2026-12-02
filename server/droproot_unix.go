//go:build unix

package main

import (
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"strconv"
	"syscall"
)

// dropRoot: inside the container every command starts as root. The server and
// all commands switch to PUID/PGID (1000 = the first user on most distros), so the
// data volume and every live copy on the host belong to that user. Before
// that, the server hands it the data folder and any copy folder Docker has
// just created (empty and owned by root), so no folder has to be prepared.
func dropRoot(chownDir string, adopt ...string) error {
	if os.Getuid() != 0 || os.Getenv("PUID") == "" {
		return nil
	}
	uid, err := strconv.Atoi(os.Getenv("PUID"))
	if err != nil {
		return fmt.Errorf("PUID must be a number: %w", err)
	}
	gid, err := strconv.Atoi(env("PGID", os.Getenv("PUID")))
	if err != nil {
		return fmt.Errorf("PGID must be a number: %w", err)
	}
	if chownDir != "" {
		os.MkdirAll(chownDir, 0o755)
		filepath.WalkDir(chownDir, func(path string, _ fs.DirEntry, err error) error {
			if err == nil {
				os.Lchown(path, uid, gid)
			}
			return nil
		})
	}
	for _, dir := range adopt {
		var st syscall.Stat_t
		entries, err := os.ReadDir(dir)
		if err == nil && len(entries) == 0 && syscall.Stat(dir, &st) == nil && st.Uid == 0 {
			os.Lchown(dir, uid, gid)
		}
	}
	if err := syscall.Setgroups(nil); err != nil {
		return err
	}
	if err := syscall.Setgid(gid); err != nil {
		return err
	}
	return syscall.Setuid(uid)
}
