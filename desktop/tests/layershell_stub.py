"""A stand-in for KDE's org.kde.layershell QML module (layer-shell-qt), so the
widget's CornerWindow.qml loads in tests. It only records what is set."""

from enum import IntEnum

from PySide6.QtCore import Property, QEnum, QObject, Signal
from PySide6.QtQml import QmlAttached, QmlElement, QmlUncreatable

QML_IMPORT_NAME = "org.kde.layershell"
QML_IMPORT_MAJOR_VERSION = 1
QML_IMPORT_MINOR_VERSION = 0


class LayerShellWindow(QObject):
    changed = Signal()

    def __init__(self, parent=None):
        super().__init__(parent)
        self._values = {"anchors": 0, "scope": "", "exclusionZone": 0, "layer": 2, "keyboardInteractivity": 2}

    def _get(name):
        return lambda self: self._values[name]

    def _set(name):
        def setter(self, value):
            self._values[name] = value
            self.changed.emit()
        return setter

    anchors = Property(int, _get("anchors"), _set("anchors"), notify=changed)
    scope = Property(str, _get("scope"), _set("scope"), notify=changed)
    exclusionZone = Property(int, _get("exclusionZone"), _set("exclusionZone"), notify=changed)
    layer = Property(int, _get("layer"), _set("layer"), notify=changed)
    keyboardInteractivity = Property(int, _get("keyboardInteractivity"), _set("keyboardInteractivity"), notify=changed)


@QmlElement
@QmlUncreatable("only attached")
@QmlAttached(LayerShellWindow)
class Window(QObject):
    @QEnum
    class Anchor(IntEnum):
        AnchorNone = 0
        AnchorTop = 1
        AnchorBottom = 2
        AnchorLeft = 4
        AnchorRight = 8

    @QEnum
    class Layer(IntEnum):
        LayerBackground = 0
        LayerBottom = 1
        LayerTop = 2
        LayerOverlay = 3

    @QEnum
    class KeyboardInteractivity(IntEnum):
        KeyboardInteractivityNone = 0
        KeyboardInteractivityExclusive = 1
        KeyboardInteractivityOnDemand = 2

    @staticmethod
    def qmlAttachedProperties(self, o):
        attached = LayerShellWindow(o)
        made.append(attached)
        return attached


made = []  # every window's layer-shell settings, newest last (for the tests)
