"""Install, update and uninstall, in a scratch home folder.

Plasma's tools (kpackagetool6, gdbus to plasmashell, systemctl) are stand-ins that
record what they were asked; a small HTTP server plays the CheckThat server with
archives packed by packaging/pack.sh.
"""

import http.server
import json
import os
import pty
import shutil
import socketserver
import subprocess
import tempfile
import threading
import unittest
from pathlib import Path

DESKTOP = Path(__file__).resolve().parents[1]
# What the card in the corner (up to 0.18) needed; without it nothing is moved
LAYER_SHELL = [*Path("/usr").glob("lib*/qt6/qml/org/kde/layershell/qmldir"), *Path("/usr/lib").glob("*/qt6/qml/org/kde/layershell/qmldir")]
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
case "$*" in *org.Cinnamon*) echo "gdbus $*" >> "$LOG"; exit 0 ;; esac
for last; do :; done
case "$last" in "var ready = true;") [ ! -f "$SCRIPTS.off" ]; exit ;; esac
printf '%s\n----\n' "$last" >> "$SCRIPTS"
case "$last" in *encodeURIComponent*) echo "('<<%5B%7B%22desktop%22%3A1%7D%5D>>',)" ;; esac
''',
    "systemctl": r'''#!/bin/sh
echo "systemctl $*" >> "$LOG"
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
  get) cat "$GSETTINGS/$2.$3" 2>/dev/null || case "$3" in *-extensions|*-desklets) echo "@as []" ;; *-id) echo 0 ;; *) echo "false" ;; esac ;;
  set) printf '%s\n' "$4" > "$GSETTINGS/$2.$3" ;;
  reset-recursively) rm -f "$GSETTINGS/$2".* ;;
