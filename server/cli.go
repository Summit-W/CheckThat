package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"path/filepath"
	"strings"
	"time"
)

const usage = `CheckThat – server administration

  checkthat status                  overview of data, devices and copies
  checkthat token create <name>     create a token for a new device
  checkthat token list              list devices
  checkthat token revoke <name>     revoke a device's token
  checkthat backup [file]           save a backup
  checkthat restore <file>          restore data from a backup or a live copy
  checkthat serve                   run the server (default in the container)
`

// run executes one command and returns the exit code.
func run(args []string, stdout, stderr io.Writer) int {
	if len(args) == 0 {
		args = []string{"help"}
	}
	var err error
	switch args[0] {
	case "serve":
		err = serve(stdout)
	case "health":
		err = checkHealth()
	case "version", "--version":
		fmt.Fprintln(stdout, version)
	case "help", "-h", "--help":
		fmt.Fprint(stdout, usage)
	default:
		err = runAdmin(args, stdout)
	}
	if errors.Is(err, errUsage) {
		fmt.Fprint(stderr, usage)
		return 2
	}
	if err != nil {
		fmt.Fprintln(stderr, err)
		return 1
	}
	return 0
}

func runAdmin(args []string, stdout io.Writer) error {
	switch args[0] {
	case "status", "token", "backup", "restore":
	default:
		return errUsage // before touching the database, so a typo never creates one
	}
	if err := dropRoot(""); err != nil {
		return err
	}
	db, err := openDB(dbPath())
	if err != nil {
		return err
	}
	defer db.Close()

	switch {
	case args[0] == "status":
		return status(db, stdout)
	case args[0] == "token" && len(args) == 3 && args[1] == "create":
		token, err := createDevice(db, args[2])
		if errors.Is(err, errDeviceExists) {
			return fmt.Errorf("device '%s' already exists", args[2])
		}
		if err != nil {
			return err
		}
		// The token stays the last line, so scripts can take it with `tail -n 1`.
		fmt.Fprintf(stdout, "Install the desktop widget with it on a computer:\n  curl -fsSL %s/desktop/install | sh -s %s\n\n",
			publicURL(), token)
		fmt.Fprintf(stdout, "Token for '%s' (shown only now):\n%s\n", args[2], token)
	case args[0] == "token" && len(args) == 2 && args[1] == "list":
		devices, err := listDevices(db)
		if err != nil {
			return err
		}
		if len(devices) == 0 {
			fmt.Fprintln(stdout, "No devices.")
		}
		for _, d := range devices {
			state := "active"
			if d.Revoked {
				state = "revoked"
			}
			fmt.Fprintf(stdout, "  %-16s %-9s last seen %s\n", d.Name, state, when(d.LastSeenAt))
		}
	case args[0] == "token" && len(args) == 3 && args[1] == "revoke":
		ok, err := revokeDevice(db, args[2])
		if err != nil {
			return err
		}
		if !ok {
			return fmt.Errorf("no active device named '%s'", args[2])
		}
		fmt.Fprintf(stdout, "Token of '%s' revoked.\n", args[2])
	case args[0] == "backup" && len(args) <= 2:
		target := filepath.Join(filepath.Dir(dbPath()), "backups",
			"checkthat-"+time.Now().In(localZone()).Format("2006-01-02_150405")+".db")
		if len(args) == 2 {
			target = args[1]
		}
		if err := backupTo(db, target); err != nil {
			return err
		}
		fmt.Fprintf(stdout, "Backup saved: %s\n", target)
	case args[0] == "restore" && len(args) == 2:
		safety := filepath.Join(filepath.Dir(dbPath()), "backups", "before-restore.db")
		if err := backupTo(db, safety); err != nil {
			return err
		}
		if err := restoreFrom(db, args[1]); err != nil {
			return fmt.Errorf("restore failed: %w", err)
		}
		fmt.Fprintf(stdout, "Data restored from %s.\nThe previous state is saved in %s. Devices will download the data again.\n",
			args[1], safety)
	default:
		return errUsage
	}
	return nil
}

func when(iso *string) string {
	if iso == nil {
		return "never"
	}
	t, err := time.Parse(time.RFC3339Nano, *iso)
	if err != nil {
		return *iso
	}
	return t.In(localZone()).Format("2006-01-02 15:04:05")
}

// addrPort is the port the server listens on, also when set via CHECKTHAT_ADDR.
func addrPort() string {
	if _, port, err := net.SplitHostPort(listenAddr()); err == nil && port != "" {
		return port
	}
	return listenPort()
}

func serverURL() string {
	return strings.TrimRight(env("CHECKTHAT_URL", "http://127.0.0.1:"+addrPort()), "/")
}

// serverHealth asks the running server for its health, including the live copies.
func serverHealth() (*health, error) {
	client := http.Client{Timeout: 3 * time.Second}
	resp, err := client.Get(serverURL() + "/api/v1/health")
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("server answered %s", resp.Status)
	}
	var h health
	return &h, json.NewDecoder(resp.Body).Decode(&h)
}

// checkHealth is the container's health check.
func checkHealth() error {
	_, err := serverHealth()
	return err
}

func status(db querier, stdout io.Writer) error {
	count := func(query string) int {
		var n int
		db.QueryRow(query).Scan(&n)
		return n
	}
	items := count("SELECT COUNT(*) FROM items WHERE deleted_at IS NULL")
	open := count("SELECT COUNT(*) FROM items WHERE deleted_at IS NULL AND done_at IS NULL")
	countdowns := count("SELECT COUNT(*) FROM countdowns WHERE deleted_at IS NULL")
	devices := count("SELECT COUNT(*) FROM devices WHERE revoked_at IS NULL")

	fmt.Fprintf(stdout, "CheckThat %s\n\n", version)
	fmt.Fprintf(stdout, "  Items       %d (%d open)\n", items, open)
	fmt.Fprintf(stdout, "  Countdowns  %d\n", countdowns)
	fmt.Fprintf(stdout, "  Devices     %d\n", devices)

	h, err := serverHealth()
	switch {
	case err != nil:
		fmt.Fprintln(stdout, "  Copies      server is not running, copy status unknown")
	case len(h.Mirrors) == 0:
		fmt.Fprintln(stdout, "  Copies      none – mount a folder at /mirrors/<name>")
	}
	if h != nil {
		for i, m := range h.Mirrors {
			label, mark, detail := "", "✓", "last "+when(m.LastCopy)
			if i == 0 {
				label = "Copies"
			}
			if !m.OK {
				mark, detail = "✗", "error"
				if m.Error != nil {
					detail = *m.Error
				}
			}
			fmt.Fprintf(stdout, "  %-11s %s %-12s %s\n", label, mark, m.Name, detail)
		}
	}
	return nil
}
