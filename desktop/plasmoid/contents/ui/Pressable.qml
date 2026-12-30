import QtQuick
import org.kde.kirigami as Kirigami

import "../code/look.js" as Look

// Something to press: with the mouse, or Tab and then Enter or Space. Shaded under the
// mouse, framed while the keyboard is on it.
Item {
    id: area

    property bool clickable: true
    property real radius: Kirigami.Units.smallSpacing * 1.5
    property real shade: 0.07
    readonly property bool hovered: hover.hovered

    signal clicked()

    activeFocusOnTab: clickable && enabled
    Accessible.role: Accessible.Button
    Accessible.onPressAction: clicked()

    Keys.onPressed: event => {
        if (clickable && (event.key === Qt.Key_Return || event.key === Qt.Key_Enter || event.key === Qt.Key_Space)) {
            event.accepted = true
            clicked()
        }
    }

    HoverHandler {
        id: hover
        cursorShape: area.clickable ? Qt.PointingHandCursor : Qt.ArrowCursor
    }

    TapHandler {
        enabled: area.clickable
        gesturePolicy: TapHandler.WithinBounds   // takes the press, so nothing under a window gets it too
        onTapped: area.clicked()
    }

    Rectangle {
        anchors.fill: parent
        radius: area.radius
        color: Look.fade(Kirigami.Theme.textColor, hover.hovered && area.clickable ? area.shade : 0)
        border.width: area.activeFocus ? 1.5 : 0
        border.color: Kirigami.Theme.highlightColor
    }
}