esac
''',
    # Cinnamon: its version (the rest goes through gsettings and gdbus)
    "cinnamon": "#!/bin/sh\necho 'Cinnamon 6.0.4'\n",
    "pkill": "#!/bin/sh\n",
    "kquitapp6": "#!/bin/sh\n",
    "kstart": "#!/bin/sh\n",
}

ICON = ".local/share/icons/hicolor/scalable/apps/cz.checkthat.tasks.svg"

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
        return subprocess.run(["sh", "-c", command], env=self.env, capture_output=True, text=True, timeout=60,
                              start_new_session=True)  # no terminal to ask on

    def installed_version(self):
        metadata = self.home / ".local/share/plasma/plasmoids" / PLUGIN / "metadata.json"
        return metadata.read_text().split('"Version": "')[1].split('"')[0] if metadata.exists() else None

    def gsetting(self, schema, key):
        path = self.tmp / "gsettings" / f"{schema}.{key}"
        return path.read_text().strip() if path.exists() else None

    def extension_version(self):
        metadata = self.home / ".local/share/gnome-shell/extensions/checkthat@summit-w/metadata.json"
        return json.loads(metadata.read_text())["version-name"] if metadata.exists() else None

    def desklet(self):
        """The installed desklet's version and the values in its settings file."""
        folder = self.home / ".local/share/cinnamon/desklets/checkthat@summit-w"
        if not folder.exists():
            return None, None
        settings = self.home / ".config/cinnamon/spices/checkthat@summit-w/checkthat@summit-w.json"
        values = {k: v.get("value") for k, v in json.loads(settings.read_text()).items()} if settings.exists() else None
        return json.loads((folder / "metadata.json").read_text())["version"], values

    def log(self):
        path = Path(self.env["LOG"])
        return path.read_text() if path.exists() else ""

    def scripts(self):
        path = Path(self.env["SCRIPTS"])
        return path.read_text().split("----\n")[:-1] if path.exists() else []

    def answer(self, text, command):
        """Runs the command on a terminal and types the text; returns what was printed and the exit code."""
        pid, terminal = pty.fork()
        if pid == 0:
            os.execvpe("sh", ["sh", "-c", command], self.env)
        os.write(terminal, text.encode())
        printed = b""
        while True:
            try:
                part = os.read(terminal, 4096)
            except OSError:  # the program ended
                break
            if not part:
                break
            printed += part
        os.close(terminal)
        return printed.decode(), os.waitstatus_to_exitcode(os.waitpid(pid, 0)[1])

    def install(self, *args):
        result = self.sh(f"curl -fsSL {self.url}/desktop/install | sh -s {' '.join(args)}")
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        return result

    def test_install_puts_the_widget_on_the_desktop_with_its_settings(self):
        result = self.install("secret-token")
        self.assertIn("Plasma widget", result.stdout)
        self.assertEqual(self.installed_version(), "0.5.0")
        script = self.scripts()[-1]
        self.assertIn(f'serverUrl: "{self.url}"', script)
        self.assertIn('token: "secret-token"', script)
        self.assertIn("language: ''", script)  # the system language
        self.assertIn("addWidget(plugin", script)
        env_file = (self.home / ".config/checkthat/desktop.env").read_text()
        self.assertIn("CHECKTHAT_TOKEN=secret-token", env_file)
        self.assertEqual(oct((self.home / ".config/checkthat/desktop.env").stat().st_mode & 0o777), "0o600")
        units = sorted(p.name for p in (self.home / ".config/systemd/user").iterdir())
        self.assertEqual(units, ["checkthat-update.service", "checkthat-update.timer"])
        self.assertTrue((self.home / ICON).is_file())  # Plasma's own list of widgets shows it

    def test_the_first_install_waits_for_the_notice_about_security(self):
        english = json.loads((DESKTOP.parent / "shared/i18n/en.json").read_text())["widget"]
        windows = (DESKTOP.parent / "windows/packaging/install.ps1").read_text()
        command = f"curl -fsSL {self.url}/desktop/install | sh -s secret-token"
        printed, code = self.answer("n\n", command)
        for sentence in english["security_text"].replace(". ", ".\n").split("\n"):
            self.assertIn(sentence, printed)
            self.assertIn(sentence, windows)
        self.assertNotEqual(code, 0)
        self.assertFalse((self.home / ".config/checkthat").exists())
        self.assertFalse(self.app.exists())
        # Once installed (here without a terminal: printed, not asked), it isn't shown again
        self.assertIn(english["security_title"], self.install("secret-token").stdout)
        self.assertNotIn(english["security_title"], self.install().stdout)

    def test_running_the_installer_again_keeps_the_token(self):
        self.install("secret-token")
        self.install()  # without a token: the saved one stays
        self.assertIn('token: "secret-token"', self.scripts()[-1])
        self.assertIn("language: ''", self.scripts()[-1])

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

    def leave_the_corner(self, corner=True, wayland=True, plasma=True):
        """An update from a version with (or without) the card in the corner; returns the scripts Plasma got"""
        self.install("secret-token")
        installed = self.home / ".local/share/plasma/plasmoids" / PLUGIN
        if corner:
            (installed / "contents/ui/CornerWindow.qml").write_text("")
        self.env.pop("WAYLAND_DISPLAY", None)
        if wayland:
            self.env["WAYLAND_DISPLAY"] = "wayland-0"
        Path(self.env["SCRIPTS"] + ".off").touch() if not plasma else None
        Path(self.env["SCRIPTS"]).write_text("")
        self.pack("0.5.1")
        result = self.sh(f"sed -i 's/seq 1 60/seq 1 1/' {self.app}/current/checkthat-setup; {self.app}/current/checkthat-update")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse((installed / "contents/ui/CornerWindow.qml").exists())
        return self.scripts()

    @unittest.skipUnless(LAYER_SHELL, "needs layer-shell-qt, as the corner did")
    def test_the_first_update_moves_the_widget_out_of_the_corner_once(self):
        removed, added = self.leave_the_corner()
        self.assertIn("host.remove()", removed)
        self.assertIn("decodeURIComponent('%5B%7B%22desktop%22%3A1%7D%5D')", added)
        self.assertFalse((self.app / "from-corner").exists())
        self.pack("0.5.2")
        Path(self.env["SCRIPTS"]).write_text("")
        self.assertEqual(self.sh(f"{self.app}/current/checkthat-update").returncode, 0)
        self.assertEqual(self.scripts(), [])

    @unittest.skipUnless(LAYER_SHELL, "needs layer-shell-qt, as the corner did")
    def test_the_move_out_of_the_corner_waits_for_plasma(self):
        self.assertEqual(self.leave_the_corner(plasma=False), [])
        self.assertTrue((self.app / "from-corner").exists())
        Path(self.env["SCRIPTS"] + ".off").unlink()
        self.assertEqual(self.sh(f"{self.app}/current/checkthat-update").returncode, 0)  # nothing new, only the move
        self.assertEqual(len(self.scripts()), 2)
        self.assertFalse((self.app / "from-corner").exists())

    @unittest.skipUnless(LAYER_SHELL, "needs layer-shell-qt, as the corner did")
    def test_no_second_widget_is_placed_while_the_move_waits(self):
        self.leave_the_corner(plasma=False)
        result = self.sh(f"{self.app}/current/checkthat-setup --place")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("next update check", result.stderr)
        self.assertEqual(self.scripts(), [])

    def test_a_widget_that_was_not_in_the_corner_stays_where_it_is(self):
        self.assertEqual(self.leave_the_corner(corner=False), [])

    def test_on_x11_the_widget_stays_where_it_is(self):
        self.assertEqual(self.leave_the_corner(wayland=False), [])

    def test_uninstall_removes_everything(self):
        self.install("secret-token")
        self.sh(f"{self.app}/current/checkthat-uninstall")
        self.assertIsNone(self.installed_version())
        self.assertFalse(self.app.exists())
        self.assertFalse((self.home / ".config/checkthat").exists())
        self.assertFalse((self.home / ICON).exists())
        self.assertIn("w.remove()", self.scripts()[-1])

    # ── GNOME Shell ──────────────────────────────────────────

    def test_on_gnome_installs_the_extension_with_its_settings(self):
        self.env["XDG_CURRENT_DESKTOP"] = "ubuntu:GNOME"
        result = self.install("secret-token")
        self.assertIn("GNOME Shell extension", result.stdout)
        self.assertIn("after you log out", result.stdout)
        self.assertEqual(self.extension_version(), "0.5.0")
        self.assertIsNone(self.installed_version())  # nothing for Plasma
        self.assertNotIn("kpackagetool6", self.log())
        self.assertIn("gnome-extensions install --force", self.log())
        schema = "org.gnome.shell.extensions.checkthat"
        self.assertEqual(self.gsetting(schema, "server-url"), self.url)
        self.assertEqual(self.gsetting(schema, "token"), "secret-token")
        self.assertEqual(self.gsetting(schema, "language"), "")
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
        result = self.install()
        self.assertIn("settings apply now", result.stdout)
        self.assertEqual(self.gsetting("org.gnome.shell.extensions.checkthat", "token"), "secret-token")
        self.assertEqual(self.gsetting("org.gnome.shell.extensions.checkthat", "language"), "")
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

    # ── Cinnamon ─────────────────────────────────────────────

    def test_on_cinnamon_installs_the_desklet_with_its_settings(self):
        self.env["XDG_CURRENT_DESKTOP"] = "X-Cinnamon"
        result = self.install("secret-token")
        self.assertIn("Cinnamon desklet", result.stdout)
        self.assertIn("top right", result.stdout)
        version, values = self.desklet()
        self.assertEqual(version, "0.5.0")
        self.assertEqual(values, {"server-url": self.url, "token": "secret-token", "language": ""})
        self.assertIsNone(self.installed_version())  # nothing for Plasma
        self.assertNotIn("kpackagetool6", self.log())
        # On the desktop: Cinnamon's list of desklets gets it with the next free instance number
        self.assertEqual(self.gsetting("org.cinnamon", "enabled-desklets"), "['checkthat@summit-w:0:0:0']")
        self.assertEqual(self.gsetting("org.cinnamon", "next-desklet-id"), "1")
        self.assertIn("CHECKTHAT_DESKTOP=cinnamon", (self.home / ".config/checkthat/desktop.env").read_text())

    def test_on_cinnamon_running_again_keeps_the_place_and_the_rest_of_the_settings(self):
        self.env["XDG_CURRENT_DESKTOP"] = "X-Cinnamon"
        (self.tmp / "gsettings").mkdir()
        (self.tmp / "gsettings/org.cinnamon.enabled-desklets").write_text("['clock@cinnamon.org:3:10:10']\n")
        (self.tmp / "gsettings/org.cinnamon.next-desklet-id").write_text("4\n")
        self.install("secret-token")
        self.assertEqual(self.gsetting("org.cinnamon", "enabled-desklets"),
                         "['clock@cinnamon.org:3:10:10', 'checkthat@summit-w:4:0:0']")
        # Moved by the user, its settings filled in by Cinnamon
        (self.tmp / "gsettings/org.cinnamon.enabled-desklets").write_text(
            "['clock@cinnamon.org:3:10:10', 'checkthat@summit-w:4:900:40']\n")
        settings = self.home / ".config/cinnamon/spices/checkthat@summit-w/checkthat@summit-w.json"
        data = json.loads(settings.read_text())
        data["opacity"] = {"type": "scale", "default": 90, "value": 70}
        settings.write_text(json.dumps(data))
        self.install()
        self.assertEqual(self.gsetting("org.cinnamon", "enabled-desklets"),
                         "['clock@cinnamon.org:3:10:10', 'checkthat@summit-w:4:900:40']")
        _, values = self.desklet()
        self.assertEqual(values["token"], "secret-token")
        self.assertEqual(values["language"], "")
        self.assertEqual(values["opacity"], 70)
        self.assertEqual(oct(settings.stat().st_mode & 0o777), "0o600")  # it holds the token

    def test_on_cinnamon_update_installs_the_new_version_and_cinnamon_reloads_it(self):
        self.env["XDG_CURRENT_DESKTOP"] = "X-Cinnamon"
        self.install("secret-token")
        self.pack("0.5.1")
        Path(self.env["LOG"]).write_text("")
        result = self.sh(f"{self.app}/current/checkthat-update")
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual(self.desklet()[0], "0.5.1")
        self.assertIn("org.Cinnamon.ReloadXlet checkthat@summit-w DESKLET", self.log())
        self.assertNotIn("kpackagetool6", self.log())

    def test_on_cinnamon_uninstall_removes_the_desklet_and_its_settings(self):
        self.env["XDG_CURRENT_DESKTOP"] = "X-Cinnamon"
        (self.tmp / "gsettings").mkdir()
        (self.tmp / "gsettings/org.cinnamon.enabled-desklets").write_text("['clock@cinnamon.org:3:10:10']\n")
        self.install("secret-token")
        self.sh(f"{self.app}/current/checkthat-uninstall")
        self.assertEqual(self.desklet(), (None, None))
        self.assertFalse((self.home / ".config/cinnamon/spices/checkthat@summit-w").exists())
        self.assertEqual(self.gsetting("org.cinnamon", "enabled-desklets"), "['clock@cinnamon.org:3:10:10']")
        self.assertFalse(self.app.exists())

if __name__ == "__main__":
    unittest.main()
