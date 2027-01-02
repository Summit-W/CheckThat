"""The GNOME Shell extension (desktop/gnome): its local copy and sync (store.js under
plain gjs) against a real CheckThat server, and that every module of the packed
extension parses.

Needs gjs with Soup 3 (Debian/Ubuntu: apt install gjs gir1.2-soup-3.0) and a built server:
    (cd server && go build -o /tmp/checkthat .)
    CHECKTHAT_SERVER_BIN=/tmp/checkthat python3 -m unittest discover -s desktop/tests
"""

import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import unittest
import urllib.request
from datetime import date, datetime, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from required import needs  # noqa: E402

DESKTOP = Path(__file__).resolve().parents[1]
SERVER_BIN = os.environ.get("CHECKTHAT_SERVER_BIN")
GJS = shutil.which("gjs")
STAMP = "2026-11-24T13:00:00Z"


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def packed_extension(folder):
    """The extension as pack.sh ships it, in folder/checkthat@summit-w."""
    out = Path(folder) / "dist"
    subprocess.run(["sh", str(DESKTOP / "packaging/pack.sh"), "9.9.9", str(out)], check=True)
    subprocess.run(["tar", "-xzf", str(out / "checkthat-desktop.tar.gz"), "-C", str(folder)], check=True)
    return Path(folder) / "checkthat-desktop/gnome/checkthat@summit-w"


