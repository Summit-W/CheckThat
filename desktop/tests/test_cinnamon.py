"""The Cinnamon desklet (desktop/cinnamon, put together by packaging/cinnamon-desklet.sh)
inside a real Cinnamon on a virtual X screen, installed as checkthat-setup installs it
and driven by tests/cinnamon/probe.py against a real CheckThat server.

Needs Cinnamon 6, Xvfb and xdotool (Debian/Ubuntu: apt install cinnamon xvfb xdotool)
and a built server:
    (cd server && go build -o /tmp/checkthat .)
    CHECKTHAT_SERVER_BIN=/tmp/checkthat python3 -m unittest desktop.tests.test_cinnamon
"""

import json
import os
import shutil
import subprocess
import sys
import unittest
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import test_gnome as gnome  # noqa: E402
from required import needs  # noqa: E402 – the server and the made-up data are shared

DESKTOP = Path(__file__).resolve().parents[1]
NEEDS = all(shutil.which(tool) for tool in ("cinnamon", "Xvfb", "xdotool", "dbus-run-session"))


class Package(unittest.TestCase):
    def test_the_desklet_is_put_together_from_the_gnome_modules(self):
        with gnome.tempfile.TemporaryDirectory() as tmp:
            folder = gnome.packed_extension(tmp).parents[1] / "cinnamon/checkthat@summit-w"
            metadata = json.loads((folder / "metadata.json").read_text())
            self.assertEqual(metadata["uuid"], "checkthat@summit-w")
            self.assertEqual(metadata["version"], "9.9.9")
            for name in ("desklet.js", "store.js", "widget.js", "pages.js", "calendar.js", "calendars.js", "parts.js", "logo.js", "ticks.js", "sheet.js", "logic.js", "stylesheet.css",
                         "settings-schema.json", "icons/checkthat-birthday-symbolic.svg"):
                self.assertTrue((folder / name).is_file(), name)
            # Cinnamon's loader: no ES modules left, its require() instead
            for path in folder.glob("*.js"):
                text = path.read_text()
                self.assertNotRegex(text, r"(?m)^(import |export )", path.name)
            self.assertIn("= require('./parts.js');", (folder / "widget.js").read_text())
            self.assertIn("imports.gi.versions.Soup = '3.0'; const Soup = imports.gi.Soup;", (folder / "store.js").read_text())
            self.assertIn("const Cairo = imports.cairo;", (folder / "logo.js").read_text())
            self.assertIn("const PopupMenu = imports.ui.popupMenu;", (folder / "parts.js").read_text())
            # The language setting offers every language the widget speaks
            schema = json.loads((folder / "settings-schema.json").read_text())
            codes = json.loads((DESKTOP.parent / "shared/i18n/languages.json").read_text())
            self.assertEqual(sorted(schema["language"]["options"].values()), sorted([""] + codes))

    @unittest.skipUnless(shutil.which("cjs") or shutil.which("gjs"), "needs cjs or gjs")
    def test_every_module_parses(self):
        with gnome.tempfile.TemporaryDirectory() as tmp:
            folder = gnome.packed_extension(tmp).parents[1] / "cinnamon/checkthat@summit-w"
            js = shutil.which("cjs") or shutil.which("gjs")
            for path in sorted(folder.glob("*.js")):
                # As Cinnamon does: the file as the body of a function (syntax only)
                # (from a file: logic.js with every language is too long for a command line)
                check = Path(tmp) / f"check-{path.stem}.js"
                check.write_text(f"new Function('require', 'exports', 'module', {json.dumps(path.read_text())});")
                result = subprocess.run([js, str(check)], capture_output=True, text=True)
                self.assertEqual(result.returncode, 0, f"{path.name}: {result.stderr}")


