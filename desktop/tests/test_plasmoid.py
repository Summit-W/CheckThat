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
    from plasmoid_harness import MAIN_QML, Plasmoid
    from PySide6.QtCore import QMetaObject, QObject, QPointF, Qt, QUrl
    from PySide6.QtTest import QTest
    from PySide6.QtQml import QQmlComponent
    from PySide6.QtQuick import QQuickItem
    from shiboken6 import Shiboken
    import layershell_stub  # noqa: F401  (registers org.kde.layershell for CornerWindow.qml)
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
        widget.call(bar, "setDay", day)
        widget.call(bar, "setMinutes", 14 * 60)
        bar.setProperty("reminder", "15")
        widget.call(bar, "submit")
        self.assertEqual(widget.find("quickAddField").property("text"), "")
        self.assertEqual(bar.property("day"), "")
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
        widget.call(widget.store, "complete", "a")
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["B"]))
        self.assertTrue(widget.wait(lambda: self.on_server()["a"]["done_at"] is not None))
        self.assertNoWarnings(widget)

    def test_works_offline_and_catches_up(self):
        self.push({"id": "a", "title": "A"})
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 1))
        self.stop_server()
        widget.call(widget.store, "add", {"title": "Bez spojení", "start": None, "all_day": False, "reminders": []})
        widget.call(widget.store, "complete", "a")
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

    def test_the_popups_and_reminder_rules(self):
        widget = self.widget()
        bar = widget.find("quickAdd")
        # A reminder needs a day; a time without a day picks the next time it comes
        widget.call(bar, "setMinutes", 9 * 60)
        self.assertNotEqual(bar.property("day"), "")
        bar.setProperty("reminder", "30")
        widget.call(bar, "setMinutes", -1)  # all day now: a "minutes before" reminder doesn't fit
        self.assertEqual(bar.property("reminder"), "none")
        widget.call(bar, "setDay", "")
        self.assertEqual((bar.property("minutes"), bar.property("reminder")), (-1, "none"))

        # The date window holds the day, the time and the reminder, and exists only while open
        with self.assertRaises(LookupError):
            widget.find("datePopup")
        widget.call(bar, "openDate")
        widget.process(0.2)
        popup = widget.find("datePopup")
        self.assertTrue(popup.property("visible"))
        widget.call(bar, "setDay", "2035-12-24")  # far off: today and tomorrow read as words
        widget.call(bar, "setMinutes", 18 * 60)
        self.assertEqual(widget.find("pickedLabel").property("text"), "po 24. 12. 18:00")
        for name, count in (("timeMenu", 11), ("reminderMenu", 7)):  # times + separator + other; timed reminders
            menu = widget.find(name)
            QMetaObject.invokeMethod(menu, "popup")
            widget.process(0.2)
            self.assertTrue(menu.property("visible"), name)
            self.assertEqual(menu.property("count"), count, name)
            QMetaObject.invokeMethod(menu, "close")
        QMetaObject.invokeMethod(popup, "close")
        self.assertTrue(widget.wait(lambda: widget.window.findChild(QObject, "datePopup") is None))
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
        menu = widget.find("moreMenu")
        QMetaObject.invokeMethod(menu, "popup")
        widget.process(0.2)
        self.assertEqual(menu.property("count"), 2)
        self.assertNoWarnings(widget)

    def test_pinned_to_the_corner_it_shows_the_list_and_stays_put(self):
        self.push({"id": "a", "title": "A"})
        widget = self.widget()
        self.assertTrue(widget.wait(lambda: len(widget.rows()) == 1))
        component = QQmlComponent(widget.engine, QUrl.fromLocalFile(str(MAIN_QML.parent / "CornerWindow.qml")))
        corner = component.create()
        self.assertIsNotNone(corner, [e.toString() for e in component.errors()])
        shows = []
        corner.visibleChanged.connect(lambda: shows.append(corner.property("visible")))
        # main.qml hands it the data right after loading, as here
        corner.setProperty("store", widget.store)
        corner.setProperty("hostScreen", widget.app.primaryScreen().name())
        widget.process(1.5)
        self.assertTrue(corner.property("visible"))
        self.assertEqual((corner.property("width"), corner.property("height")), (400, 680))  # 380 × 660 and 20 in from the corner
        self.assertIsNotNone(corner.findChild(QObject, "taskList"))
        self.assertLessEqual(len(shows), 2)  # shown once, not hidden and shown over and over
        self.assertNoWarnings(widget)
        corner.visibleChanged.disconnect()
        corner.close()
        corner.deleteLater()
        widget.process(0.1)

    def test_pinned_to_the_corner_the_host_lets_the_mouse_through(self):
        widget = self.widget()
        root = Shiboken.wrapInstance(Shiboken.getCppPointer(widget.root)[0], QQuickItem)
        container = Shiboken.wrapInstance(Shiboken.getCppPointer(widget.find("container"))[0], QQuickItem)
        middle = QPointF(root.width() / 2, root.height() / 2)
        self.assertTrue(root.contains(middle))
        self.assertIsNone(container.property("containmentMask"))
        root.setProperty("wayland", True)  # the harness runs off Wayland
        self.assertTrue(widget.wait(lambda: root.property("inCorner")))
        self.assertFalse(root.contains(middle))  # the right button goes to the desktop
        self.assertFalse(container.contains(middle))  # and so does the left one
        corona = widget.engine.singletonInstance("org.kde.plasma.plasmoid", "Plasmoid").property("containment").property("corona")
        corona.setProperty("editMode", True)
        widget.process(0.05)
        self.assertTrue(container.contains(middle))  # in edit mode the host can be moved and removed
        self.assertFalse(root.contains(middle))
        corona.setProperty("editMode", False)
        widget.process(0.05)
        self.assertFalse(container.contains(middle))
        widget.set_config("keepInCorner", False)
        self.assertTrue(widget.wait(lambda: not root.property("inCorner")))
        self.assertTrue(root.contains(middle))
        self.assertTrue(container.contains(middle))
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

    def test_the_shortcut_on_the_desktop_puts_the_cursor_in_the_add_field(self):
        widget = self.widget()
        widget.set_config("keepInCorner", False)
        widget.set_config("view", "countdowns")
        self.summon(widget)
        self.assertEqual(widget.config.value("view"), "tasks")
        self.assertTrue(self.field_focused(widget))
        QTest.keyClick(widget.window, Qt.Key.Key_Escape)
        widget.process(0.05)
        self.assertFalse(self.field_focused(widget))
        self.assertNoWarnings(widget)

    def test_the_shortcut_brings_the_corner_card_above_the_windows_until_added(self):
        widget = self.widget()
        widget.root.setProperty("wayland", True)
        self.assertTrue(widget.wait(lambda: widget.root.property("inCorner")))
        corner = widget.root.findChild(QObject, "cornerWindow")
        layer = layershell_stub.made[-1]
        self.assertEqual((layer.layer, layer.keyboardInteractivity), (1, 2))  # bottom, on demand
        self.summon(widget)
        self.assertEqual((layer.layer, layer.keyboardInteractivity), (2, 1))  # top, all keys
        field = [f for f in corner.findChildren(QObject, "quickAddField")][0]
        self.assertTrue(field.property("activeFocus"))
        field.setProperty("text", "Zavolat Petrovi")
        QTest.keyClick(corner, Qt.Key.Key_Return)
        widget.process(0.1)
        self.assertEqual((layer.layer, layer.keyboardInteractivity), (1, 2))
        self.assertTrue(widget.wait(lambda: any(r["title"] == "Zavolat Petrovi" for r in widget.rows())))
        self.summon(widget)
        QTest.keyClick(corner, Qt.Key.Key_Escape)
        widget.process(0.05)
        self.assertEqual(layer.layer, 1)
        self.assertNoWarnings(widget)
        widget.set_config("keepInCorner", False)
        widget.process(0.1)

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
        self.assertEqual(widget.find("taskTimeRow").property("value"), "9:00")
        self.assertEqual(widget.find("taskReminderRow").property("value"), "15 min předem")
        self.assertEqual(widget.find("taskRepeatRow").property("value"), "Týdně (pouze zobrazeno)")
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
        self.assertTrue(widget.wait(lambda: self.titles(widget) == []))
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
        self.assertTrue(widget.wait(lambda: widget.get(widget.store, "cache").get("data") == 3))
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
        self.assertEqual(widget.find("eventTitle").property("text"), "Den otevřených dveří")
        self.assertEqual(widget.find("eventCalendar").property("text"), "Rozvrh · pouze pro čtení")
        self.assertIn("celý den", widget.find("eventWhen").property("text"))
        self.assertEqual(widget.find("hideCalendar").property("text"), "Skrýt kalendář Rozvrh")
        self.assertEqual(len(self.on_server()), 1)
        # Hiding is kept on the server, for every device
        QMetaObject.invokeMethod(widget.find("hideCalendar"), "clicked")
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Úkol"]))
        hidden = self.call_api("GET", "/api/v1/calendars")
        hidden = hidden.get("calendars", hidden) if isinstance(hidden, dict) else hidden
        self.assertTrue(next(c for c in hidden if c["id"] == calendar["id"])["hidden"])
        self.assertNoWarnings(widget)

    def test_background_calendars_can_be_switched_off_and_follow_the_server(self):
        self.push({"id": "a", "title": "Úkol"})
        calendar = self.add_calendar("Rozvrh", self.calendar_ics())
        widget = self.widget(language="en")
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Den otevřených dveří", "Úkol"]))
        widget.set_config("showBackground", False)
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Úkol"]))
        widget.set_config("showBackground", True)
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Den otevřených dveří", "Úkol"]))
        # Deleted on the server (from the phone): gone here with the next sync
        self.call_api("DELETE", f"/api/v1/calendars/{calendar['id']}")
        widget.call(widget.store, "refresh")
        self.assertTrue(widget.wait(lambda: self.titles(widget) == ["Úkol"]))
        self.assertEqual(widget.get(widget.store, "events"), {})
        self.assertNoWarnings(widget)

if __name__ == "__main__":
    unittest.main()
