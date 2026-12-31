"""How much memory a desktop widget takes: PSS (what belongs to the process alone and its share of what is
shared) of the desktop's process with the widget and without it, both settled, with the same 60 made-up tasks.

    CHECKTHAT_SERVER_BIN=/tmp/checkthat python3 desktop/tests/memory.py plasma|gnome|cinnamon [--runs 7] [<checkout> …]

checkout: folders with this repository, to compare versions (this one when none is given). The runs alternate,
the medians are printed, also the processor at rest. Everything runs in a home and a session bus of its own, off screen.
Plasma: plasmawindowed; without the widget stands an empty one with the controls every Plasma desktop has loaded.
"""

import argparse
import json
import os
import shutil
import signal
import statistics
import subprocess
import sys
import tempfile
import time
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from test_gnome import WithServer  # noqa: E402

HERE = Path(__file__).resolve().parents[2]
SETTLE = 20  # seconds
EMPTY = """import QtQuick
import org.kde.plasma.plasmoid
import QtQuick.Controls as QQC2
import QtQuick.Dialogs
import QtQuick.Layouts
import org.kde.kirigami as Kirigami
import org.kde.plasma.components as PlasmaComponents
PlasmoidItem {
    fullRepresentation: ColumnLayout {
        implicitWidth: 380; implicitHeight: 660
        PlasmaComponents.TextField {}
        PlasmaComponents.ToolButton { icon.name: "configure" }
        PlasmaComponents.CheckBox {}
        Kirigami.Icon { source: "configure" }
        QQC2.ScrollView { ListView { model: 3; delegate: PlasmaComponents.Label { text: "Row" } } }
    }
}
"""  # (with what plasmashell has loaded anyway)
INNER = {
    "gnome": "gsettings set org.gnome.shell enabled-extensions '{enabled}'; exec gnome-shell --headless --wayland --no-x11 --virtual-monitor 1280x800",
    "cinnamon": "gsettings set org.cinnamon.desktop.notifications display-notifications false; exec cinnamon --replace",
}


