"""Install, update, hand-over from 0.4 and uninstall, in a scratch home folder.

Plasma's tools (kpackagetool6, gdbus to plasmashell, systemctl) are stand-ins that
record what they were asked; a small HTTP server plays the CheckThat server with
archives packed by packaging/pack.sh.
"""

import http.server
import json
import os
import shutil
import socketserver
import subprocess
import tempfile
import threading
import unittest
from pathlib import Path

DESKTOP = Path(__file__).resolve().parents[1]
PLUGIN = "cz.checkthat.tasks"

STUBS = {
    "kpackagetool6": r'''#!/bin/sh
echo "kpackagetool6 $*" >> "$LOG"
dest="$XDG_DATA_HOME/plasma/plasmoids/cz.checkthat.tasks"
case "$3" in
  --install) [ -d "$dest" ] && exit 1; mkdir -p "$(dirname "$dest")"; cp -r "$4" "$dest" ;;
  --upgrade) rm -rf "$dest"; cp -r "$4" "$dest" ;;
  --remove) rm -rf "$dest" ;;
esac
''',
    "gdbus": r'''#!/bin/sh
for last; do :; done
case "$last" in "var ready = true;") exit 0 ;; esac
printf '%s\n----\n' "$last" >> "$SCRIPTS"
''',
    "systemctl": r'''#!/bin/sh
echo "systemctl $*" >> "$LOG"
case "$*" in
  *"is-active --quiet checkthat-widget.service"*) [ -f "$XDG_CONFIG_HOME/systemd/user/checkthat-widget.service" ] ;;
  *"restart checkthat-widget.service"*) (timeout 3 "$HOME/.local/share/checkthat/current/checkthat-widget" >> "$LOG" 2>&1 &) ;;
esac
exit 0
''',
    "plasmashell": "#!/bin/sh\n",
    # GNOME: the extension tool, the Shell's version and GSettings (one file per key)
    "gnome-shell": "#!/bin/sh\necho 'GNOME Shell 46.0'\n",
    "gnome-extensions": r'''#!/bin/sh
echo "gnome-extensions $*" >> "$LOG"
dest="$XDG_DATA_HOME/gnome-shell/extensions/checkthat@summit-w"
case "$1" in
  pack) for a; do case "$a" in --out-dir=*) out="${a#--out-dir=}" ;; esac; done
        [ -n "${out:-}" ] || { shift; while [ $# -gt 0 ]; do [ "$1" = --out-dir ] && out="$2"; shift; done; }
        cp -r . "$out/checkthat@summit-w.shell-extension.zip" ;;
  install) rm -rf "$dest"; mkdir -p "$(dirname "$dest")"; cp -r "$3" "$dest" ;;
  enable) [ -f "$XDG_DATA_HOME/shell-knows-it" ] || { echo "Extension does not exist" >&2; exit 2; } ;;
  info) [ -f "$XDG_DATA_HOME/shell-knows-it" ] && echo "  State: ACTIVE" ;;
  uninstall) rm -rf "$dest" ;;
esac
exit 0
''',
    "gsettings": r'''#!/bin/sh
echo "gsettings $*" >> "$LOG"
[ "$1" = --schemadir ] && shift 2
mkdir -p "$GSETTINGS"
case "$1" in
  get) cat "$GSETTINGS/$2.$3" 2>/dev/null || case "$3" in *-extensions) echo "@as []" ;; *) echo "false" ;; esac ;;
  set) printf '%s\n' "$4" > "$GSETTINGS/$2.$3" ;;
  reset-recursively) rm -f "$GSETTINGS/$2".* ;;
esac
''',
    "pkill": "#!/bin/sh\n",
    "kquitapp6": "#!/bin/sh\n",
    "kstart": "#!/bin/sh\n",
}


class FakeServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