@needs("cinnamon", NEEDS and gnome.SERVER_BIN, "needs cinnamon, Xvfb, xdotool and CHECKTHAT_SERVER_BIN")
class InCinnamon(gnome.WithServer, unittest.TestCase):
    """Screenshots of the card go to CHECKTHAT_SHOTS when set (CI keeps them)."""

    def test_the_desklet_in_cinnamon(self):
        gnome.InGnomeShell.seed(self)
        scratch = Path(self.tmp.name) / "cinnamon"
        scratch.mkdir()
        env = {**os.environ, "CHECKTHAT_URL": self.url, "CHECKTHAT_TOKEN": self.token, "LANG": "C.UTF-8", "CHECKTHAT_ICS": str(self.ics_file),
               "TZ": os.environ.get("TZ", "Europe/Prague")}
        env.pop("DISPLAY", None)
        shots = os.environ.get("CHECKTHAT_SHOTS")
        if shots:
            Path(shots).mkdir(parents=True, exist_ok=True)
            env["CHECKTHAT_SHOTS"] = str(Path(shots).resolve())
        result = subprocess.run(["sh", str(DESKTOP / "tests/cinnamon/run.sh"), str(self.ext.parents[1]), str(scratch)],
                                env=env, capture_output=True, text=True, timeout=300)
        log = result.stdout
        if shots:
            (Path(shots) / "cinnamon.log").write_text(log + result.stderr)
        problems = [line for line in log.splitlines()
                    if "PROBE ERROR" in line or "JS ERROR" in line or "Bail out" in line or ("checkthat" in line.lower() and "error" in line.lower())]
        self.assertEqual(problems, [], log[-5000:] + result.stderr[-2000:])
        found = [line.split("PROBE RESULT ", 1)[1] for line in log.splitlines() if "PROBE RESULT " in line]
        self.assertTrue(found, log[-5000:] + result.stderr[-2000:])
        seen = json.loads(found[0])

        right, top, width = seen["corner"]
        self.assertLess(width - right, 40)  # top-right, a little off the edge
        self.assertLess(top, 60)
        self.assertEqual(seen["groups"][:2], ["overdue", "today"])
        self.assertIn("Physics lecture", seen["rows"])
        self.assertEqual(seen["tab"], "Agenda")
        self.assertTrue(seen["dark"])
        self.assertTrue(seen["czechSettings"])
        self.assertTrue(seen["grabbed"])
        self.assertIn("From Cinnamon", seen["afterAdd"])
        self.assertTrue(seen["escReleases"])
        self.assertEqual(seen["ticked"], "Return the library books")
        self.assertIn("Return the library books", seen["whileWaiting"])
        self.assertNotIn("Return the library books", seen["afterTick"])
        self.assertTrue(seen["rowOpens"])
        self.assertTrue(seen["escBack"])
        self.assertTrue(seen["escReleases2"])
        self.assertTrue(seen["outsideReleases"])
        self.assertEqual(seen["recognized"], "Zítra 18:00")
        self.assertTrue(seen["repeatWhole"])
        self.assertTrue(seen["escFromRepeat"])
        self.assertEqual(seen["undo"], "Smazáno: Buy a present")
        self.assertIn("Buy a present", seen["afterUndo"])
        self.assertTrue(seen["logoName"].startswith("Synchronizovat · Synchronizováno "), seen["logoName"])
        self.assertEqual(seen["logoGood"]["phases"], ["tap waits", "tap answered"])
        self.assertFalse(seen["logoGood"]["problem"])
        self.assertFalse(seen["logoGood"]["playing"])  # at rest nothing runs
        self.assertEqual(seen["logoOffline"]["phases"], ["tap waits", "tap answered"])
        self.assertFalse(seen["logoOffline"]["told"])
        self.assertTrue(seen["logoOffline"]["problem"])
        self.assertTrue(seen["logoOffline"]["status"].startswith("Server není dostupný"), seen["logoOffline"])
        self.assertEqual(seen["logoStill"]["phases"][-1], "still answered")
        self.assertFalse(seen["logoStill"]["problem"])
        self.assertEqual(seen["cutTabs"], [])
        self.assertEqual(seen["taskRange"], ["short", "short", True])
        self.assertTrue(seen["escToSettings"])
        self.assertEqual(seen["settings"][-1], "Server · Jazyk · Vzhled")
        # The calendar's open day: its name in the field, a time alone belongs to it, ticked and back
        self.assertTrue(seen["dayHint"].startswith("Přidat na "), seen["dayHint"])
        self.assertIn("Do dne 9:00", seen["day"])
        # (ticked, it stays in its place)
        self.assertEqual([row.startswith("Do dne") for row in seen["dayTicked"]], [row.startswith("Do dne") for row in seen["day"]])
        self.assertEqual(seen["dayReopened"], seen["day"])
        self.assertTrue(seen["monthAfterEsc"])
        self.assertEqual(seen["weeks"], {"opens": 0, "wheel": [3, True], "shown": 5, "sameHeight": True, "title": [0, True]})
        self.assertEqual(seen["openDay"], {"other": True, "text": "Rozepsaný", "one": 1, "sameCloses": True, "comesUp": True, "pulled": True, "tab": 0})
        # (the month of this week, by its Thursday)
        today = date.today()
        today += timedelta(days=3 - today.weekday())
        self.assertEqual(seen["nextMonth"], [today.year + today.month // 12, today.month % 12 + 1])
        # The background calendars: named from the file, first in the order by the keyboard and by the mouse
        self.assertEqual(seen["calendars"], ["Timetable"])
        self.assertTrue(seen["fileNamed"])
        self.assertEqual(seen["calendarsAdded"], ["Timetable", "Zimní zkoušky"])
        self.assertEqual(seen["calendarsByKey"], ["Zimní zkoušky", "Timetable"])
        self.assertEqual(seen["calendarsByMouse"], ["Timetable", "Zimní zkoušky"])
        self.assertEqual(seen["calendarsShown"], ["Timetable true", "Zimní zkoušky false"])
        self.assertTrue(seen["escToMonth"])
        self.assertFalse(seen["shortcutTaken"])
        self.assertTrue(seen["shortcutRaises"])
        self.assertTrue(seen["shortcutFocus"])
        self.assertTrue(seen["shortcutLowersAfterAdd"])
        self.assertTrue(seen["shortcutLowersOnEsc"])
        self.assertEqual(seen["takenLabel"], "Zkratka Alt+F4 je již obsazena. Zvolte jinou.")
        self.assertEqual(seen["countdowns"], ["Grandma 2"])
        self.assertEqual(seen["english"], "Agenda")
        self.assertEqual(seen["englishHint"], "Add a task…")
        self.assertTrue(seen["pill"], "the highlight is not under its tab")
        self.assertTrue(seen["englishSettings"])
        self.assertTrue(seen["light"])
        items, _ = self.server_items()
        self.assertIsNotNone(items["Return the library books"]["done_at"])
        self.assertIn("From Cinnamon", items)
        self.assertEqual(items["Rehearsal"]["rrule"], "FREQ=WEEKLY")
        self.assertEqual((items["Rehearsal"]["start"][11:16], items["Rehearsal"]["end"][11:16]), ("18:00", "19:00"))
        self.assertIsNone(items["Buy a present"]["deleted_at"])


if __name__ == "__main__":
    unittest.main()
