"""The Plasma widget against a real CheckThat server, off screen.

Needs PySide6 (pip install pyside6-essentials) and a built server:

    (cd server && go build -o /tmp/checkthat .)
    CHECKTHAT_SERVER_BIN=/tmp/checkthat python3 -m unittest discover -s desktop/tests
"""

import json
import os
import socket
import subprocess
import sys
import tempfile
import time
import unittest
import urllib.parse
import urllib.request
from datetime import date, datetime, time as dtime, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from required import needs  # noqa: E402

SERVER_BIN = os.environ.get("CHECKTHAT_SERVER_BIN")
STAMP = "2026-11-24T13:00:00Z"

try:
    from plasmoid_harness import Plasmoid
    from PySide6.QtCore import QMetaObject, QObject, QPoint, QPointF, Qt
    from PySide6.QtTest import QTest
    from PySide6.QtGui import QGuiApplication
except ImportError:
    Plasmoid = None


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@needs("plasmoid", Plasmoid and SERVER_BIN, "needs PySide6 and CHECKTHAT_SERVER_BIN")
class PlasmoidAgainstServer(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Qt keeps a widget database open for the whole process, so all tests share
        # one storage folder; each test's server has its own port, so its own copy.
        cls.storage_dir = tempfile.TemporaryDirectory()
        cls.storage = Path(cls.storage_dir.name)

    @classmethod
    def tearDownClass(cls):
        cls.storage_dir.cleanup()

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        root = Path(self.tmp.name)
        self.port = free_port()
        self.url = f"http://127.0.0.1:{self.port}"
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
        self.widgets = []

    def tearDown(self):
        for widget in self.widgets:
            widget.close()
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

    def call_api(self, method, path, body=None):
        data = json.dumps(body).encode() if body is not None else None
        req = urllib.request.Request(self.url + path, data=data, method=method,
                                     headers={"Authorization": f"Bearer {self.token}", "Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=5) as resp:
            return json.load(resp)

    def push(self, *items):
        self.call_api("POST", "/api/v1/sync", {"items": [{"created_at": STAMP, "updated_at": STAMP, **i} for i in items]})

    def on_server(self):
        return {i["id"]: i for i in self.call_api("GET", "/api/v1/sync")["items"]}

    def widget(self, **settings):
        widget = Plasmoid(server_url=self.url, token=self.token, storage=self.storage, **settings)
        self.widgets.append(widget)
        return widget

    def titles(self, widget):
        return [row["title"] for row in widget.rows()]

    def assertNoWarnings(self, widget):
        self.assertEqual(widget.warnings, [])

    def test_shows_the_open_items_by_group(self):
        today = date.today()
        self.push(
            {"id": "late", "title": "Vyzvednout balík", "start": (today - timedelta(days=2)).isoformat(), "all_day": True},
            {"id": "soon", "title": "Zubař", "start": (today + timedelta(days=1)).isoformat(), "all_day": True},
            {"id": "range", "title": "Prázdniny", "notes": "chata", "all_day": True,
             "start": (today + timedelta(days=5)).isoformat(), "end": (today + timedelta(days=8)).isoformat()},
            {"id": "undated", "title": "Hodiny klavíru"},
            {"id": "done", "title": "Hotovo", "done_at": STAMP},
        )
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 4))
        rows = {row["taskId"]: row for row in widget.rows()}
        self.assertEqual([row["group"] for row in widget.rows()], ["overdue", "tomorrow", "week", "nodate"])
        late = today - timedelta(days=2)
        self.assertEqual((rows["late"]["date"], rows["late"]["tone"]), (f"{late.day}. {late.month}.", "overdue"))
        self.assertEqual(rows["soon"]["date"], "Zítra")
        self.assertIn(" – ", rows["range"]["date"])
        self.assertEqual(rows["range"]["note"], "chata")
        self.assertEqual(widget.get(widget.store, "dueCount"), 1)
        self.assertNoWarnings(widget)

    def test_a_group_folds_away_and_stays_folded(self):
        self.push({"id": "a", "title": "A"}, {"id": "b", "title": "B", "start": date.today().isoformat(), "all_day": True})
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 2))
        widget.call(widget.store, "toggleGroup", "nodate")
        self.assertTrue(widget.wait(lambda: [r["title"] for r in widget.rows()] == ["B"]))
        widget.close()
        self.widgets.remove(widget)
        again = self.widget()
        self.assertTrue(again.wait(lambda: [r["title"] for r in again.rows()] == ["B"]))
        again.call(again.store, "toggleGroup", "nodate")
        self.assertTrue(again.wait(lambda: len(again.rows()) == 2))
        self.assertNoWarnings(again)

    def test_adding_from_the_field_reaches_the_server(self):
        widget = self.widget()
        bar = widget.find("quickAdd")
        widget.find("quickAddField").setProperty("text", "Konzultace projekt")
        day = (date.today() + timedelta(days=3)).isoformat()
        widget.call(bar, "openForm")
        widget.process(0.1)
        dialog = widget.find("taskDialog")
        widget.call(dialog, "setDay", "start", day)
        widget.call(dialog, "setMinutes", "start", 14 * 60)
        widget.call(dialog, "unfold", "reminding", None)
        widget.process(0.1)
        option = next(i for i in self.items(widget.find("reminderChoices")) if i.property("text") == "15 min předem")
        QMetaObject.invokeMethod(option, "click")
        QMetaObject.invokeMethod(widget.find("taskSave"), "clicked")
        self.assertEqual(widget.find("quickAddField").property("text"), "")
        self.assertIn("Konzultace projekt", self.titles(widget))  # shown at once
        self.assertTrue(widget.wait(lambda: any(i["title"] == "Konzultace projekt" for i in self.on_server().values())))
        item = next(i for i in self.on_server().values() if i["title"] == "Konzultace projekt")
        self.assertTrue(item["start"].startswith(day + "T14:00:00"))
        self.assertEqual(item["reminders"], [{"kind": "before", "minutes": 15}])
        self.assertTrue(widget.wait(lambda: widget.get(widget.store, "outbox") == []))
        self.assertNoWarnings(widget)

    def test_ticking_an_item_completes_it_on_the_server(self):
        self.push({"id": "a", "title": "A"}, {"id": "b", "title": "B"})
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 2))
        widget.call(widget.store, "complete", "a", False)
        self.assertEqual([r["done"] for r in widget.rows()], [True, False])  # (there until it leaves)
        widget.call(widget.store, "dropTicks", None)
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["B"]))
        self.assertTrue(widget.wait(lambda: self.on_server()["a"]["done_at"] is not None))
        self.assertNoWarnings(widget)

    def test_works_offline_and_catches_up(self):
        self.push({"id": "a", "title": "A"})
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 1))
        self.stop_server()
        widget.call(widget.store, "add", {"title": "Bez spojení", "start": None, "all_day": False, "reminders": []})
        widget.call(widget.store, "complete", "a", False)
        widget.call(widget.store, "dropTicks", None)
        self.assertTrue(widget.wait(lambda: widget.get(widget.store, "offline") is True))
        self.assertEqual(self.titles(widget), ["Bez spojení"])
        self.assertEqual(len(widget.get(widget.store, "outbox")), 2)
        self.assertIn("2", widget.get(widget.store, "statusText"))

        # A restart while offline keeps all of it
        widget.close()
        self.widgets.remove(widget)
        again = self.widget()
        self.assertTrue(again.wait(lambda: self.titles(again) == ["Bez spojení"], seconds=2))
        self.assertEqual(len(again.get(again.store, "outbox")), 2)

        self.start_server()
        again.call(again.store, "refresh")
        self.assertTrue(again.wait(lambda: again.get(again.store, "offline") is False and again.get(again.store, "outbox") == []))
        server = self.on_server()
        self.assertIsNotNone(server["a"]["done_at"])
        self.assertTrue(any(i["title"] == "Bez spojení" for i in server.values()))
        self.assertNoWarnings(again)

    def test_an_item_the_server_refuses_is_dropped_with_a_note(self):
        widget = self.widget()
        widget.call(widget.store, "add", {"title": "Dobrá"})
        widget.call(widget.store, "add", {"title": "Špatná", "reminders": [{"kind": "before", "minutes": -5}]})
        self.assertTrue(widget.wait(lambda: widget.get(widget.store, "outbox") == [] and not widget.get(widget.store, "busy")))
        self.assertEqual(self.titles(widget), ["Dobrá"])
        self.assertIn("Špatná", widget.get(widget.store, "statusText"))
        self.assertEqual([i["title"] for i in self.on_server().values()], ["Dobrá"])

    def test_a_server_that_went_back_is_downloaded_again(self):
        self.push({"id": "a", "title": "A"})
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 1))
        cache = widget.get(widget.store, "cache")
        cache["rev"] = 999  # as if the server had been restored from an older copy
        widget.store.setProperty("cache", cache)
        self.push({"id": "b", "title": "B"})
        widget.call(widget.store, "refresh")
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["A", "B"]))

    def test_a_new_task_from_its_text_and_the_form(self):
        widget = self.widget()
        field = widget.find("quickAddField")
        # The day and time are read from the text; what is left is the title
        field.setProperty("text", "Porada zítra 9:00")
        self.assertEqual(widget.find("recognizedLabel").property("text"), "Zítra 9:00")
        widget.call(widget.find("quickAdd"), "submit")
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Porada"]))
        self.assertEqual(widget.rows()[0]["date"], "Zítra 9:00")

        # The form opens with the same text, and exists only while open
        with self.assertRaises(LookupError):
            widget.find("taskDialog")
        field.setProperty("text", "Rehearsal zítra 18:00")
        widget.call(widget.find("quickAdd"), "openForm")
        widget.process(0.2)
        dialog = widget.find("taskDialog")
        self.assertTrue(dialog.property("visible"))
        self.assertEqual(widget.find("taskStartRow").property("minutes"), 18 * 60)
        # What there is to pick unfolds in the panel, one at a time
        for what, name, prefix, count in (("typing", "timeChoices", "time-", 8), ("reminding", "reminderChoices", "choice-", 7)):
            widget.call(dialog, "unfold", what, "start")
            widget.process(0.2)
            self.assertEqual(len([i for i in self.items(widget.find(name)) if i.objectName().startswith(prefix)]), count, name)
        self.assertEqual(dialog.property("typing"), "")
        QTest.keyClick(widget.window, Qt.Key.Key_Escape)   # closes only the choices
        widget.process(0.1)
        self.assertTrue(dialog.property("shown"))
        self.assertFalse(dialog.property("reminding"))

        # An end before the start can't be saved
        QMetaObject.invokeMethod(widget.find("taskAddEndRow"), "clicked")
        self.assertEqual(widget.find("taskEndRow").property("minutes"), 19 * 60)
        widget.call(dialog, "setMinutes", "end", 17 * 60)
        self.assertTrue(widget.find("taskProblem").property("visible"))
        self.assertFalse(widget.find("taskSave").property("enabled"))
        widget.call(dialog, "setMinutes", "end", 20 * 60)
        widget.call(dialog, "setDay", "start", "2035-12-24")   # by hand: the text no longer moves it
        widget.find("taskTitle").setProperty("text", "Zkouška dnes 8:00")
        self.assertEqual(widget.find("taskStartRow").property("day"), "2035-12-24")

        # The repeat has its own page in the same window
        widget.call(dialog, "openRepeat")
        widget.process(0.1)
        page = widget.find("repeatPage")
        self.assertTrue(page.property("visible"))
        QMetaObject.invokeMethod(self.item_named(page, "repeat-WEEKLY"), "click")
        QMetaObject.invokeMethod(self.item_named(page, "weekday-2"), "clicked")
        widget.call(page, "setEnd", "count")
        QMetaObject.invokeMethod(widget.find("repeatApply"), "clicked")
        widget.process(0.1)
        self.assertFalse(page.property("visible"))
        self.assertEqual(widget.find("taskRepeatRow").property("value"), "Týdně · po, st · ještě 10×")
        widget.find("taskNotes").setProperty("text", "s notami")
        widget.call(dialog, "accept")
        self.assertTrue(widget.wait(lambda: any(i["title"] == "Zkouška" for i in self.on_server().values())))
        saved = next(i for i in self.on_server().values() if i["title"] == "Zkouška")
        self.assertEqual((saved["start"][:16], saved["end"][:16]), ("2035-12-24T18:00", "2035-12-24T20:00"))
        self.assertEqual((saved["rrule"], saved["notes"]), ("FREQ=WEEKLY;BYDAY=MO,WE;COUNT=10", "s notami"))
        self.assertEqual(field.property("text"), "")
        self.assertNoWarnings(widget)

    def test_a_click_in_the_form_does_not_reach_the_list_under_it(self):
        self.push(*[{"id": f"r{i}", "title": f"R{i}"} for i in range(12)])
        widget = self.widget(size=(500, 900))
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 12))
        widget.call(widget.find("quickAdd"), "openForm")
        widget.process(0.3)
        for name in ("taskAddEndRow", "taskRepeatRow", "taskReminderRow"):   # off without a date
            row = widget.find(name)
            QTest.mouseClick(widget.window, Qt.MouseButton.LeftButton, Qt.KeyboardModifier.NoModifier,
                             row.mapToScene(QPointF(row.width() / 2, row.height() / 2)).toPoint())
            widget.process(0.05)
            self.assertEqual(len(widget.window.findChildren(QObject, "taskDialog")), 1, name)
            self.assertTrue(widget.find("taskDialog").property("visible"), name)
        self.assertNoWarnings(widget)

    def test_closing_the_form_of_a_new_task_keeps_the_text(self):
        widget = self.widget()
        field = widget.find("quickAddField")
        field.setProperty("text", "Nákup")
        widget.call(widget.find("quickAdd"), "openForm")
        widget.process(0.2)
        widget.find("taskTitle").setProperty("text", "Jinak")
        QTest.keyClick(widget.window, Qt.Key.Key_Escape)
        self.assertTrue(widget.wait(lambda: widget.window.findChild(QObject, "taskDialog") is None))
        self.assertEqual(field.property("text"), "Nákup")
        self.assertEqual(self.on_server(), {})
        self.assertNoWarnings(widget)

    def items(self, item):
        found = [item]
        for child in item.childItems():
            found += self.items(child)
        return found

    def outside(self, image, clear):
        """How many of the pixels that are clear around the card are not in this picture (but for the smoothing of its edge)"""
        return sum(1 for x, y in clear if image.pixelColor(x, y).alpha() > 12)

    def test_a_panel_stays_inside_the_card(self):
        today = date.today().isoformat()
        self.push({"id": "a", "title": "A", "start": today, "all_day": True})
        for size in ((380, 560), (234, 300)):
            for name in ("day", "task"):
                with self.subTest(size=size, name=name):
                    widget = self.widget(size=size, view="calendar" if name == "day" else "tasks")
                    self.assertTrue(widget.wait(lambda: len(widget.rows()) == 1))
                    widget.process(0.3)
                    view, before = widget.find("fullView"), widget.window.grabWindow()
                    w, h = before.width(), before.height()
                    clear = [(x, y) for x in [*range(20), *range(w - 20, w)] for y in [*range(20), *range(h - 20, h)]
                             if before.pixelColor(x, y).alpha() == 0]
                    self.assertGreater(len(clear), 40)
                    if name == "day":
                        view.setProperty("openDay", today)
                        panel = widget.find("dayPanel")
                        QMetaObject.invokeMethod(panel, "takeFocus")
                    else:
                        widget.call(view, "openTask", "a")
                        panel = widget.find("taskDialog")
                    talls = []
                    for _ in range(40):
                        self.assertEqual(self.outside(widget.window.grabWindow(), clear), 0, talls[-3:])
                        talls.append(panel.property("tall"))
                        widget.process(0.01)
                    self.assertTrue(widget.wait(lambda: panel.property("open")))
                    self.assertEqual(talls, sorted(talls))
                    self.assertTrue(any(0 < tall < talls[-1] for tall in talls), talls)
                    # An open day leaves the calendar in view. Another panel covers a small card wholly, a larger one at most to 94 %
                    if name == "day":
                        self.assertLess(panel.property("tall"), h * 0.75)
                    else:
                        self.assertEqual(panel.property("tall"), h) if h < 400 else self.assertLessEqual(panel.property("tall"), round(h * 0.94))
                    self.picture(widget, f"panel-{name}-{w}")
                    QTest.keyClick(widget.window, Qt.Key.Key_Escape)
                    for _ in range(30):
                        self.assertEqual(self.outside(widget.window.grabWindow(), clear), 0)
                        widget.process(0.01)
                    self.assertTrue(widget.wait(lambda: widget.window.findChild(QObject, "taskDialog") is None
                                                and widget.find("dayPanel").property("shownDay") == ""))
                    self.assertNoWarnings(widget)

    def picture(self, widget, name):
        self.shot(widget, name, widget.window.height())

    def test_a_panel_over_an_open_day(self):
        today = date.today().isoformat()
        self.push({"id": "a", "title": "A", "start": today, "all_day": True})
        widget = self.widget(view="calendar", size=(380, 700))
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 1))
        self.open_day(widget, today)
        field = self.item_named(widget.find("dayAdd"), "quickAddField")
        field.setProperty("text", "Rozepsané")
        row = self.row(widget, "a", "dayList")
        row.forceActiveFocus()
        QTest.keyClick(widget.window, Qt.Key.Key_Return)
        self.assertTrue(widget.wait(lambda: widget.find("taskDialog").property("open")))
        self.assertFalse(widget.find("dayPanel").property("enabled"))
        # Tab stays in the panel
        dialog = widget.find("taskDialog")
        for _ in range(25):
            QTest.keyClick(widget.window, Qt.Key.Key_Tab)
            at = widget.window.activeFocusItem()
            while at is not None and at.objectName() != "taskDialog":
                at = at.parentItem()
            self.assertIsNotNone(at)
        # Something not saved: a click above the panel doesn't close it, the cross does
        above = QPointF(190, 10).toPoint()
        widget.find("taskTitle").setProperty("text", "B")
        QTest.mouseClick(widget.window, Qt.MouseButton.LeftButton, Qt.KeyboardModifier.NoModifier, above)
        widget.process(0.1)
        self.assertTrue(dialog.property("shown"))
        widget.find("taskTitle").setProperty("text", "A")
        QTest.mouseClick(widget.window, Qt.MouseButton.LeftButton, Qt.KeyboardModifier.NoModifier, above)
        self.assertTrue(widget.wait(lambda: widget.window.findChild(QObject, "taskDialog") is None))
        # The day is as it was, the keyboard on the row
        self.assertEqual(widget.find("dayPanel").property("shownDay"), today)
        self.assertEqual(field.property("text"), "Rozepsané")
        self.assertEqual(widget.window.activeFocusItem().objectName(), "taskRow-a")
        QTest.keyClick(widget.window, Qt.Key.Key_Escape)
        self.assertTrue(widget.wait(lambda: widget.find("dayPanel").property("shownDay") == ""))
        self.assertNoWarnings(widget)

    def test_the_buttons_of_a_panel_hold_their_texts_in_every_language(self):
        day = date.today().isoformat()
        stacked = set()
        for language in sorted(p.stem for p in (Path(__file__).resolve().parents[2] / "shared/i18n").glob("??.json")):
            widget = self.widget(language=language, size=(234, 300))
            view = widget.find("fullView")
            widget.call(view, "showEvent", {"title": "Physics lecture", "label": "Timetable", "color": "#2fa39a", "when": day, "location": "",
                                            "repeat": "", "notes": "", "calendarId": "c"}, "")
            widget.process(0.1)
            buttons = [widget.find(name) for name in ("hideCalendar", "createTask")]
            for button in buttons:
                self.assertGreaterEqual(button.property("width") + 0.5, button.property("implicitWidth"), (language, button.property("text")))
                self.assertLessEqual(button.mapToScene(QPointF(button.width(), 0)).x(), 234)
            if buttons[0].property("y") != buttons[1].property("y"):
                stacked.add(language)
            widget.close()
            self.widgets.remove(widget)
        self.assertIn("cs", stacked)

    def row(self, widget, id, list="taskList"):
        return self.item_named(widget.find(list), "taskRow-" + id)

    def test_a_ticked_row_waits_and_leaves(self):
        today = date.today().isoformat()
        self.push({"id": "a", "title": "Nákup"}, {"id": "b", "title": "Porada"}, {"id": "c", "title": "Zubař", "start": today, "all_day": True})
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 3))
        widget.process(0.1)
        QTest.mouseMove(widget.window, QPoint(5, 5))
        widget.call(self.row(widget, "c"), "tick")
        # (the pen is still writing: the row wasn't built anew under it)
        widget.process(0.15)
        frame = self.row(widget, "c").property("frame").toVariant()
        self.assertTrue(frame["pen"] and frame["edge"] == 1, frame)
        # Saved at once; the row, its heading and the others stay; the heading and the badge don't count it
        self.assertTrue(widget.wait(lambda: self.on_server()["c"]["done_at"] is not None))
        self.assertEqual(self.titles(widget), ["Zubař", "Nákup", "Porada"])
        self.assertEqual(widget.get(widget.store, "dueCount"), 0)
        self.assertFalse(widget.find("undoBar").property("visible"))
        self.assertTrue(widget.wait(lambda: self.item_named(self.row(widget, "c"), "strike").property("width") > 20))
        left = lambda id: self.item_named(self.row(widget, id), "tickPicture").property("rest")
        self.assertTrue(widget.wait(lambda: left("c") < 0.75))
        self.shot(widget, "ticked-waiting", height=660)
        # One more: all of them have the whole time again, and leave together
        widget.call(self.row(widget, "b"), "tick")
        self.assertTrue(widget.wait(lambda: left("c") > 0.95, seconds=1))
        ticked = time.monotonic()
        # Taken back by its box: that one stays
        widget.call(self.row(widget, "a"), "tick")
        widget.process(0.1)
        widget.call(self.row(widget, "a"), "tick")
        self.assertEqual([r["done"] for r in widget.rows()], [True, False, True])
        widget.process(4.5 - (time.monotonic() - ticked))
        self.assertEqual(len(widget.rows()), 3)
        self.assertTrue(widget.wait(lambda: self.row(widget, "b").property("away") > 0, seconds=2))
        self.assertGreaterEqual(time.monotonic() - ticked, 5)
        self.shot(widget, "ticked-leaving", height=660)
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Nákup"], seconds=1))
        self.assertTrue(self.on_server()["a"]["done_at"] is None)
        self.assertEqual(widget.get(widget.store, "ticks"), [])
        self.assertNoWarnings(widget)

    def test_a_ticked_row_stays_under_the_mouse_and_goes_with_the_page(self):
        self.push({"id": "a", "title": "Nákup"}, {"id": "b", "title": "Porada"})
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 2))
        widget.process(0.1)
        box = self.item_named(self.row(widget, "a"), "check")
        QTest.mouseMove(widget.window, box.mapToScene(QPointF(10, 10)).toPoint())
        self.click_item(widget, box)
        self.assertTrue(widget.rows()[0]["done"])
        widget.process(6)
        self.assertEqual(len(widget.rows()), 2)
        QTest.mouseMove(widget.window, QPoint(5, 5))
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Porada"], seconds=1))
        widget.call(self.row(widget, "b"), "tick")
        widget.config.insert("view", "countdowns")
        self.assertTrue(widget.wait(lambda: widget.rows() == [], seconds=1))
        self.assertNoWarnings(widget)

    def test_a_repeating_item_shows_its_next_date_while_it_waits(self):
        today, tomorrow = (date.today() + timedelta(days=n) for n in (0, 1))
        self.push({"id": "r", "title": "Trénink", "start": today.isoformat(), "all_day": True, "rrule": "FREQ=DAILY"})
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 1))
        widget.call(self.row(widget, "r"), "tick")
        self.assertEqual([(r["group"], r["done"]) for r in widget.rows()], [("today", True), ("tomorrow", False)])
        self.assertEqual(widget.rows()[0]["date"], "Další termín: Zítra")
        self.shot(widget, "ticked-repeating", height=660)
        self.assertTrue(widget.wait(lambda: self.on_server()["r"]["start"] == tomorrow.isoformat()))
        widget.call(widget.store, "untick", "r@" + today.isoformat(), "r")
        self.assertEqual([(r["group"], r["done"]) for r in widget.rows()], [("today", False)])
        self.assertTrue(widget.wait(lambda: self.on_server()["r"]["start"] == today.isoformat()))
        self.assertNoWarnings(widget)

    def test_a_tick_changed_elsewhere_is_not_taken_back(self):
        self.push({"id": "a", "title": "Nákup"})
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 1))
        widget.call(self.row(widget, "a"), "tick")
        self.assertTrue(widget.wait(lambda: widget.get(widget.store, "outbox") == []))
        self.push({"id": "a", "title": "Jinak", "done_at": date.today().isoformat() + "T10:00:00Z", "updated_at": "2099-01-01T00:00:00Z"})
        widget.call(widget.store, "refresh")
        self.assertTrue(widget.wait(lambda: widget.get(widget.store, "cache")["items"]["a"]["title"] == "Jinak"))
        self.assertEqual(self.titles(widget), ["Nákup"])  # (the waiting row doesn't change)
        widget.call(widget.store, "untick", "a", "a")
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Jinak"]))

    def test_with_animations_switched_off_the_ring_goes_by_seconds(self):
        self.push({"id": "a", "title": "Nákup"}, {"id": "b", "title": "Porada"})
        widget = self.widget(still=True)
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 2))
        QTest.mouseMove(widget.window, QPoint(5, 5))
        widget.call(self.row(widget, "a"), "tick")
        picture = lambda: self.item_named(self.row(widget, "a"), "tickPicture")
        self.assertEqual(self.row(widget, "a").property("frame").toVariant()["grey"], 1)
        seen = set()
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Porada"] or seen.add(round(picture().property("rest"), 3)), seconds=6))
        self.assertEqual(seen - {0}, {1, 0.8, 0.6, 0.4, 0.2})
        self.assertNoWarnings(widget)

    def test_a_delete_can_be_taken_back(self):
        self.push({"id": "a", "title": "Nákup"}, {"id": "b", "title": "Porada"})
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 2))
        bar = widget.find("undoBar")
        self.assertFalse(bar.property("visible"))
        widget.call(widget.store, "deleteItem", "b")
        self.assertTrue(widget.wait(lambda: self.on_server()["b"]["deleted_at"] is not None))
        self.assertEqual(bar.property("label"), "Smazáno: Porada")
        QMetaObject.invokeMethod(widget.find("undoButton"), "clicked")
        self.assertTrue(widget.wait(lambda: self.on_server()["b"]["deleted_at"] is None))
        self.assertTrue(widget.wait(lambda: not bar.property("visible")))
        self.assertNoWarnings(widget)

    def test_the_settings_open_inside_the_widget(self):
        widget = self.widget()
        page = widget.find("settingsPage")
        self.assertFalse(page.property("visible"))
        QMetaObject.invokeMethod(widget.find("settingsButton"), "clicked")
        self.assertTrue(page.property("visible"))
        self.assertTrue(widget.wait(lambda: not widget.find("quickAdd").property("visible")))  # (slid away)
        self.assertEqual(widget.find("moreSettingsRow").property("sub"), "Server · Jazyk · Vzhled")
        QTest.keyClick(widget.window, Qt.Key.Key_Escape)
        self.assertTrue(widget.find("settingsButton").property("activeFocus"))
        self.assertTrue(widget.wait(lambda: not page.property("visible")))
        # Opened again on its way out: it turns round
        QMetaObject.invokeMethod(widget.find("settingsButton"), "clicked")
        widget.process(0.1)
        QTest.keyClick(widget.window, Qt.Key.Key_Escape)
        widget.process(0.06)
        QMetaObject.invokeMethod(widget.find("settingsButton"), "clicked")
        self.assertTrue(widget.wait(lambda: page.mapToScene(QPointF(0, 0)).x() < 30))
        self.assertTrue(page.property("activeFocus"))
        self.assertNoWarnings(widget)

    # ── motion ──────────────────────────────────────────────

    def places(self, widget):
        """Where each task of the list is drawn: id → (y, opacity)"""
        rows = [i for i in widget.find("taskList").property("contentItem").childItems() if i.objectName().startswith("taskRow-")]
        return {i.objectName()[8:]: (i.y(), round(i.opacity(), 2)) for i in rows}

    def settled(self, widget, ids, first, step):
        places = self.places(widget)
        return sorted(places) == sorted(ids) and all(abs(places[i][0] - first - n * step) < 1 and places[i][1] == 1 for n, i in enumerate(ids))

    def test_rows_move_only_when_something_changed_and_end_in_order(self):
        ids = [f"t{n:02}" for n in range(12)]
        self.push(*({"id": i, "title": i.upper()} for i in ids))
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(self.places(widget)) == 12))
        self.assertTrue(all(o == 1 for _, o in self.places(widget).values()))    # the first filling is just there
        widget.process(0.1)
        step = self.places(widget)["t01"][0] - self.places(widget)["t00"][0]
        first = self.places(widget)["t00"][0]
        self.assertGreater(step, 30)
        # Deleted: the row fades and the ones under it come up
        widget.call(widget.store, "deleteItem", "t03")
        self.assertTrue(widget.wait(lambda: first + 3 * step < self.places(widget)["t04"][0] < first + 4 * step))
        self.assertLess(self.places(widget)["t03"][1], 1)
        # Others deleted in the middle of it, and a change from the server
        for quick in ("t05", "t06", "t00"):
            widget.call(widget.store, "deleteItem", quick)
            widget.process(0.03)
        self.push({"id": "t99", "title": "T99"})
        widget.call(widget.store, "refresh")
        left = ["t01", "t02", "t04", "t07", "t08", "t09", "t10", "t11", "t99"]
        self.assertTrue(widget.wait(lambda: [r["taskId"] for r in widget.rows()] == left))
        self.assertTrue(widget.wait(lambda: self.settled(widget, left, first, step)))
        # Taken back in the middle: it comes to its place
        widget.call(widget.store, "deleteItem", "t02")
        widget.process(0.08)
        widget.call(widget.store, "takeBack")
        left.sort()
        self.assertTrue(widget.wait(lambda: self.settled(widget, left, first, step)))
        self.assertNoWarnings(widget)

    def test_two_hundred_tasks_and_a_folded_group(self):
        self.push(*({"id": f"n{n:03}", "title": f"Úkol {n}"} for n in range(200)))
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 200))
        widget.process(0.1)
        started = time.monotonic()
        widget.call(widget.store, "toggleGroup", "nodate")
        self.assertLess(time.monotonic() - started, 0.5)
        self.assertTrue(widget.wait(lambda: widget.rows() == [] and self.places(widget) == {}))
        started = time.monotonic()
        widget.call(widget.store, "toggleGroup", "nodate")
        self.assertLess(time.monotonic() - started, 0.5)
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 200 and self.places(widget).get("n000", (0, 0))[1] == 1))
        self.assertNoWarnings(widget)

    def test_pages_slide_and_turn_round(self):
        self.push({"id": "a", "title": "A"})
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 1))
        lists, tasks = widget.find("lists"), widget.find("taskList")
        widget.set_config("view", "countdowns")
        widget.process(0.08)
        self.assertGreater(lists.property("at"), 0)
        self.assertLess(lists.property("at"), 2)
        widget.set_config("view", "tasks")   # back before it got there
        self.assertTrue(widget.wait(lambda: lists.property("at") == 0))
        self.assertTrue(tasks.property("visible"))
        self.assertFalse(widget.find("countdownList").property("visible"))
        widget.set_config("view", "calendar")
        self.assertTrue(widget.wait(lambda: lists.property("at") == 1))
        page = widget.find("calendarPage")
        for months in (1, 1, -1):
            widget.call(page, "shift", months)
            widget.process(0.05)
        self.assertTrue(widget.wait(lambda: not page.property("moving")))
        self.assertEqual(page.property("at"), page.property("goal"))
        self.assertNoWarnings(widget)

    def test_nothing_moves_with_animations_switched_off(self):
        self.push(*({"id": i, "title": i} for i in "abc"))
        widget = self.widget(still=True)
        self.assertTrue(widget.wait(lambda: len(self.places(widget)) == 3))
        widget.process(0.1)
        top = self.places(widget)["a"][0]
        widget.call(widget.store, "deleteItem", "a")
        widget.process(0.06)
        self.assertEqual((sorted(self.places(widget)), self.places(widget)["b"]), (["b", "c"], (top, 1)))
        widget.set_config("view", "countdowns")
        widget.process(0.06)
        self.assertEqual(widget.find("lists").property("at"), 2)
        self.assertNoWarnings(widget)

    def run_of(self, widget):
        return (widget.get(widget.find("logoButton"), "logo")["run"] or {}).get("kind", "")

    def shot(self, widget, name, height=90):
        """The heading with the logo, large, into CHECKTHAT_SHOTS when set"""
        shots = os.environ.get("CHECKTHAT_SHOTS")
        if shots:
            Path(shots).mkdir(parents=True, exist_ok=True)
            widget.window.grabWindow().copy(0, 0, widget.window.width(), height).save(str(Path(shots) / f"{name}.png"))

    def test_the_logo_syncs_and_says_when(self):
        for dark in (True, False):
            with self.subTest(dark=dark):
                self.push({"id": "n", "title": "Starý"})
                widget = self.widget(dark=dark)
                logo = widget.find("logoButton")
                self.assertTrue(widget.wait(lambda: logo.property("name").startswith("Synchronizovat · Synchronizováno")))
                self.assertEqual(self.run_of(widget), "")   # a quick sync nobody asked for doesn't show
                self.shot(widget, f"logo-rest-{dark}")
                self.push({"id": "n", "title": "Nový", "updated_at": "2026-11-24T14:00:00Z"})
                self.click(widget, "logoButton")
                self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Nový"]))
                started, before = widget.get(logo, "logo")["at"], widget.get(widget.store, "finished")
                self.assertEqual(logo.property("name"), "Synchronizovat")
                self.assertEqual(self.run_of(widget), "tap")
                self.click(widget, "logoButton")              # moving: another click does nothing
                self.assertEqual(widget.get(logo, "logo")["at"], started)
                self.assertEqual(widget.get(widget.store, "finished"), before)
                for name, at in (("winding", 1500), ("full", 1980)):
                    widget.wait(lambda: time.time() * 1000 - started > at)
                    self.shot(widget, f"logo-{name}-{dark}")
                self.assertTrue(widget.wait(lambda: widget.get(logo, "logo")["run"]["answer"] > 0))
                widget.process(0.1)
                self.shot(widget, f"logo-bang-{dark}")
                widget.process(0.6)
                self.shot(widget, f"logo-tick-{dark}")
                self.assertTrue(widget.wait(lambda: self.run_of(widget) == ""))
                self.assertEqual(widget.get(logo, "wake"), -1)   # at rest nothing runs
                self.assertNoWarnings(widget)

    def test_without_a_connection_the_logo_ends_crossed_out_and_then_tells(self):
        widget = self.widget()
        logo, status = widget.find("logoButton"), widget.find("statusText")
        self.assertTrue(widget.wait(lambda: widget.get(widget.store, "finished") > 0))
        self.stop_server()
        self.click(widget, "logoButton")
        self.assertTrue(widget.wait(lambda: widget.get(widget.store, "offline")))
        self.assertEqual(status.property("text"), "")
        self.assertTrue(widget.wait(lambda: self.run_of(widget) == ""))
        self.assertTrue(widget.get(logo, "logo")["problem"])
        self.assertNotEqual(status.property("text"), "")
        self.assertIn(" · ", logo.property("name"))
        self.shot(widget, "logo-offline")
        self.start_server()
        self.click(widget, "logoButton")
        self.assertTrue(widget.wait(lambda: self.run_of(widget) == ""))
        self.assertFalse(widget.get(logo, "logo")["problem"])
        self.assertNoWarnings(widget)

    def test_with_animations_switched_off_the_logo_only_changes_to_the_tick(self):
        widget = self.widget(still=True)
        logo = widget.find("logoButton")
        self.assertTrue(widget.wait(lambda: widget.get(widget.store, "finished") > 0))
        self.click(widget, "logoButton")
        self.assertTrue(widget.wait(lambda: widget.get(logo, "logo")["run"]["answer"] >= 0))
        self.assertGreater(widget.get(logo, "wake"), 0)
        self.shot(widget, "logo-still-tick")
        self.assertTrue(widget.wait(lambda: self.run_of(widget) == ""))
        self.assertNoWarnings(widget)

    def test_everything_can_be_reached_from_the_keyboard(self):
        self.push({"id": "a", "title": "A"})
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 1))
        widget.find("tasksTab").forceActiveFocus()
        names = []
        for _ in range(8):
            QTest.keyClick(widget.window, Qt.Key.Key_Tab)
            names.append(widget.window.activeFocusItem().objectName())
            if names[-1] == "taskRow-a":
                break
        self.assertEqual([n for n in names if n], ["calendarTab", "countdownsTab", "logoButton", "settingsButton", "quickAddField", "calendarButton", "taskRow-a"])
        QTest.keyClick(widget.window, Qt.Key.Key_Return)
        widget.process(0.2)
        self.assertTrue(widget.find("taskDialog").property("visible"))
        QTest.keyClick(widget.window, Qt.Key.Key_Escape)
        self.assertTrue(widget.wait(lambda: widget.window.findChild(QObject, "taskDialog") is None))
        self.item_named(widget.window.contentItem(), "taskRow-a").forceActiveFocus()
        QTest.keyClick(widget.window, Qt.Key.Key_Space)
        self.assertTrue(widget.rows()[0]["done"])
        QTest.keyClick(widget.window, Qt.Key.Key_Space)
        self.assertFalse(widget.rows()[0]["done"])
        self.assertNoWarnings(widget)

    def test_english(self):
        self.push({"id": "a", "title": "A", "start": date.today().isoformat(), "all_day": True})
        widget = self.widget(language="en")
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 1))
        self.assertEqual(widget.rows()[0]["date"], "Today")
        self.assertEqual(widget.find("quickAddPlaceholder").property("text"), "Add a task…")

    def test_the_card_in_english_for_the_readme(self):
        """Made-up items in English; a picture of the card goes to CHECKTHAT_SHOTS when set (CI keeps it)"""
        today = date.today()
        day = lambda n: (today + timedelta(days=n)).isoformat()
        at = lambda n, h, m: datetime.combine(today + timedelta(days=n), dtime(h, m)).astimezone().isoformat()
        self.push(
            {"id": "a", "title": "Return the library books", "start": day(-3), "all_day": True},
            {"id": "b", "title": "Project meeting", "notes": "room B-201", "start": at(0, 15, 30)},
            {"id": "c", "title": "Statics exam", "start": at(1, 9, 0)},
            {"id": "d", "title": "Hand in the lab report", "start": day(4), "all_day": True},
            {"id": "e", "title": "Buy a present"},
        )
        widget = self.widget(language="en")
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 5))
        shots = os.environ.get("CHECKTHAT_SHOTS")
        if shots:
            Path(shots).mkdir(parents=True, exist_ok=True)
            widget.grab(Path(shots) / "plasma.png")
        self.assertNoWarnings(widget)

    def test_without_settings_it_asks_for_them(self):
        widget = Plasmoid(storage=self.storage)
        self.widgets.append(widget)
        self.assertFalse(widget.get(widget.store, "configured"))
        self.assertEqual(widget.rows(), [])
        self.assertNoWarnings(widget)

    def test_on_the_desktop_it_draws_its_own_card(self):
        widget = self.widget()
        card = widget.find("card")
        self.assertTrue(card.property("visible"))
        self.assertAlmostEqual(card.property("color").alphaF(), 0.85, places=2)
        widget.set_config("backgroundOpacity", 40)
        widget.process(0.1)
        self.assertAlmostEqual(card.property("color").alphaF(), 0.40, places=2)
        self.assertNoWarnings(widget)

    def test_the_card_fills_the_size_it_is_given(self):
        for size in ((240, 240), (380, 660), (900, 1400)):
            with self.subTest(size):
                widget = self.widget(size=size)
                card = widget.find("card")
                self.assertEqual((card.property("width"), card.property("height")), size)
                self.assertNoWarnings(widget)

    def test_everything_fits_the_smallest_size_in_long_languages(self):
        today = date.today()
        self.push({"id": "a", "title": "Prázdniny na chatě u jezera s celou rodinou a psem", "all_day": True,
                   "start": (today + timedelta(days=5)).isoformat(), "end": (today + timedelta(days=8)).isoformat()})
        for lang in ("de", "el", "fi"):
            with self.subTest(lang):
                widget = self.widget(language=lang, size=(240, 240))   # the grid's step above the minimum
                self.assertTrue(widget.wait(lambda: len(widget.rows()) == 1))
                left = right = 0
                for name in ("tabs", "logoButton", "settingsButton"):
                    item = widget.find(name)
                    left = item.mapToScene(QPointF(0, 0)).x()
                    self.assertGreaterEqual(left, right - 0.5, name)   # nothing over the one before
                    right = left + item.property("width")
                    self.assertLessEqual(right, 240, name)
                # A name is never cut: the one the keyboard is on scrolls into view whole
                tabs = widget.find("tabs")
                for name in ("countdownsTab", "tasksTab", "calendarTab"):
                    tab = widget.find(name)
                    self.assertGreaterEqual(tab.property("width"), tab.property("implicitWidth"), name)
                    tab.forceActiveFocus()
                    widget.process(0.05)
                    left = tab.mapToItem(tabs, QPointF(0, 0)).x()
                    self.assertGreaterEqual(left, -0.5, name)
                    self.assertLessEqual(left + tab.property("width"), tabs.property("width") + 0.5, name)
                field = widget.find("quickAdd")
                self.assertLessEqual(field.mapToScene(QPointF(0, field.property("height"))).y(), 240)
                self.assertGreater(widget.find("taskList").property("height"), 80)
                row = self.item_named(widget.window.contentItem(), "taskRow-a")
                when, texts = self.item_named(row, "date"), self.item_named(row, "texts")
                self.assertGreaterEqual(when.width(), when.property("implicitWidth"))  # the date stays whole
                self.assertGreater(texts.width(), 30)
                self.assertNoWarnings(widget)

    def plasmoid(self, widget):
        return widget.engine.singletonInstance("org.kde.plasma.plasmoid", "Plasmoid")

    def test_the_shortcut_is_given_once(self):
        widget = self.widget()
        self.assertEqual(self.get_shortcut(widget), "Meta+Ctrl+T")
        self.assertTrue(widget.config.value("shortcutGiven"))
        self.assertNoWarnings(widget)
        later = self.widget(shortcut_given=True)  # the user has removed it since
        self.assertEqual(self.get_shortcut(later), "")

    def get_shortcut(self, widget):
        return str(widget.get(self.plasmoid(widget), "globalShortcut"))

    def summon(self, widget):
        self.plasmoid(widget).activated.emit()
        widget.process(0.1)

    def field_focused(self, widget):
        return any(f.property("activeFocus") for f in widget.window.findChildren(QObject, "quickAddField"))

    def add_window(self):
        return next((w for w in QGuiApplication.allWindows() if w.objectName() == "addWindow" and w.isVisible()), None)

    def test_the_shortcut_on_the_desktop_opens_a_window_with_the_add_field(self):
        widget = self.widget()
        self.assertIsNone(self.add_window())
        self.summon(widget)
        window = self.add_window()
        field = window.findChild(QObject, "quickAddField")
        self.assertTrue(field.property("activeFocus"))
        field.setProperty("text", "Zavolat Petrovi")
        QTest.keyClick(window, Qt.Key.Key_Return)
        self.assertTrue(widget.wait(lambda: self.add_window() is None))
        self.assertTrue(widget.wait(lambda: any(r["title"] == "Zavolat Petrovi" for r in widget.rows())))
        self.summon(widget)
        window = self.add_window()
        window.findChild(QObject, "quickAddField").setProperty("text", "Nic")
        QTest.keyClick(window, Qt.Key.Key_Escape)  # closes with a text in it too
        self.assertTrue(widget.wait(lambda: self.add_window() is None))
        self.assertEqual(self.titles(widget), ["Zavolat Petrovi"])
        self.assertNoWarnings(widget)

    def test_the_window_of_the_shortcut_grows_to_the_form(self):
        widget = self.widget()
        QMetaObject.invokeMethod(widget.root, "summon")
        self.assertTrue(widget.wait(lambda: widget.root.findChild(QObject, "addWindow") is not None))
        window = widget.root.findChild(QObject, "addWindow")
        low = window.property("height")
        window.findChild(QObject, "quickAddField").setProperty("text", "Porada zítra 9:00")
        QMetaObject.invokeMethod(window.findChild(QObject, "quickAdd"), "openForm")
        form = window.findChild(QObject, "taskDialog")
        self.assertTrue(widget.wait(lambda: window.property("height") >= form.property("natural")))
        self.assertGreater(window.property("height"), 3 * low)
        # Back to the field with what was typed, then saved from the form
        QMetaObject.invokeMethod(form, "close")
        self.assertTrue(widget.wait(lambda: window.property("height") < 2 * low and window.findChild(QObject, "taskDialog") is None))
        self.assertEqual(window.findChild(QObject, "quickAddField").property("text"), "Porada zítra 9:00")
        QMetaObject.invokeMethod(window.findChild(QObject, "quickAdd"), "openForm")
        QMetaObject.invokeMethod(window.findChild(QObject, "taskDialog"), "accept")
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Porada"]))
        self.assertTrue(widget.wait(lambda: widget.root.findChild(QObject, "addWindow") is None))
        self.assertNoWarnings(widget)

    def test_in_a_panel_the_shortcut_opens_the_popup_with_the_add_field(self):
        widget = self.widget(compact=True)
        self.summon(widget)
        self.assertTrue(widget.root.property("expanded"))
        self.assertTrue(widget.wait(lambda: self.field_focused(widget)))
        QTest.keyClick(widget.window, Qt.Key.Key_Escape)
        widget.process(0.05)
        self.assertFalse(widget.root.property("expanded"))
        self.summon(widget)
        self.summon(widget)  # again: closes it
        self.assertFalse(widget.root.property("expanded"))
        self.assertNoWarnings(widget)

    def test_in_a_panel_it_is_an_icon_with_a_count(self):
        self.push({"id": "a", "title": "A", "start": date.today().isoformat(), "all_day": True})
        widget = self.widget(compact=True)
        self.assertTrue(widget.wait(lambda: widget.get(widget.store, "dueCount") == 1))
        self.assertEqual(widget.root.property("toolTipSubText"), "Dnes 1")
        self.assertNoWarnings(widget)

    # ── etapa D: countdowns and editing (docs/archiv/desktop.md) ──

    def push_countdowns(self, *countdowns):
        self.call_api("POST", "/api/v1/sync", {"items": [], "countdowns": [
            {"created_at": STAMP, "updated_at": STAMP, "year_known": True, "kind": "birthday", "reminders": [], **c}
            for c in countdowns]})

    def countdowns_on_server(self):
        return {c["id"]: c for c in self.call_api("GET", "/api/v1/sync")["countdowns"]}

    def countdown_names(self, widget):
        listed = widget.window.findChild(QObject, "countdownList")
        rows = widget.get(widget.store, "countdownsShown") or []
        if listed is not None and listed.property("count") != len(rows):
            return None
        return [row["name"] for row in rows]

    def click(self, widget, name):
        item = widget.find(name)
        point = item.mapToScene(QPointF(item.property("width") / 2, item.property("height") / 2)).toPoint()
        QTest.mouseClick(widget.window, Qt.MouseButton.LeftButton, Qt.KeyboardModifier.NoModifier, point)
        widget.process(0.1)

    def test_the_heading_switches_between_tasks_and_countdowns(self):
        self.push({"id": "a", "title": "A"})
        self.push_countdowns({"id": "n", "name": "Nela", "date": "2000-01-06", "year_known": False})
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 1))
        self.assertTrue(widget.find("taskList").property("visible"))
        self.assertFalse(widget.find("countdownList").property("visible"))
        self.click(widget, "countdownsTab")
        self.assertEqual(widget.config.value("view"), "countdowns")
        self.assertTrue(widget.find("countdownList").property("visible"))
        self.assertFalse(widget.find("quickAdd").property("visible"))
        self.assertTrue(widget.find("countdownAdd").property("visible"))
        self.assertTrue(widget.wait(lambda: self.countdown_names(widget) == ["Nela"]))
        row = widget.get(widget.store, "countdownsShown")[0]
        self.assertEqual(row["sub"], "6. 1.")
        # Shown in full colour, the other dimmed
        self.assertGreater(widget.find("countdownsTab").property("color").alphaF(),
                           widget.find("tasksTab").property("color").alphaF())
        self.click(widget, "tasksTab")
        self.assertEqual(widget.config.value("view"), "tasks")
        # The widget starts on the page it was left on (Plasma keeps the setting)
        widget.close()
        self.widgets.remove(widget)
        again = self.widget(view="countdowns")
        self.assertTrue(again.find("countdownList").property("visible"))
        self.assertNoWarnings(again)

    def test_adding_a_countdown_through_the_window(self):
        widget = self.widget(view="countdowns")
        self.assertEqual(widget.find("emptyText").property("text"), "Žádné odpočty")
        widget.find("countdownAddField").setProperty("text", "Nela")
        widget.call(widget.find("countdownAdd"), "open")
        widget.process(0.2)
        dialog = widget.find("countdownDialog")
        self.assertTrue(dialog.property("visible"))
        self.assertEqual(widget.find("countdownName").property("text"), "Nela")
        self.assertTrue(widget.find("countdownCalendar").property("visible"))  # no date yet
        # Without a date nothing is added
        widget.call(dialog, "accept")
        self.assertTrue(dialog.property("visible"))
        self.assertEqual(widget.get(widget.store, "countdownOutbox"), [])
        widget.call(dialog, "pickDay", "2006-01-06")
        dialog.setProperty("yearKnown", False)
        self.assertEqual(widget.find("countdownDateRow").property("value"), "6. 1.")
        widget.call(dialog, "accept")
        self.assertTrue(widget.wait(lambda: widget.window.findChild(QObject, "countdownDialog") is None))
        self.assertEqual(widget.find("countdownAddField").property("text"), "")
        self.assertEqual(self.countdown_names(widget), ["Nela"])  # shown at once
        self.assertTrue(widget.wait(lambda: len(self.countdowns_on_server()) == 1))
        cd = next(iter(self.countdowns_on_server().values()))
        self.assertEqual((cd["name"], cd["date"], cd["year_known"], cd["kind"]), ("Nela", "2000-01-06", False, "birthday"))
        self.assertEqual(cd["reminders"], [{"kind": "day", "days_before": 3, "at": "09:00"},
                                           {"kind": "day", "days_before": 0, "at": "09:00"}])
        self.assertTrue(widget.wait(lambda: widget.get(widget.store, "countdownOutbox") == []))
        self.assertNoWarnings(widget)

    def test_editing_and_deleting_a_countdown(self):
        self.push_countdowns({"id": "m", "name": "Anna", "date": "2005-12-28",
                              "reminders": [{"kind": "day", "days_before": 7, "at": "08:00"}]},
                             {"id": "s", "name": "Silvestr", "date": "2000-12-31", "year_known": False, "kind": "other"})
        widget = self.widget(view="countdowns")
        self.assertTrue(widget.wait(lambda: self.countdown_names(widget) is not None and len(self.countdown_names(widget)) == 2))
        view = widget.find("fullView")
        widget.call(view, "openCountdown", "m", "")
        widget.process(0.2)
        dialog = widget.find("countdownDialog")
        self.assertEqual(widget.find("countdownDateRow").property("value"), "28. 12. 2005")
        self.assertFalse(widget.find("countdownCalendar").property("visible"))
        widget.find("countdownName").setProperty("text", "Anna – výročí")
        dialog.setProperty("birthday", False)
        widget.call(dialog, "accept")
        self.assertTrue(widget.wait(lambda: self.countdowns_on_server()["m"]["name"] == "Anna – výročí"))
        server = self.countdowns_on_server()["m"]
        self.assertEqual(server["kind"], "other")
        self.assertEqual(server["reminders"], [{"kind": "day", "days_before": 7, "at": "08:00"}])  # kept
        self.assertEqual(server["created_at"], STAMP)

        self.assertTrue(widget.wait(lambda: widget.window.findChild(QObject, "countdownDialog") is None))
        widget.call(view, "openCountdown", "s", "")
        widget.process(0.2)
        QMetaObject.invokeMethod(widget.find("countdownDelete"), "clicked")
        self.assertTrue(widget.wait(lambda: self.countdown_names(widget) == ["Anna – výročí"]))
        self.assertTrue(widget.wait(lambda: self.countdowns_on_server()["s"]["deleted_at"] is not None))
        self.assertNoWarnings(widget)

    def test_editing_a_task_and_its_description(self):
        reminders = [{"kind": "before", "minutes": 15}, {"kind": "before", "minutes": 120}]
        start = datetime.combine(date.today() + timedelta(days=20), dtime(9, 0)).astimezone().isoformat()  # 9:00 here
        self.push({"id": "t", "title": "Zápočet - matematika", "notes": "Počítačovky", "start": start,
                   "tz": "Europe/Prague", "rrule": "FREQ=WEEKLY", "reminders": reminders},
                  {"id": "x", "title": "Pryč"})
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 2))
        view = widget.find("fullView")
        widget.call(view, "openTask", "t")
        widget.process(0.2)
        dialog = widget.find("taskDialog")
        self.assertTrue(dialog.property("visible"))
        self.assertEqual(widget.find("taskTitle").property("text"), "Zápočet - matematika")
        self.assertEqual(widget.find("taskStartRow").property("minutes"), 9 * 60)
        self.assertEqual(widget.find("taskReminderRow").property("value"), "15 min předem")
        self.assertEqual(widget.find("taskRepeatRow").property("value"), "Týdně")
        widget.find("taskNotes").setProperty("text", "Místnost B005\ndruhý řádek")
        widget.find("taskTitle").setProperty("text", "Zápočet matematika")
        widget.call(dialog, "accept")
        self.assertTrue(widget.wait(lambda: self.on_server()["t"]["title"] == "Zápočet matematika"))
        server = self.on_server()["t"]
        self.assertEqual(server["notes"], "Místnost B005\ndruhý řádek")
        self.assertEqual(server["rrule"], "FREQ=WEEKLY")
        self.assertEqual(server["reminders"], reminders)
        self.assertEqual(server["created_at"], STAMP)
        row = next(r for r in widget.rows() if r["taskId"] == "t")
        self.assertEqual(row["note"], "Místnost B005")

        self.assertTrue(widget.wait(lambda: widget.window.findChild(QObject, "taskDialog") is None))
        widget.call(view, "openTask", "x")
        widget.process(0.2)
        QMetaObject.invokeMethod(widget.find("taskDelete"), "clicked")
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Zápočet matematika"]))
        self.assertTrue(widget.wait(lambda: self.on_server()["x"]["deleted_at"] is not None))
        self.assertNoWarnings(widget)

    def item_named(self, item, name):
        """Delegates of a list are found only through the visual tree"""
        if item.objectName() == name:
            return item
        for child in item.childItems():
            found = self.item_named(child, name)
            if found is not None:
                return found
        return None

    def items_named(self, item, name):
        found = [item] if item.objectName() == name else []
        for child in item.childItems():
            found += self.items_named(child, name)
        return found

    def test_a_click_on_a_row_opens_it_and_the_box_ticks_it(self):
        self.push({"id": "a", "title": "A"})
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 1))
        row = self.item_named(widget.window.contentItem(), "taskRow-a")
        point = row.mapToScene(QPointF(row.property("width") / 2, row.property("height") / 2)).toPoint()
        QTest.mouseClick(widget.window, Qt.MouseButton.LeftButton, Qt.KeyboardModifier.NoModifier, point)
        widget.process(0.2)
        self.assertTrue(widget.find("taskDialog").property("visible"))
        QMetaObject.invokeMethod(widget.find("taskDialog"), "close")
        self.assertTrue(widget.wait(lambda: widget.window.findChild(QObject, "taskDialog") is None))
        box = self.item_named(row, "check")
        point = box.mapToScene(QPointF(box.property("width") / 2, box.property("height") / 2)).toPoint()
        QTest.mouseClick(widget.window, Qt.MouseButton.LeftButton, Qt.KeyboardModifier.NoModifier, point)
        self.assertTrue(widget.rows()[0]["done"])
        self.assertIsNone(widget.window.findChild(QObject, "taskDialog"))
        self.assertNoWarnings(widget)

    def test_the_checkbox_and_the_date_are_centred_in_the_row(self):
        today = date.today()
        day = lambda n: (today + timedelta(days=n)).isoformat()
        self.push(
            {"id": "long", "title": "Prázdniny", "notes": "chata u jezera, vzít spacáky, svítilny a deskové hry " * 3,
             "start": day(2), "end": day(5), "all_day": True},
            {"id": "plain", "title": "Zubař", "start": day(1), "all_day": True},
        )
        self.add_calendar("Rozvrh", self.calendar_ics())
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 3))
        rows = {row["taskId"]: row for row in widget.rows()}
        event = next(row for row in rows.values() if row["stripe"])
        # Events come without a note; the row must hold with one too
        event_row = self.item_named(widget.window.contentItem(), "taskRow-" + event["taskId"])
        event_row.setProperty("note", "Aula")
        widget.process(0.1)
        self.assertIn(" – ", rows["long"]["date"])
        for task_id in rows:
            with self.subTest(task_id):
                row = self.item_named(widget.window.contentItem(), "taskRow-" + task_id)
                check, texts, when = (self.item_named(row, name) for name in ("check", "texts", "date"))
                for item in (check, texts, when):
                    self.assertAlmostEqual(item.y() + item.height() / 2, row.height() / 2, delta=1)
                self.assertGreater(texts.width(), 0)
                self.assertLess(texts.x() + texts.width(), when.x())
        self.assertNoWarnings(widget)

    def test_an_older_copy_downloads_everything_once_to_get_the_countdowns(self):
        self.push({"id": "a", "title": "A"})
        self.push_countdowns({"id": "n", "name": "Nela", "date": "2000-01-06", "year_known": False})
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: self.countdown_names(widget) == ["Nela"]))
        cache = widget.get(widget.store, "cache")
        # As an older version saved it: no countdowns, the counter already at the top
        widget.call(widget.store, "save", "cache", {"rev": cache["rev"], "items": cache["items"]})
        widget.call(widget.store, "reload")
        self.assertTrue(widget.wait(lambda: widget.get(widget.store, "cache").get("data") == 4))
        self.assertTrue(widget.wait(lambda: self.countdown_names(widget) == ["Nela"]))
        self.assertEqual(self.titles(widget), ["A"])
        self.assertNoWarnings(widget)

    def test_the_badge_counts_todays_countdowns_too(self):
        today = date.today()
        self.push({"id": "a", "title": "A", "start": today.isoformat(), "all_day": True})
        self.push_countdowns({"id": "n", "name": "Dnes", "date": f"2000-{today.month:02d}-{today.day:02d}", "year_known": False},
                             {"id": "z", "name": "Zítra", "date": (today + timedelta(days=1)).isoformat()})
        widget = self.widget(compact=True)
        self.assertTrue(widget.wait(lambda: widget.get(widget.store, "dueCount") == 2))
        self.assertNoWarnings(widget)

    def test_countdowns_in_english(self):
        self.push_countdowns({"id": "n", "name": "Nela", "date": "2000-01-06", "year_known": False})
        widget = self.widget(language="en", view="countdowns")
        self.assertEqual(widget.find("countdownsTab").property("text"), "Countdowns")
        self.assertEqual(widget.find("countdownAddPlaceholder").property("text"), "Add a countdown…")
        self.assertTrue(widget.wait(lambda: self.countdown_names(widget) == ["Nela"]))
        self.assertEqual(widget.get(widget.store, "countdownsShown")[0]["sub"], "6 Jan")


    # ── background calendars ──

    def add_calendar(self, name, ics):
        req = urllib.request.Request(f"{self.url}/api/v1/calendars?name={urllib.parse.quote(name)}", data=ics.encode(),
                                     method="POST", headers={"Authorization": f"Bearer {self.token}",
                                                             "Content-Type": "text/calendar"})
        with urllib.request.urlopen(req, timeout=5) as resp:
            return json.load(resp)

    def calendar_ics(self):
        today = date.today()
        tomorrow, yesterday = today + timedelta(days=1), today - timedelta(days=1)
        day = lambda d: d.strftime("%Y%m%d")
        return "\r\n".join([
            "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//test//EN",
            "BEGIN:VEVENT", "UID:open@test", f"DTSTART;VALUE=DATE:{day(tomorrow)}", "SUMMARY:Den otevřených dveří",
            "LOCATION:Aula", "DESCRIPTION:Prohlídka", "END:VEVENT",
            "BEGIN:VEVENT", "UID:past@test", f"DTSTART:{day(yesterday)}T080000Z", f"DTEND:{day(yesterday)}T090000Z",
            "SUMMARY:Proběhlo", "END:VEVENT",
            "END:VCALENDAR", ""])

    def test_background_events_show_with_a_stripe_and_open_read_only(self):
        today = date.today()
        self.push({"id": "a", "title": "Úkol", "start": today.isoformat(), "all_day": True})
        calendar = self.add_calendar("Rozvrh", self.calendar_ics())
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Úkol", "Den otevřených dveří"]))
        event = widget.rows()[1]
        self.assertEqual((event["group"], event["stripe"].upper()), ("tomorrow", "#2FA39A"))
        # Not in the badge, not in the heading's count
        self.assertEqual(widget.get(widget.store, "dueCount"), 1)
        self.assertEqual(widget.get(widget.store, "counts")["tomorrow"], 0)
        row = self.item_named(widget.window.contentItem(), "taskRow-" + event["taskId"])
        self.assertTrue(self.item_named(row, "stripe").property("visible"))
        # A click anywhere, the stripe too, opens the detail; nothing is ticked
        stripe = self.item_named(row, "stripe")
        point = stripe.mapToScene(QPointF(2, 2)).toPoint()
        QTest.mouseClick(widget.window, Qt.MouseButton.LeftButton, Qt.KeyboardModifier.NoModifier, point)
        self.assertTrue(widget.wait(lambda: widget.window.findChild(QObject, "eventDialog") is not None))
        dialog = widget.find("eventDialog")
        self.assertTrue(dialog.property("visible"))
        self.assertEqual(dialog.property("title"), "Den otevřených dveří")
        self.assertEqual(widget.find("eventCalendar").property("text"), "Rozvrh · pouze pro čtení")
        self.assertIn("celý den", widget.find("eventWhen").property("text"))
        self.assertEqual(widget.find("hideCalendar").property("text"), "Skrýt kalendář")
        self.assertEqual(len(self.on_server()), 1)
        # Hiding is kept on the server, for every device
        QMetaObject.invokeMethod(widget.find("hideCalendar"), "clicked")
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Úkol"]))
        hidden = self.call_api("GET", "/api/v1/calendars")
        hidden = hidden.get("calendars", hidden) if isinstance(hidden, dict) else hidden
        self.assertTrue(next(c for c in hidden if c["id"] == calendar["id"])["hidden"])
        self.assertNoWarnings(widget)

    # ── managing the background calendars ──

    def server_calendars(self):
        answer = self.call_api("GET", "/api/v1/calendars")
        return [c for c in answer["calendars"] if not c.get("deleted_at")]

    def press(self, widget, name):
        QMetaObject.invokeMethod(self.item_named(widget.window.contentItem(), name), "clicked")
        widget.process(0.05)

    def calendar_row(self, widget, name):
        rows = [r for r in self.items_named(widget.window.contentItem(), "calendarRow") if r.property("name") == name]
        return rows[0] if rows else None

    def open_calendars(self, widget):
        QMetaObject.invokeMethod(widget.find("settingsButton"), "clicked")
        widget.process(0.05)
        QMetaObject.invokeMethod(widget.find("calendarsRow"), "clicked")
        self.assertTrue(widget.wait(lambda: widget.find("calendarsPage").property("shown")))
        widget.process(0.35)  # (it slides in)

    def test_background_calendars_are_added_edited_ordered_and_deleted(self):
        widget = self.widget()
        self.open_calendars(widget)
        # From a file: its name fills in, and nothing is sent before Add
        self.press(widget, "addCalendar")
        form = widget.find("calendarForm")
        self.press(widget, "fromFile")
        self.assertFalse(widget.find("saveCalendar").property("enabled"))
        widget.call(form, "picked", "zimni-rozvrh.ics", self.calendar_ics())
        self.assertEqual(widget.find("calendarName").property("text"), "zimni-rozvrh")
        self.assertEqual(widget.find("pickFile").property("text"), "zimni-rozvrh.ics")
        self.assertEqual(self.server_calendars(), [])
        self.press(widget, "saveCalendar")
        self.assertTrue(widget.wait(lambda: not form.property("shown")))
        self.assertTrue(widget.wait(lambda: self.calendar_row(widget, "zimni-rozvrh") is not None))
        self.assertTrue(widget.wait(lambda: "Den otevřených dveří" in self.titles(widget)))
        # A refused address stays filled in, the reason is at the field
        self.press(widget, "addCalendar")
        self.press(widget, "fromAddress")
        widget.find("calendarUrl").setProperty("text", "nesmysl")
        self.press(widget, "saveCalendar")
        self.assertTrue(widget.wait(lambda: widget.find("sourceNote").property("problem") != ""))
        self.assertTrue(form.property("shown"))
        self.assertEqual(widget.find("calendarUrl").property("text"), "nesmysl")
        # A file over the limit isn't sent at all
        self.press(widget, "fromFile")
        widget.call(form, "picked", "velky.ics", "x" * (5 * 1024 * 1024 + 1))
        self.assertEqual(widget.find("sourceNote").property("text"), "Kalendář překračuje povolenou velikost")
        self.assertEqual(len(self.server_calendars()), 1)
        QTest.keyClick(widget.window, Qt.Key.Key_Escape)
        widget.process(0.05)
        self.assertFalse(form.property("shown"))
        # The order
        second = self.add_calendar("Hokej", self.calendar_ics().replace("@test", "@other"))
        widget.call(widget.store, "refresh")
        self.assertTrue(widget.wait(lambda: self.calendar_row(widget, "Hokej") is not None))
        widget.call(widget.find("calendarsPage"), "moveTo", second["id"], 0)
        self.assertTrue(widget.wait(lambda: [c["name"] for c in sorted(self.server_calendars(), key=lambda c: c["position"])]
                                    == ["Hokej", "zimni-rozvrh"]))
        # A new name and colour
        QMetaObject.invokeMethod(self.calendar_row(widget, "Hokej"), "clicked")
        widget.process(0.05)
        widget.find("calendarName").setProperty("text", "zimni-rozvrh")
        self.press(widget, "saveCalendar")
        self.assertTrue(widget.wait(lambda: widget.get(form, "problem")["field"] == "name"))
        widget.find("calendarName").setProperty("text", "Lední hokej")
        widget.call(widget.find("calendarColors"), "pick", 8)
        self.press(widget, "saveCalendar")
        self.assertTrue(widget.wait(lambda: not form.property("shown")))
        changed = next(c for c in self.server_calendars() if c["id"] == second["id"])
        self.assertEqual((changed["name"], changed["color"].upper()), ("Lední hokej", "#5C7FD6"))
        # Deleting asks first
        self.assertTrue(widget.wait(lambda: self.calendar_row(widget, "Lední hokej") is not None))
        QMetaObject.invokeMethod(self.calendar_row(widget, "Lední hokej"), "clicked")
        widget.process(0.05)
        self.press(widget, "deleteCalendar")
        self.assertEqual(len(self.server_calendars()), 2)
        self.press(widget, "confirmYes")
        self.assertTrue(widget.wait(lambda: len(self.server_calendars()) == 1))
        self.assertTrue(widget.wait(lambda: self.calendar_row(widget, "Lední hokej") is None))
        self.assertNoWarnings(widget)

    def test_background_calendars_need_the_server(self):
        self.add_calendar("Rozvrh", self.calendar_ics())
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: "Den otevřených dveří" in self.titles(widget)))
        self.open_calendars(widget)
        self.stop_server()
        switch = self.item_named(self.calendar_row(widget, "Rozvrh"), "calendarSwitch")
        self.click_item(widget, switch)
        self.assertTrue(widget.wait(lambda: widget.find("calendarsProblem").property("text") != ""))
        self.assertTrue(switch.property("checked"))

    # ── the calendar ────────────────────────────────────────

    def day_rows(self, widget):
        return json.loads(widget.find("dayPanel").property("content"))

    def click_item(self, widget, item):
        point = item.mapToScene(QPointF(item.width() / 2, min(item.height() / 2, 12))).toPoint()
        QTest.mouseClick(widget.window, Qt.MouseButton.LeftButton, Qt.KeyboardModifier.NoModifier, point)

    def open_day(self, widget, day):
        self.assertTrue(widget.wait(lambda: self.item_named(widget.window.contentItem(), "day-" + day) is not None))
        self.click_item(widget, self.item_named(widget.window.contentItem(), "day-" + day))
        self.assertTrue(widget.wait(lambda: widget.find("dayPanel").property("shownDay") == day))
        self.assertTrue(widget.wait(lambda: widget.find("dayPanel").property("open") and self.day_rows(widget) is not None))

    def test_a_day_of_the_calendar(self):
        today = date.today().isoformat()
        yesterday = (date.today() - timedelta(days=1)).isoformat()
        self.push({"id": "a", "title": "Zkouška", "start": today, "all_day": True},
                  {"id": "r", "title": "Trénink", "start": today, "all_day": True, "rrule": "FREQ=DAILY"},
                  {"id": "d", "title": "Hotový", "start": today, "all_day": True, "done_at": yesterday + "T10:00:00Z"})
        widget = self.widget(view="calendar", size=(380, 660))
        self.assertTrue(widget.wait(lambda: self.item_named(widget.window.contentItem(), "bar-a") is not None))
        self.open_day(widget, today)
        self.assertTrue(widget.find("dayAdd").property("placeholder").startswith("Přidat na "))
        self.assertTrue(widget.wait(lambda: [r["title"] for r in self.day_rows(widget)] == ["Hotový", "Trénink", "Zkouška"]))
        self.assertEqual(self.day_rows(widget)[0]["date"], "hotovo")

        # The finished one is not finished after all; the other one is
        rows = lambda: {r["taskId"]: r for r in self.day_rows(widget)}
        check = lambda id: self.item_named(self.item_named(widget.find("dayList"), "taskRow-" + id), "check")
        QTest.qWait(300)
        self.click_item(widget, check("d"))
        self.assertTrue(widget.wait(lambda: not rows()["d"]["done"]))
        widget.process(0.35)  # (the row goes to its new place)
        self.click_item(widget, check("a"))
        self.assertTrue(widget.wait(lambda: rows()["a"]["done"]))
        self.assertTrue(widget.wait(lambda: self.on_server()["a"]["done_at"] is not None and self.on_server()["d"]["done_at"] is None))
        self.assertFalse(widget.find("dayUndoBar").property("visible"))
        widget.process(0.35)
        self.click_item(widget, check("a"))
        self.assertTrue(widget.wait(lambda: not rows()["a"]["done"]))
        # A repeating one stays there as well, until the day is closed
        widget.process(0.35)
        self.click_item(widget, check("r"))
        self.assertTrue(widget.wait(lambda: rows()["r"]["done"]))
        self.assertTrue(widget.wait(lambda: self.on_server()["r"]["start"] > today))
        self.shot(widget, "day-ticked", height=660)
        widget.process(0.35)
        self.click_item(widget, check("r"))
        self.assertTrue(widget.wait(lambda: not rows()["r"]["done"] and self.on_server()["r"]["start"] == today))

        # What is typed here belongs to this day, a day in the text goes first
        field = self.item_named(widget.find("dayAdd"), "quickAddField")
        field.setProperty("text", "Zubař 9:00")
        widget.call(widget.find("dayAdd"), "submit")
        field.setProperty("text", "Nákup zítra")
        widget.call(widget.find("dayAdd"), "submit")
        self.assertTrue(widget.wait(lambda: len(self.on_server()) == 5))
        starts = {i["title"]: i["start"][:10] for i in self.on_server().values()}
        self.assertEqual((starts["Zubař"], starts["Nákup"]), (today, (date.today() + timedelta(days=1)).isoformat()))

        # Esc closes the day, the keyboard stays in the month
        field.forceActiveFocus()
        QTest.keyClick(widget.window, Qt.Key.Key_Escape)
        self.assertTrue(widget.wait(lambda: not widget.find("dayPanel").property("visible")))
        self.assertTrue(widget.find("monthGrid").property("activeFocus"))
        self.assertNoWarnings(widget)

    def test_only_the_next_occurrence_can_be_ticked(self):
        monday = date.today() - timedelta(days=date.today().weekday())
        start, later = monday.isoformat(), (monday + timedelta(days=1)).isoformat()
        self.push({"id": "r", "title": "Trénink", "start": start, "all_day": True, "rrule": "FREQ=DAILY"})
        widget = self.widget(view="calendar", size=(380, 660))
        self.assertTrue(widget.wait(lambda: self.item_named(widget.window.contentItem(), "bar-r") is not None))
        self.open_day(widget, later)
        self.assertTrue(widget.wait(lambda: len(self.day_rows(widget)) == 1))
        self.assertFalse(self.day_rows(widget)[0]["canTick"])
        QTest.qWait(300)
        self.click_item(widget, self.item_named(self.item_named(widget.find("dayList"), "taskRow-r"), "check"))
        QTest.qWait(500)
        self.assertEqual(self.on_server()["r"]["start"], start)

    def test_the_month_from_the_keyboard_and_the_wheel(self):
        widget = self.widget(view="calendar", size=(380, 660))
        page = widget.find("calendarPage")
        widget.find("monthGrid").forceActiveFocus()
        still = lambda: not page.property("moving")
        seen = lambda: (page.property("year"), page.property("month"))
        first = seen()
        self.assertEqual(page.property("at"), 53)
        for key, by in ((Qt.Key.Key_PageDown, 1), (Qt.Key.Key_PageUp, 0), (Qt.Key.Key_PageUp, -1)):
            QTest.keyClick(widget.window, key)
            self.assertTrue(widget.wait(still))
            months = first[0] * 12 + first[1] - 1 + by
            self.assertEqual(seen(), (months // 12, months % 12 + 1))
        for _ in range(3):   # (also while it still moves)
            QTest.keyClick(widget.window, Qt.Key.Key_PageDown)
        self.assertTrue(widget.wait(still))
        months = first[0] * 12 + first[1] + 1
        self.assertEqual(seen(), (months // 12, months % 12 + 1))
        QMetaObject.invokeMethod(widget.find("monthTitle"), "clicked")
        self.assertTrue(widget.wait(still))
        self.assertEqual((page.property("at"), seen()), (53, first))
        self.assertEqual(page.property("cursor"), date.today().isoformat())

        # Notches add up, each is a week; a touchpad goes as it is pushed and stops at the start of a week
        wheel = lambda angle, pixels=0, phase=0: widget.call(page, "wheel", angle, pixels, phase)
        seen_at = []
        for _ in range(5):
            wheel(-120)
            widget.process(0.03)
            seen_at.append(page.property("at"))
        self.assertTrue(widget.wait(still))
        self.assertEqual(seen_at, sorted(seen_at))
        self.assertEqual(page.property("at"), 58)
        wheel(-20, -30, 2)
        self.assertAlmostEqual(page.property("at"), 58 + 30 / page.property("weekHeight"), places=3)
        wheel(0, 0, 3)
        self.assertTrue(widget.wait(still))
        self.assertEqual(page.property("at") % 1, 0)
        for _ in range(80):
            wheel(-240)
        self.assertTrue(widget.wait(still))
        self.assertEqual(page.property("at"), 106)
        QTest.keyClick(widget.window, Qt.Key.Key_Home)
        self.assertTrue(widget.wait(still))
        self.assertEqual(page.property("at"), 53)

        # The arrows move it only when the day would be out of view
        weeks = widget.get(page, "fits")["weeks"]
        for _ in range(weeks - 1):
            QTest.keyClick(widget.window, Qt.Key.Key_Down)
        self.assertEqual(page.property("goal"), 53)
        QTest.keyClick(widget.window, Qt.Key.Key_Down)
        self.assertEqual(page.property("goal"), 54)
        QTest.keyClick(widget.window, Qt.Key.Key_Home)
        self.assertTrue(widget.wait(still))
        QTest.keyClick(widget.window, Qt.Key.Key_Right)
        QTest.keyClick(widget.window, Qt.Key.Key_Return)
        tomorrow = (date.today() + timedelta(days=1)).isoformat()
        self.assertTrue(widget.wait(lambda: widget.find("dayPanel").property("shownDay") == tomorrow))
        self.assertNoWarnings(widget)

    def test_the_calendar_stays_in_reach_above_an_open_day(self):
        today = date.today()
        monday = today - timedelta(days=today.weekday())
        self.push({"id": "a", "title": "A", "start": today.isoformat(), "all_day": True})
        widget = self.widget(view="calendar", size=(380, 660))
        page, panel = widget.find("calendarPage"), widget.find("dayPanel")
        self.assertTrue(widget.wait(lambda: self.item_named(widget.window.contentItem(), "bar-a") is not None))
        self.open_day(widget, today.isoformat())
        self.assertEqual(page.property("goal"), 53)
        tall = panel.property("tall")
        field = self.item_named(widget.find("dayAdd"), "quickAddField")
        field.setProperty("text", "Rozepsané")
        # Another day: only what is in the panel changes
        other = (monday + timedelta(days=(today.weekday() + 1) % 7)).isoformat()
        self.click_item(widget, self.item_named(widget.window.contentItem(), "day-" + other))
        self.assertTrue(widget.wait(lambda: panel.property("shownDay") == other))
        self.assertEqual((panel.property("tall"), field.property("text")), (tall, "Rozepsané"))
        self.assertTrue(panel.property("open"))
        # Scrolled with the panel open
        widget.call(page, "wheel", -120, 0, 0)
        self.assertTrue(widget.wait(lambda: page.property("at") == 54))
        widget.call(page, "wheel", 120, 0, 0)
        self.assertTrue(widget.wait(lambda: page.property("at") == 53 and not page.property("moving")))
        self.shot(widget, "calendar-day", height=660)
        # The same day again closes it
        self.click_item(widget, self.item_named(widget.window.contentItem(), "day-" + other))
        self.assertTrue(widget.wait(lambda: panel.property("shownDay") == ""))
        self.assertEqual(field.property("text"), "")
        # A day that the panel would hide comes up
        low = (monday + timedelta(days=21)).isoformat()
        self.open_day(widget, low)
        self.assertTrue(widget.wait(lambda: page.property("at") == 56))
        # Pulled down by its heading
        title = self.item_named(panel, "sheetTitle")
        at = title.mapToScene(QPointF(60, 8)).toPoint()
        QTest.mousePress(widget.window, Qt.MouseButton.LeftButton, Qt.KeyboardModifier.NoModifier, at)
        for by in range(10, 130, 10):
            QTest.mouseMove(widget.window, at + QPointF(0, by).toPoint())
            widget.process(0.01)
        self.assertLess(panel.property("tall"), tall)
        QTest.mouseRelease(widget.window, Qt.MouseButton.LeftButton, Qt.KeyboardModifier.NoModifier, at + QPointF(0, 120).toPoint())
        self.assertTrue(widget.wait(lambda: panel.property("shownDay") == ""))
        # Larger or smaller, the same week is at the top; a sync doesn't move it either
        for size in ((380, 800), (300, 420), (380, 660)):
            widget.window.resize(*size)
            widget.process(0.1)
            self.assertEqual(page.property("at"), 56)
        self.push({"id": "b", "title": "B", "start": low, "all_day": True})
        widget.call(widget.store, "refresh")
        self.assertTrue(widget.wait(lambda: self.item_named(widget.window.contentItem(), "bar-b") is not None))
        self.assertEqual(page.property("at"), 56)
        self.assertNoWarnings(widget)

    def test_a_small_calendar_has_dots(self):
        self.push({"id": "a", "title": "A", "start": date.today().isoformat(), "all_day": True})
        for lang in ("de", "el", "fi"):
            with self.subTest(lang):
                widget = self.widget(view="calendar", language=lang, size=(240, 240))
                page = widget.find("calendarPage")
                self.assertFalse(page.property("titles"))
                self.assertGreater(widget.find("monthGrid").property("height"), 90)
                self.assertLessEqual(widget.find("nextMonth").mapToScene(QPointF(0, 0)).x(), 240)
                self.assertNoWarnings(widget)
                # Larger, and the titles are there
                widget.window.resize(380, 660)
                self.assertTrue(widget.wait(lambda: page.property("titles")))

    def test_a_task_from_an_event(self):
        self.add_calendar("Rozvrh", self.calendar_ics())
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Den otevřených dveří"]))
        widget.call(widget.window.findChild(QObject, "fullView"), "openEvent", widget.rows()[0]["taskId"])
        self.assertTrue(widget.find("eventLocation") is not None)
        QMetaObject.invokeMethod(widget.find("createTask"), "clicked")
        self.assertTrue(widget.wait(lambda: widget.window.findChild(QObject, "taskDialog") is not None))
        widget.call(widget.find("taskDialog"), "accept")
        self.assertTrue(widget.wait(lambda: len(self.on_server()) == 1))
        made = next(iter(self.on_server().values()))
        self.assertEqual((made["title"], made["start"]), ("Den otevřených dveří", (date.today() + timedelta(days=1)).isoformat()))
        self.assertNoWarnings(widget)

    def test_visibility_is_set_for_each_tab(self):
        self.push({"id": "a", "title": "Bez data"})
        self.push({"id": "b", "title": "Za měsíc", "all_day": True, "start": (date.today() + timedelta(days=29)).isoformat()})
        widget = self.widget(language="cs")
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Za měsíc", "Bez data"]))
        QMetaObject.invokeMethod(widget.find("settingsButton"), "clicked")
        self.assertTrue(widget.wait(lambda: widget.get(widget.find("settingsPage"), "visible")))
        QMetaObject.invokeMethod(widget.find("visibilityRow"), "clicked")
        page = widget.find("visibilityPage")
        self.assertTrue(widget.wait(lambda: widget.get(page, "visible")))
        def row(name, item=page):
            """A row made by a Repeater isn't a QObject child"""
            if item.objectName() == name:
                return item
            return next((found for child in item.childItems() if (found := row(name, child))), None)

        self.assertEqual(widget.get(row("taskRange"), "sub"), "Všechny")
        self.assertEqual(widget.get(row("backgroundRange"), "sub"), "Dnes, zítra a 7 dní")
        QMetaObject.invokeMethod(row("taskRange"), "clicked")
        self.assertEqual(widget.get(widget.find("rangeMenu"), "key"), "taskRange")
        widget.set_config("taskRange", "month")
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Za měsíc"]))
        self.assertEqual(widget.get(row("taskRange"), "sub"), "Dnes a 30 dní")
        widget.set_config("taskRange", "week")
        self.assertTrue(widget.wait(lambda: self.titles(widget) == []))
        self.assertNoWarnings(widget)

    def test_hidden_background_calendars_stay_hidden_after_the_update(self):
        widget = self.widget(show_background=False)
        self.assertEqual([widget.get(widget.store, key) for key in ("taskRange", "backgroundRange", "calendarRange")],
                         ["all", "none", "none"])

    def test_background_calendars_can_be_switched_off_and_follow_the_server(self):
        self.push({"id": "a", "title": "Úkol"})
        calendar = self.add_calendar("Rozvrh", self.calendar_ics())
        widget = self.widget(language="en")
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Den otevřených dveří", "Úkol"]))
        widget.set_config("backgroundRange", "none")
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Úkol"]))
        widget.set_config("backgroundRange", "week")
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Den otevřených dveří", "Úkol"]))
        # Deleted on the server (from the phone): gone here with the next sync
        self.call_api("DELETE", f"/api/v1/calendars/{calendar['id']}")
        widget.call(widget.store, "refresh")
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Úkol"]))
        self.assertEqual(widget.get(widget.store, "events"), {})
        self.assertNoWarnings(widget)

if __name__ == "__main__":
    unittest.main()