def serve(dist):
    class Handler(http.server.BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            base = f"http://127.0.0.1:{self.server.server_address[1]}"
            if self.path == "/desktop/install":
                body = (dist["dir"] / "install.sh").read_bytes().replace(b"{{SERVER}}", base.encode())
            elif self.path == "/desktop/version":
                body = dist["version"].encode()
            elif self.path == "/desktop/checkthat-desktop.tar.gz":
                body = (dist["dir"] / "checkthat-desktop.tar.gz").read_bytes()
            elif self.path.startswith("/api/v1/sync"):
                body = b'{"rev":0,"items":[],"countdowns":[]}'
            else:
                self.send_error(404)
                return
            self.send_response(200)
            self.end_headers()
            self.wfile.write(body)

    server = FakeServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


class Packaging(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.home = self.tmp / "home"
        bin_dir = self.tmp / "bin"
        bin_dir.mkdir(parents=True)
        for name, script in STUBS.items():
            (bin_dir / name).write_text(script)
            (bin_dir / name).chmod(0o755)
        self.env = {
            "HOME": str(self.home),
            "XDG_CONFIG_HOME": str(self.home / ".config"),
            "XDG_DATA_HOME": str(self.home / ".local/share"),
            "PATH": f"{bin_dir}:/usr/bin:/bin",
            "LOG": str(self.tmp / "log"),
            "SCRIPTS": str(self.tmp / "scripts"),
            "GSETTINGS": str(self.tmp / "gsettings"),
        }
        self.dist = {"dir": self.tmp / "dist", "version": ""}
        self.pack("0.5.0")
        self.server = serve(self.dist)
        self.url = f"http://127.0.0.1:{self.server.server_address[1]}"
        self.app = self.home / ".local/share/checkthat"

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        shutil.rmtree(self.tmp)

    def pack(self, version):
        shutil.rmtree(self.dist["dir"], ignore_errors=True)
        subprocess.run(["sh", str(DESKTOP / "packaging/pack.sh"), version, str(self.dist["dir"])], check=True)
        self.dist["version"] = version

    def sh(self, command):
        return subprocess.run(["sh", "-c", command], env=self.env, capture_output=True, text=True, timeout=60)

    def installed_version(self):
        metadata = self.home / ".local/share/plasma/plasmoids" / PLUGIN / "metadata.json"
        return metadata.read_text().split('"Version": "')[1].split('"')[0] if metadata.exists() else None

    def gsetting(self, schema, key):
        path = self.tmp / "gsettings" / f"{schema}.{key}"
        return path.read_text().strip() if path.exists() else None

    def extension_version(self):
        metadata = self.home / ".local/share/gnome-shell/extensions/checkthat@summit-w/metadata.json"
        return json.loads(metadata.read_text())["version-name"] if metadata.exists() else None

    def log(self):
        path = Path(self.env["LOG"])
        return path.read_text() if path.exists() else ""

    def scripts(self):
        path = Path(self.env["SCRIPTS"])
        return path.read_text().split("----\n")[:-1] if path.exists() else []

    def install(self, *args):
        result = self.sh(f"curl -fsSL {self.url}/desktop/install | sh -s {' '.join(args)}")
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        return result

    def test_install_puts_the_widget_on_the_desktop_with_its_settings(self):
        self.install("secret-token", "en")
        self.assertEqual(self.installed_version(), "0.5.0")
        script = self.scripts()[-1]
        self.assertIn(f'serverUrl: "{self.url}"', script)
        self.assertIn('token: "secret-token"', script)
        self.assertIn('language: "en"', script)
        self.assertIn("addWidget(plugin", script)
        env_file = (self.home / ".config/checkthat/desktop.env").read_text()
        self.assertIn("CHECKTHAT_TOKEN=secret-token", env_file)
        self.assertEqual(oct((self.home / ".config/checkthat/desktop.env").stat().st_mode & 0o777), "0o600")
        units = sorted(p.name for p in (self.home / ".config/systemd/user").iterdir())
        self.assertEqual(units, ["checkthat-update.service", "checkthat-update.timer"])

    def test_running_the_installer_again_keeps_the_token(self):
        self.install("secret-token")
        self.install("en")
        self.assertIn('token: "secret-token"', self.scripts()[-1])
        self.assertIn('language: "en"', self.scripts()[-1])

    def test_update_upgrades_the_widget_and_restarts_plasma(self):
        self.install("secret-token")
        self.pack("0.5.1")
        Path(self.env["LOG"]).write_text("")
        result = self.sh(f"{self.app}/current/checkthat-update")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.installed_version(), "0.5.1")
        self.assertIn("--upgrade", self.log())
        self.assertIn("restart plasma-plasmashell.service", self.log())
        self.assertEqual(os.readlink(self.app / "current"), "versions/0.5.1")
        # Nothing new: nothing happens
        Path(self.env["LOG"]).write_text("")
        self.assertEqual(self.sh(f"{self.app}/current/checkthat-update").returncode, 0)
        self.assertEqual(self.log(), "")

    def test_a_computer_on_0_4_moves_to_the_plasma_widget_by_itself(self):
        # What 0.4.1 left behind: its updater, settings, and the widget service
        old = self.app / "versions/0.4.1"
        old.mkdir(parents=True)
        shutil.copy(DESKTOP / "tests/fixtures/checkthat-update-0.4", old / "checkthat-update")
        (old / "checkthat-update").chmod(0o755)
        (old / "VERSION").write_text("0.4.1\n")
        (self.app / "current").symlink_to("versions/0.4.1")
        config = self.home / ".config/checkthat"
        config.mkdir(parents=True)
        (config / "desktop.env").write_text(f"CHECKTHAT_URL={self.url}\nCHECKTHAT_TOKEN=old-token\nCHECKTHAT_LANG=cs\n")
        units = self.home / ".config/systemd/user"
        units.mkdir(parents=True)
        (units / "checkthat-widget.service").write_text("")
        (units / "checkthat-update.timer").write_text("")

        # The old updater installs 0.5.0 and restarts the widget service, which now sets up the plasmoid
        result = self.sh(f"{self.app}/current/checkthat-update")
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual(os.readlink(self.app / "current"), "versions/0.5.0")
        self.assertEqual(self.installed_version(), "0.5.0")
        self.assertIn('token: "old-token"', self.scripts()[-1])

        # The new updater, an hour later, removes the old service
        self.sh(f"{self.app}/current/checkthat-update")
        self.assertFalse((units / "checkthat-widget.service").exists())
        self.assertIn("disable --now checkthat-widget.service", self.log())

    def test_uninstall_removes_everything(self):
        self.install("secret-token")
        self.sh(f"{self.app}/current/checkthat-uninstall")
        self.assertIsNone(self.installed_version())
        self.assertFalse(self.app.exists())
        self.assertFalse((self.home / ".config/checkthat").exists())
        self.assertIn("w.remove()", self.scripts()[-1])

    # ── GNOME Shell ──────────────────────────────────────────

    def test_on_gnome_installs_the_extension_with_its_settings(self):
        self.env["XDG_CURRENT_DESKTOP"] = "ubuntu:GNOME"
        result = self.install("secret-token", "cs")
        self.assertIn("rozšíření pro GNOME", result.stdout)
        self.assertIn("po odhlášení", result.stdout)
        self.assertEqual(self.extension_version(), "0.5.0")
        self.assertIsNone(self.installed_version())  # nothing for Plasma
        self.assertNotIn("kpackagetool6", self.log())
        self.assertIn("gnome-extensions install --force", self.log())
        schema = "org.gnome.shell.extensions.checkthat"
        self.assertEqual(self.gsetting(schema, "server-url"), self.url)
        self.assertEqual(self.gsetting(schema, "token"), "secret-token")
        self.assertEqual(self.gsetting(schema, "language"), "cs")
        # The Shell doesn't know a new extension yet: switched on in its list, loaded at the next login
        self.assertEqual(self.gsetting("org.gnome.shell", "enabled-extensions"), "['checkthat@summit-w']")
        self.assertIn("CHECKTHAT_DESKTOP=gnome", (self.home / ".config/checkthat/desktop.env").read_text())
        units = sorted(p.name for p in (self.home / ".config/systemd/user").iterdir())
        self.assertEqual(units, ["checkthat-update.service", "checkthat-update.timer"])

    def test_on_gnome_other_extensions_stay_switched_on(self):
        self.env["XDG_CURRENT_DESKTOP"] = "GNOME"
        (self.tmp / "gsettings").mkdir()
        (self.tmp / "gsettings/org.gnome.shell.enabled-extensions").write_text("['other@someone']\n")
        (self.tmp / "gsettings/org.gnome.shell.disabled-extensions").write_text("['checkthat@summit-w', 'x@y']\n")
        self.install("secret-token")
        self.assertEqual(self.gsetting("org.gnome.shell", "enabled-extensions"), "['other@someone', 'checkthat@summit-w']")
        self.assertEqual(self.gsetting("org.gnome.shell", "disabled-extensions"), "['x@y']")
        # Run again (the Shell runs it now): the settings change at once, nothing to log in for
        (self.home / ".local/share/shell-knows-it").write_text("")
        result = self.install("en")
        self.assertIn("settings apply now", result.stdout)
        self.assertEqual(self.gsetting("org.gnome.shell.extensions.checkthat", "token"), "secret-token")
        self.assertEqual(self.gsetting("org.gnome.shell.extensions.checkthat", "language"), "en")
        self.assertEqual(self.gsetting("org.gnome.shell", "enabled-extensions"), "['other@someone', 'checkthat@summit-w']")

    def test_on_gnome_update_installs_the_new_version_without_touching_plasma(self):
        self.env["XDG_CURRENT_DESKTOP"] = "GNOME"
        self.install("secret-token")
        self.pack("0.5.1")
        Path(self.env["LOG"]).write_text("")
        result = self.sh(f"{self.app}/current/checkthat-update")
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual(self.extension_version(), "0.5.1")
        self.assertNotIn("plasma", self.log())
        self.assertNotIn("kpackagetool6", self.log())
        # Nothing new: nothing installed
        Path(self.env["LOG"]).write_text("")
        self.sh(f"{self.app}/current/checkthat-update")
        self.assertNotIn("gnome-extensions install", self.log())

    def test_on_gnome_uninstall_removes_the_extension_and_its_settings(self):
        self.env["XDG_CURRENT_DESKTOP"] = "GNOME"
        (self.tmp / "gsettings").mkdir()
        (self.tmp / "gsettings/org.gnome.shell.enabled-extensions").write_text("['other@someone']\n")
        self.install("secret-token")
        self.sh(f"{self.app}/current/checkthat-uninstall")
        self.assertIsNone(self.extension_version())
        self.assertIsNone(self.gsetting("org.gnome.shell.extensions.checkthat", "token"))
        self.assertEqual(self.gsetting("org.gnome.shell", "enabled-extensions"), "['other@someone']")
        self.assertFalse(self.app.exists())

    def test_cinnamon_is_not_supported_yet(self):
        self.env["XDG_CURRENT_DESKTOP"] = "X-Cinnamon"
        result = self.sh(f"curl -fsSL {self.url}/desktop/install | sh -s secret-token en")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Cinnamon", result.stderr)


if __name__ == "__main__":
    unittest.main()
