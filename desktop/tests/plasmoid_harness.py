"""Loads the plasmoid with plain Qt (PySide6 from pip) and the stand-in modules in qml-stubs/.

Used by test_plasmoid.py; also renders previews:

    QT_QPA_PLATFORM=offscreen python3 desktop/tests/plasmoid_harness.py out.png [dark|light]
"""

import os
import warnings
import sys
import time
from pathlib import Path

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
os.environ.setdefault("QT_QUICK_BACKEND", "software")
os.environ.setdefault("QT_QUICK_CONTROLS_STYLE", "Fusion")

from PySide6.QtCore import QMetaObject, QObject, Qt, QUrl, Q_ARG, Q_RETURN_ARG  # noqa: E402
from PySide6.QtGui import QColor, QGuiApplication, QIcon, QPalette  # noqa: E402
from PySide6.QtQml import QJSValue, QQmlComponent, QQmlEngine, QQmlPropertyMap  # noqa: E402
from PySide6.QtQuick import QQuickWindow  # noqa: E402
from shiboken6 import Shiboken  # noqa: E402

HERE = Path(__file__).resolve().parent
warnings.filterwarnings("ignore", message=".*QQmlPropertyMap.*", category=DeprecationWarning)
MAIN_QML = HERE.parent / "plasmoid" / "contents" / "ui" / "main.qml"

WRAPPER = b"""
import QtQuick
import QtQuick.Window

Window {
    width: WIDTH
    height: HEIGHT
    visible: true
    color: "transparent"
    Loader {
        objectName: "plasmoid"
        anchors.fill: parent
        source: MAIN
    }
}
"""


def palette(dark, highlight="#3daee9"):
    colors = (dict(window="#202326", text="#fcfcfc", base="#141618", button="#292c30", highlight=highlight,
                   link="#1d99f3", placeholder="#a1a9b1")
              if dark else
              dict(window="#eff0f1", text="#232629", base="#ffffff", button="#fcfcfc", highlight=highlight,
                   link="#2980b9", placeholder="#707d8a"))
    pal = QPalette()
    roles = QPalette.ColorRole
    for role, key in ((roles.Window, "window"), (roles.WindowText, "text"), (roles.Base, "base"),
                      (roles.AlternateBase, "base"), (roles.Button, "button"), (roles.ButtonText, "text"),
                      (roles.Text, "text"), (roles.Highlight, "highlight"), (roles.Link, "link"),
                      (roles.PlaceholderText, "placeholder"), (roles.ToolTipBase, "window"), (roles.ToolTipText, "text")):
        pal.setColor(role, QColor(colors[key]))
    pal.setColor(roles.HighlightedText, QColor("#ffffff"))
    return pal


def plain(value):
    """QML values as Python lists, dicts and strings"""
    return value.toVariant() if isinstance(value, QJSValue) else value


class Plasmoid:
    """The widget in an off-screen window, with its settings and warnings at hand"""

    def __init__(self, server_url="", token="", language="cs", dark=True, compact=False, storage=None, view="tasks", shortcut_given=False,
                 size=(380, 660), show_background=True, still=False, highlight="#3daee9"):
        self.app = QGuiApplication.instance() or QGuiApplication(sys.argv[:1])
        self.app.setPalette(palette(dark, highlight))
        QIcon.setThemeSearchPaths(["/usr/share/icons", *QIcon.themeSearchPaths()])
        QIcon.setThemeName("breeze-dark" if dark else "breeze")
        self.warnings = []
        self.engine = QQmlEngine()
        self.engine.addImportPath(str(HERE / "qml-stubs"))
        if storage:
            self.engine.setOfflineStoragePath(str(storage))
        self.engine.warnings.connect(lambda errors: self.warnings.extend(e.toString() for e in errors))
        self.config = QQmlPropertyMap()
        for key, value in (("serverUrl", server_url), ("token", token), ("language", language), ("backgroundOpacity", 85),
                           ("shortcutGiven", shortcut_given), ("showBackground", show_background), ("view", view),
                           ("taskRange", "all"), ("backgroundRange", "week"), ("calendarRange", "all")):
            self.config.insert(key, value)
        context = self.engine.rootContext()
        context.setContextProperty("testConfig", self.config)
        context.setContextProperty("testDark", dark)
        context.setContextProperty("testCompact", compact)
        context.setContextProperty("testStill", still)
        context.setContextProperty("testHighlight", QColor(highlight))
        context.setContextProperty("WIDTH", size[0])
        context.setContextProperty("HEIGHT", size[1])
        context.setContextProperty("MAIN", QUrl.fromLocalFile(str(MAIN_QML)))
        self.component = component = QQmlComponent(self.engine)
        component.setData(WRAPPER, QUrl.fromLocalFile(str(HERE / "wrapper.qml")))
        window = component.create()
        if window is None:
            raise RuntimeError("\n".join(e.toString() for e in component.errors()))
        self._created = window  # keeps the window alive
        self.window = Shiboken.wrapInstance(Shiboken.getCppPointer(window)[0], QQuickWindow)
        self.process(0.2)
        self.root = self.window.findChild(QObject, "plasmoid").property("item")
        if self.root is None:
            raise RuntimeError("main.qml did not load:\n" + "\n".join(self.warnings))
        self.store = self.find("store")

    def find(self, name):
        found = self.window.findChild(QObject, name)
        if found is None:
            raise LookupError(name)
        return found

    def process(self, seconds=0.0):
        end = time.monotonic() + seconds
        while True:
            self.app.processEvents()
            if time.monotonic() >= end:
                break
            time.sleep(0.01)

    def wait(self, condition, seconds=5):
        end = time.monotonic() + seconds
        while not condition():
            if time.monotonic() > end:
                return False
            self.process(0.02)
        self.process(0.05)
        return True

    def call(self, obj, method, *args):
        """Calls a QML function; every argument goes as a QVariant"""
        params = [Q_ARG("QVariant", arg) for arg in args]
        return plain(QMetaObject.invokeMethod(obj, method, Qt.ConnectionType.DirectConnection,
                                              Q_RETURN_ARG("QVariant"), *params))

    def rows(self):
        """What the list shows; checks the list view holds as many rows"""
        rows = self.get(self.store, "shown") or []
        listed = self.window.findChild(QObject, "taskList")
        tasks = [row for row in rows if not row.get("placeholder")]
        if listed is not None and listed.property("count") != len(tasks) + len({row["group"] for row in rows}):
            return []  # not drawn yet
        return tasks

    def get(self, obj, name):
        return plain(obj.property(name))

    def set_config(self, key, value):
        self.config.insert(key, value)
        self.config.valueChanged.emit(key, value)

    def grab(self, path):
        self.process(0.3)
        image = self.window.grabWindow()
        image.save(str(path))
        return image

    def close(self):
        """Window first, then the engine, while the test settings still exist"""
        self.window.close()
        self._created.deleteLater()
        self.process(0.05)
        self.engine.deleteLater()
        self.process(0.05)


if __name__ == "__main__":
    widget = Plasmoid(dark=(sys.argv[2] if len(sys.argv) > 2 else "dark") == "dark")
    widget.grab(sys.argv[1] if len(sys.argv) > 1 else "plasmoid.png")
    print("\n".join(widget.warnings) or "no warnings")
