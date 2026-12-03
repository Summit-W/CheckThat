//go:build !unix

package main

// dropRoot: only the Linux container runs as root and switches to PUID/PGID. Elsewhere
// (a server built for Windows, as the Windows widget's tests use) there is nothing to drop.
func dropRoot(chownDir string, adopt ...string) error {
	return nil
}