class Server(WithServer):
    def seed(self):
        for n in range(60):
            day = (date.today() + timedelta(days=n // 3 - 2)).isoformat() if n < 45 else None
            self.put(id=f"10000000-0000-4000-8000-0000000000{n:02}", title=f"Task number {n}", start=day, all_day=day is not None,
                     notes="room B-201" if n % 4 == 0 else "")


def usage(process):
    """(MB, seconds of processor so far) of the process of that name under our own session"""
    for folder in Path("/proc").glob("[0-9]*"):
        try:
            if (folder / "comm").read_text().strip() == process and os.getsid(int(folder.name)) == usage.session:
                for line in (folder / "smaps_rollup").read_text().splitlines():
                    if line.startswith("Pss:"):
                        times = (folder / "stat").read_text().rsplit(")", 1)[1].split()
                        return int(line.split()[1]) / 1024, (int(times[11]) + int(times[12])) / os.sysconf("SC_CLK_TCK")
        except OSError:
            continue
    raise RuntimeError(f"{process} is not running")


def measure(desktop, package, server):
    """package: what goes in it (None: nothing)"""
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as home:
        env = {**os.environ, "HOME": home, "XDG_CONFIG_HOME": f"{home}/.config", "XDG_DATA_HOME": f"{home}/.local/share",
               "XDG_CACHE_HOME": f"{home}/.cache", "XDG_RUNTIME_DIR": f"{home}/run", "LANG": "C.UTF-8", "QT_QPA_PLATFORM": "offscreen",
               "QT_NO_XDG_DESKTOP_PORTAL": "1"}
        os.mkdir(f"{home}/run", 0o700)
        config = Path(home) / ".config/checkthat"
        config.mkdir(parents=True)
        (config / "desktop.env").write_text(f"CHECKTHAT_URL={server.url}\nCHECKTHAT_TOKEN={server.token}\nCHECKTHAT_DESKTOP={desktop}\n")
        xvfb = None
        if desktop == "plasma":
            command = f"exec plasmawindowed '{package}'"
        else:
            place = f"'{package}/checkthat-setup' --place >&2; " if package else ""
            command = place + INNER[desktop].format(enabled='["checkthat@summit-w"]' if package else "[]")
        if desktop == "cinnamon":
            xvfb = subprocess.Popen(["Xvfb", ":77", "-screen", "0", "1440x900x24", "+extension", "GLX"], stderr=subprocess.DEVNULL)
            env.update(DISPLAY=":77", XDG_SESSION_TYPE="x11", XDG_CURRENT_DESKTOP="X-Cinnamon")
            time.sleep(2)
        with open(f"{home}/log", "w") as log:
            session = subprocess.Popen(["dbus-run-session", "--", "sh", "-c", command], env=env, stdout=log, stderr=log, start_new_session=True)
            usage.session = session.pid
            try:
                time.sleep(SETTLE)
                process = {"plasma": "plasmawindowed", "gnome": "gnome-shell", "cinnamon": "cinnamon"}[desktop]
                before = usage(process)[1]
                time.sleep(5)
                memory, processor = usage(process)
                if package and desktop == "plasma" and "empty" not in str(package):
                    local = b"".join(f.read_bytes() for f in Path(home).rglob("*.sqlite*"))
                    if b"Task number 59" not in local:
                        raise RuntimeError("the widget has no tasks")
                return memory, processor - before
            except RuntimeError:
                print(Path(f"{home}/log").read_text()[-3000:], file=sys.stderr)
                raise
            finally:
                os.killpg(session.pid, signal.SIGTERM)
                try:
                    session.wait(10)
                except subprocess.TimeoutExpired:
                    os.killpg(session.pid, signal.SIGKILL)
                if xvfb:
                    xvfb.terminate()
                    xvfb.wait()


def packed(desktop, checkout, folder, server):
    folder.mkdir()
    if desktop != "plasma":
        subprocess.run(["sh", str(checkout / "desktop/packaging/pack.sh"), "9.9.9", str(folder)], check=True, stdout=subprocess.DEVNULL)
        subprocess.run(["tar", "-xzf", str(folder / "checkthat-desktop.tar.gz"), "-C", str(folder)], check=True)
        return folder / "checkthat-desktop"
    package = folder / "plasmoid"
    shutil.copytree(checkout / "desktop/plasmoid", package)
    # (plasmawindowed keeps no settings: the server is its default here)
    main = package / "contents/config/main.xml"
    text = main.read_text()
    for key, value in (("serverUrl", server.url), ("token", server.token)):
        at = text.index("</entry>", text.index(f'name="{key}"'))
        start = text.index(f'name="{key}"')
        entry = text[start:at]
        head = entry.split("<default", 1)[0].rstrip()
        text = text[:start] + head + f"<default>{value}</default>" + text[at:]
    main.write_text(text)
    return package


def main():
    args = argparse.ArgumentParser()
    args.add_argument("desktop", choices=["plasma", "gnome", "cinnamon"])
    args.add_argument("--runs", type=int, default=7)
    args.add_argument("checkouts", nargs="*", type=Path, default=[HERE])
    args = args.parse_intermixed_args()  # (options may stand before the checkouts)
    server = Server()
    server.setUp()
    try:
        server.seed()
        root = Path(server.tmp.name)
        variants = {"without": None}
        if args.desktop == "plasma":
            empty = root / "empty"
            shutil.copytree(HERE / "desktop/plasmoid", empty)
            (empty / "contents/ui/main.qml").write_text(EMPTY)
            variants["without"] = empty
        for i, checkout in enumerate(args.checkouts):
            variants[str(checkout)] = packed(args.desktop, checkout.resolve(), root / f"variant{i}", server)
        found = {name: [] for name in variants}
        for _ in range(args.runs):
            for name, package in variants.items():
                found[name].append([round(value, 2) for value in measure(args.desktop, package, server)])
        medians = {name: statistics.median(memory for memory, _ in values) for name, values in found.items()}
        print(json.dumps(found))
        for name, value in medians.items():
            idle = statistics.median(processor for _, processor in found[name])
            print(f"{args.desktop} {name}: {value:.1f} MB, {idle:.2f} s of processor in 5 s at rest" + ("" if name == "without" else f", the widget {value - medians['without']:+.1f} MB"))
    finally:
        server.tearDown()


if __name__ == "__main__":
    main()
