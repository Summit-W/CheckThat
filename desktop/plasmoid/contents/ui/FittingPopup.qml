import QtQuick
import QtQuick.Window
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

// A window over the widget that never gets cut off: it is kept within the surface the
// widget is drawn on (the whole screen on the desktop), and where that surface is small
// (a panel's popup, the add window) it opens as a window of its own.
PlasmaComponents.Popup {
    id: popup

    readonly property var surface: parent ? parent.Window.window : null
    // Less than the tallest edit window takes with its calendar unfolded
    readonly property bool ownWindow: "popupType" in popup && surface !== null
                                      && (surface.width < Kirigami.Units.gridUnit * 22 || surface.height < Kirigami.Units.gridUnit * 42)

    margins: ownWindow ? -1 : 0

    // popupType came with Qt 6.8, so it can't be written as a property here. It has to be
    // set before the popup opens. 1 is Popup.Window, 0 Popup.Item.
    Component.onCompleted: {
        if ("popupType" in popup)
            popup.popupType = Qt.binding(() => popup.ownWindow ? 1 : 0)
    }
}
