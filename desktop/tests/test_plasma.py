"""The Plasma widget (desktop/plasmoid) loaded by a real Plasma: plasmawindowed, off screen.

test_plasmoid.py runs the widget under Qt from pip with stand-ins for the Plasma modules;
they can't tell what real Plasma refuses (0.15.0 set PlasmoidItem.containmentMask in QML
syntax, the stand-in took it, Plasma 6 didn't load the widget). Here the widget counts as
loaded when its Store has opened the local copy (a LocalStorage database appears).

Needs plasmawindowed (Fedora: plasma-workspace) and dbus-run-session:
    python3 -m unittest desktop.tests.test_plasma
"""

import os
import shutil
import signal
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from required import needs  # noqa: E402

PLASMOID = Path(__file__).resolve().parents[1] / "plasmoid"
READY = shutil.which("plasmawindowed") and shutil.which("dbus-run-session")


def run_widget(package, seconds=40):
    """Starts the package in plasmawindowed until it loads or fails.
    Returns (loaded, log)."""
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as home:
        env = dict(os.environ,
                   HOME=home,
                   XDG_CONFIG_HOME=f"{home}/config",
                   XDG_DATA_HOME=f"{home}/data",
                   XDG_CACHE_HOME=f"{home}/cache",
                   XDG_RUNTIME_DIR=f"{home}/runtime",
                   QT_NO_XDG_DESKTOP_PORTAL="1",
                   QT_QPA_PLATFORM="offscreen",
                   QT_FORCE_STDERR_LOGGING="1")
        os.mkdir(f"{home}/runtime", 0o700)
        log_path = Path(home) / "log"
        databases = Path(home) / "data" / "plasmawindowed" / "QML" / "OfflineStorage" / "Databases"
        with open(log_path, "w") as log:
            proc = subprocess.Popen(["dbus-run-session", "plasmawindowed", str(package)],
                                    env=env, stdout=log, stderr=subprocess.STDOUT,
                                    start_new_session=True)
            loaded = False
            try:
                deadline = time.monotonic() + seconds
                while time.monotonic() < deadline and proc.poll() is None:
                    if any(databases.glob("*.sqlite")):
                        loaded = True
                        break
                    if "error when loading applet" in log_path.read_text(errors="replace"):
                        break
                    time.sleep(0.5)
            finally:
                if proc.poll() is None:
                    os.killpg(proc.pid, signal.SIGTERM)
                    try:
                        proc.wait(10)
                    except subprocess.TimeoutExpired:
                        os.killpg(proc.pid, signal.SIGKILL)
                        proc.wait()
                # A document portal the session started may have left its mount
                if os.path.ismount(f"{home}/runtime/doc") and shutil.which("fusermount"):
                    subprocess.run(["fusermount", "-u", f"{home}/runtime/doc"], check=False)
        return loaded, log_path.read_text(errors="replace")


@needs("plasma", READY, "needs plasmawindowed and dbus-run-session")
class RealPlasma(unittest.TestCase):
    def test_widget_loads(self):
        loaded, log = run_widget(PLASMOID)
        errors = [line for line in log.splitlines() if "error when loading applet" in line]
        self.assertEqual(errors, [])
        self.assertTrue(loaded, "the widget didn't open its local copy:\n" + log[-3000:])

    def test_a_refused_widget_is_noticed(self):
        # The same check on a widget Plasma refuses, so the test above can't pass by not looking
        with tempfile.TemporaryDirectory() as folder:
            broken = Path(folder) / "plasmoid"
            shutil.copytree(PLASMOID, broken)
            main = broken / "contents" / "ui" / "main.qml"
            text = main.read_text()
            main.write_text(text.replace("    id: root\n", "    id: root\n    noSuchProperty: 1\n", 1))
            loaded, log = run_widget(broken)
        self.assertFalse(loaded)
        self.assertIn("error when loading applet", log)


if __name__ == "__main__":
    unittest.main()