@needs("gnome", GJS, "needs gjs")
class Package(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.ext = packed_extension(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def test_the_package_has_the_extension_with_its_version(self):
        metadata = json.loads((self.ext / "metadata.json").read_text())
        self.assertEqual(metadata["uuid"], "checkthat@summit-w")
        self.assertEqual(metadata["version-name"], "9.9.9")
        self.assertIn("46", metadata["shell-version"])
        for name in ("extension.js", "prefs.js", "store.js", "widget.js", "pages.js", "calendar.js", "calendars.js", "parts.js", "logo.js", "ticks.js", "sheet.js", "logic.js",
                     "stylesheet.css", "schemas/org.gnome.shell.extensions.checkthat.gschema.xml"):
            self.assertTrue((self.ext / name).is_file(), name)
        self.assertIn("export {", (self.ext / "logic.js").read_text())
        subprocess.run(["glib-compile-schemas", "--strict", "--dry-run", str(self.ext / "schemas")], check=True)

    @unittest.skipUnless(shutil.which("node"), "needs node")
    def test_every_module_parses(self):
        # Syntax only, as ES modules (the Shell's own modules aren't here to resolve)
        for path in sorted(self.ext.glob("*.js")):
            copy = Path(self.tmp.name) / (path.stem + ".mjs")
            copy.write_text(path.read_text())
            check = subprocess.run(["node", "--check", str(copy)], capture_output=True, text=True)
            self.assertEqual(check.returncode, 0, f"{path.name}: {check.stderr}")


class WithServer:
    """A real CheckThat server for the test, and the extension as packed."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        root = Path(self.tmp.name)
        self.ext = packed_extension(root)
        self.port = free_port()
        self.url = f"http://127.0.0.1:{self.port}"
        self.data = root / "data"
        self.server_env = {
            **os.environ,
            "CHECKTHAT_DB": str(root / "server" / "checkthat.db"),
            "CHECKTHAT_ADDR": f"127.0.0.1:{self.port}",
            "CHECKTHAT_MIRRORS_DIR": str(root / "mirrors"),
        }
        self.server_env.pop("PUID", None)
        self.server = None
        self.start_server()
        out = subprocess.run([SERVER_BIN, "token", "create", "test"], env=self.server_env,
                             capture_output=True, text=True, check=True).stdout
        self.token = out.strip().splitlines()[-1]

    def tearDown(self):
        self.stop_server()
        self.tmp.cleanup()

    def start_server(self):
        self.server = subprocess.Popen([SERVER_BIN, "serve"], env=self.server_env,
                                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(100):
            try:
                urllib.request.urlopen(self.url + "/api/v1/health", timeout=1)
                return
            except OSError:
                time.sleep(0.05)

    def stop_server(self):
        if self.server:
            self.server.terminate()
            self.server.wait(timeout=10)
            self.server = None

    def api(self, method, path, body=None):
        data = json.dumps(body).encode() if body is not None else None
        req = urllib.request.Request(self.url + path, data=data, method=method,
                                     headers={"Authorization": f"Bearer {self.token}", "Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=5) as answer:
            return json.loads(answer.read() or b"null")

    def put(self, **record):
        kind = "countdowns" if "name" in record else "items"
        record.setdefault("created_at", STAMP)
        record.setdefault("updated_at", STAMP)
        self.api("POST", "/api/v1/sync", {"items": [], "countdowns": [], kind: [record]})


    def server_items(self):
        changes = self.api("GET", "/api/v1/sync?since=0")
        return {i["title"]: i for i in changes["items"]}, {c["name"]: c for c in changes["countdowns"]}


@needs("gnome", GJS and SERVER_BIN, "needs gjs and CHECKTHAT_SERVER_BIN")
class StoreAgainstServer(WithServer, unittest.TestCase):
    def run_store(self, scenario, url=None):
        env = {**os.environ, "TZ": "Europe/Prague", "LANG": "C.UTF-8", "LC_ALL": "C.UTF-8", "CHECKTHAT_URL": url or self.url,
               "CHECKTHAT_TOKEN": self.token, "CHECKTHAT_DATA": str(self.data)}
        result = subprocess.run([GJS, "-m", str(DESKTOP / "tests/gnome_store.js"), str(self.ext), scenario],
                                env=env, capture_output=True, text=True, timeout=60)
        self.assertEqual(result.returncode, 0, result.stderr)
        return json.loads(result.stdout.strip().splitlines()[-1])

    def test_adds_ticks_and_shows_what_the_server_has(self):
        today = date.today().isoformat()
        self.put(id="11111111-1111-4111-8111-111111111111", title="Na serveru", start=today, all_day=True)
        shown = self.run_store("basic")
        self.assertEqual(shown["outbox"], 0, shown)
        self.assertFalse(shown["offline"])
        self.assertIsNotNone(shown["lastSync"])
        titles = [row["title"] for row in shown["rows"]]
        self.assertIn("Z GNOME", titles)
        self.assertNotIn("Na serveru", titles)  # ticked off
        self.assertEqual([c["name"] for c in shown["countdowns"]], ["Babička"])
        items, countdowns = self.server_items()
        self.assertIsNotNone(items["Na serveru"]["done_at"])
        self.assertEqual(items["Z GNOME"]["reminders"], [{"kind": "before", "minutes": 15}])
        self.assertEqual(items["Z GNOME"]["tz"], "Europe/Prague")
        self.assertEqual(countdowns["Babička"]["date"], "1950-03-05")
        self.assertEqual(len(countdowns["Babička"]["reminders"]), 2)
        # The local copy is one JSON file, readable only by the user
        files = list(self.data.glob("*.json"))
        self.assertEqual(len(files), 1)
        self.assertEqual(oct(files[0].stat().st_mode & 0o777), "0o600")
        self.assertEqual(json.loads(files[0].read_text())["server"], self.url)

    def test_edits_and_deletes(self):
        self.put(id="22222222-2222-4222-8222-222222222222", title="Na serveru", start=None)
        self.put(id="33333333-3333-4333-8333-333333333333", name="Svatba", date="2000-06-20", year_known=False,
                 kind="other", reminders=[])
        shown = self.run_store("edit")
        self.assertEqual(shown["folded"], {"nodate": True})
        # The folded group keeps only its stand-in row
        self.assertEqual([(r["group"], r["placeholder"]) for r in shown["rows"]], [("nodate", True)])
        items, countdowns = self.server_items()
        self.assertIn("Přejmenováno", items)
        self.assertEqual(items["Přejmenováno"]["notes"], "popisek")
        self.assertIsNotNone(countdowns["Svatba"]["deleted_at"])

    def test_a_tick_and_a_delete_are_taken_back(self):
        self.put(id="22222222-2222-4222-8222-222222222222", title="Na serveru", start=None)
        self.put(id="22222222-2222-4222-8222-222222222223", title="Druhá", start=None)
        shown = self.run_store("undo")
        self.assertEqual([t for t in shown["texts"] if t], ["Smazáno: Druhá"])
        self.assertEqual(shown["texts"][-1], "")
        # Ticked, it stays until it leaves or is taken back
        self.assertEqual(shown["ticked"], ["Druhá false", "Na serveru true"])
        self.assertEqual(shown["back"], ["Druhá false", "Na serveru false"])
        self.assertEqual(shown["left"], ["Na serveru"])
        self.assertTrue(shown["sync"].startswith("Synchronizováno "), shown["sync"])
        items, _ = self.server_items()
        self.assertIsNone(items["Na serveru"]["done_at"])
        self.assertIsNone(items["Druhá"]["deleted_at"])

    def test_background_calendars(self):
        shown = self.run_store("calendars")
        # Added; the same name refused; named after the file; not a calendar; ordered; hidden; deleted
        self.assertEqual(shown["seen"], [None, "name", None, "source", None, None, None], shown)
        self.assertEqual(shown["added"], ["První true", "zkoušky & co true"])
        self.assertEqual(shown["changed"], ["zkoušky & co true", "První false"])
        self.assertEqual(shown["left"], ["První false"])
        self.assertEqual(shown["titles"], [])

    def test_works_offline_and_sends_later(self):
        self.stop_server()
        shown = self.run_store("offline")
        self.assertTrue(shown["offline"])
        self.assertEqual(shown["outbox"], 1)
        self.assertEqual(shown["status"], "Server není dostupný · Neodeslané změny: 1")
        self.assertIn("Bez spojení", [row["title"] for row in shown["rows"]])
        # Next start, with the server back: the waiting item goes up
        self.start_server()
        shown = self.run_store("show")
        self.assertEqual(shown["outbox"], 0)
        self.assertFalse(shown["offline"])
        self.assertIn("Bez spojení", self.server_items()[0])

    def test_a_server_error_is_shown(self):
        self.token = "wrong"
        shown = self.run_store("show")
        self.assertFalse(shown["offline"])
        self.assertTrue(shown["error"].startswith("Chyba serveru: 401"), shown["error"])


SHELL_READY = (shutil.which("gnome-shell") and shutil.which("dbus-run-session") and shutil.which("gnome-extensions")
               and Path("/run/dbus/system_bus_socket").exists())


@needs("gnome", SHELL_READY and SERVER_BIN, "needs GNOME Shell 46+, a system bus and CHECKTHAT_SERVER_BIN")
class InGnomeShell(WithServer, unittest.TestCase):
    """The extension inside a real, headless GNOME Shell (tests/gnome-shell): installed as
    checkthat-setup installs it, driven by a probe extension. Screenshots of the menu go
    to CHECKTHAT_SHOTS when set (CI keeps them)."""

    def seed(self):
        today = date.today()
        day = lambda n: (today + timedelta(days=n)).isoformat()
        offset = datetime.now().astimezone().strftime("%z")
        offset = offset[:3] + ":" + offset[3:]
        self.put(id="10000000-0000-4000-8000-000000000001", title="Return the library books", start=day(-3), all_day=True)
        self.put(id="10000000-0000-4000-8000-000000000002", title="Project meeting", notes="room B-201",
                 start=f"{day(0)}T23:30:00{offset}")
        self.put(id="10000000-0000-4000-8000-000000000003", title="Statics exam", start=f"{day(1)}T09:00:00{offset}")
        self.put(id="10000000-0000-4000-8000-000000000004", title="Hand in the lab report", start=day(4), all_day=True)
        self.put(id="10000000-0000-4000-8000-000000000005", title="Buy a present", start=None)
        self.put(id="20000000-0000-4000-8000-000000000001", name="Grandma", date="1950-" + (today + timedelta(days=2)).strftime("%m-%d"),
                 year_known=True, kind="birthday", reminders=[])
        # A background calendar with one event later today
        stamp = (today + timedelta(days=1)).strftime("%Y%m%d")
        ics = ("BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//test//EN\r\nBEGIN:VEVENT\r\nUID:a1\r\nDTSTAMP:20261101T000000Z\r\n"
               f"DTSTART;VALUE=DATE:{stamp}\r\nSUMMARY:Physics lecture\r\nLOCATION:Hall K-120\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n")
        boundary = "checkthat-test"
        body = (f"--{boundary}\r\nContent-Disposition: form-data; name=\"name\"\r\n\r\nTimetable\r\n"
                f"--{boundary}\r\nContent-Disposition: form-data; name=\"color\"\r\n\r\n#2fa39a\r\n"
                f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"timetable.ics\"\r\n"
                f"Content-Type: text/calendar\r\n\r\n{ics}\r\n--{boundary}--\r\n").encode()
        req = urllib.request.Request(self.url + "/api/v1/calendars", data=body, method="POST",
                                     headers={"Authorization": f"Bearer {self.token}",
                                              "Content-Type": f"multipart/form-data; boundary={boundary}"})
        urllib.request.urlopen(req, timeout=5).read()
        # One to add in the widget
        self.ics_file = Path(self.tmp.name) / "zkousky.ics"
        self.ics_file.write_text(ics.replace("BEGIN:VEVENT", "X-WR-CALNAME:Zimní zkoušky\r\nBEGIN:VEVENT").replace("UID:a1", "UID:z1")
                                 .replace("Physics lecture", "Algebra exam"), newline="")

    def test_the_extension_in_gnome_shell(self):
        self.seed()
        scratch = Path(self.tmp.name) / "shell"
        scratch.mkdir()
        env = {**os.environ, "CHECKTHAT_URL": self.url, "CHECKTHAT_TOKEN": self.token, "LANG": "C.UTF-8", "CHECKTHAT_ICS": str(self.ics_file),
               "TZ": os.environ.get("TZ", "Europe/Prague")}
        shots = os.environ.get("CHECKTHAT_SHOTS")
        if shots:
            Path(shots).mkdir(parents=True, exist_ok=True)
            env["CHECKTHAT_SHOTS"] = str(Path(shots).resolve())
        result = subprocess.run(["sh", str(DESKTOP / "tests/gnome-shell/run.sh"), str(self.ext.parents[1]), str(scratch)],
                                env=env, capture_output=True, text=True, timeout=240)
        log = result.stdout
        problems = [line for line in log.splitlines()
                    if "PROBE ERROR" in line or "JS ERROR" in line or ("checkthat" in line.lower() and "warning" in line.lower())]
        self.assertEqual(problems, [], log[-4000:] + result.stderr[-2000:])
        found = [line.split("PROBE RESULT ", 1)[1] for line in log.splitlines() if "PROBE RESULT " in line]
        self.assertTrue(found, log[-4000:] + result.stderr[-2000:])
        seen = json.loads(found[0])
        self.assertIn("CheckThat", seen["prefs"])  # the settings window opened

        # Overdue 1 + today 1 in the top bar; the event isn't counted
        self.assertEqual(seen["badge"], "2")
        self.assertEqual(seen["groups"][:2], ["overdue", "today"])
        self.assertIn("Physics lecture", seen["rows"])
        self.assertIn("From GNOME Shell", seen["afterAdd"])
        self.assertEqual(seen["outboxAfterAdd"], 0)
        self.assertEqual(seen["ticked"], "Return the library books")
        self.assertIn("Return the library books", seen["whileWaiting"])
        self.assertTrue(seen["underTheMouse"])
        self.assertNotIn("Return the library books", seen["afterTick"])
        self.assertEqual(seen["badgeAfterTick"], "1")
        self.assertFalse(seen["pageAfterTick"])
        self.assertTrue(seen["rowOpens"])
        self.assertTrue(seen["escBack"])
        self.assertTrue(seen["undone"].startswith("Smazáno: "), seen["undone"])
        self.assertIn("Buy a present", seen["afterUndo"])
        self.assertEqual(seen["recognized"], "Zítra 18:00")
        self.assertTrue(seen["endBeforeStart"])
        self.assertTrue(seen["repeatWhole"])
        self.assertTrue(seen["escFromRepeat"])
        self.assertEqual(seen["repeat"], "Týdně")
        self.assertEqual(seen["taskRange"], ["short", "short", True])
        self.assertTrue(seen["escToSettings"])
        self.assertEqual(seen["settings"][-1], "Server · Jazyk · Vzhled")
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
        # The calendar's open day: its name in the field, a time alone belongs to it, ticked and back
        self.assertTrue(seen["dayHint"].startswith("Přidat na "), seen["dayHint"])
        self.assertIn("Do dne 9:00", seen["day"])
        # (ticked, it stays in its place)
        self.assertEqual([row.startswith("Do dne") for row in seen["dayTicked"]], [row.startswith("Do dne") for row in seen["day"]])
        self.assertEqual(seen["dayReopened"], seen["day"])
        self.assertTrue(seen["monthAfterEsc"])
        self.assertEqual(seen["weeks"], {"opens": 0, "between": True, "wheel": [3, True], "touchpad": [4, True], "shown": 5, "sameHeight": True,
                                         "stays": 4, "title": [0, True]})
        self.assertAlmostEqual(seen["weekHeld"], 4.2, places=3)  # (120 px of weeks 100 px high, from the third)
        self.assertEqual(seen["openDay"], {"scrolled": 1, "open": True, "other": True, "text": "Rozepsaný", "one": 1, "hint": True,
                                           "sameCloses": True, "comesUp": True, "pulled": True, "tab": 0})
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
        self.assertEqual([seen["menuWhilePicking"], seen["menuAfterPicking"]], [False, True])
        self.assertEqual(seen["asked"]["title"], "Vybrat soubor .ics")
        self.assertIn("*.ics", seen["asked"]["filters"])
        self.assertTrue(seen["handleKeepsFocus"])
        self.assertTrue(seen["escFromQuestion"])
        self.assertEqual(seen["escToCalendars"], 2)
        self.assertEqual(list(seen["folded"].values()), [True])
        self.assertEqual(seen["countdowns"], ["Grandma 2"])
        self.assertEqual(seen["panel"], {"outside": 0, "between": True, "whole": True, "unsaved": True, "back": True, "cut": []})
        ring = seen["motion"].pop("ring")
        self.assertTrue(0 < ring < 1, ring)
        self.assertEqual(seen["motion"], {"waiting": ["M1", "M3"], "leaving": True, "settledAfter": True, "rests": True,
                                          "middle": True, "settled": True, "left": ["M2", "M4"], "pill": True, "pages": ["tasks 0"], "afterPages": True,
                                          "still": True})
        self.assertEqual(seen["english"], "Agenda")
        self.assertTrue(seen["shortcutOpens"])
        self.assertTrue(seen["shortcutFocus"])
        self.assertTrue(seen["shortcutAdded"])
        self.assertTrue(seen["shortcutClosesAfterAdd"])
        self.assertTrue(seen["shortcutEscCloses"])
        items, _ = self.server_items()
        self.assertIsNotNone(items["Return the library books"]["done_at"])
        self.assertIn("From GNOME Shell", items)
        self.assertIsNone(items["Buy a present"]["done_at"])
        rehearsal = items["Rehearsal"]
        self.assertEqual((rehearsal["start"][11:16], rehearsal["end"][11:16], rehearsal["rrule"]), ("18:00", "20:30", "FREQ=WEEKLY"))
        self.assertIn("From the shortcut", items)


if __name__ == "__main__":
    unittest.main()
