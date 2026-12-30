import QtQuick
import QtQuick.Window
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// Only the add field, in a small window above the others: the keyboard shortcut opens it
// when the widget is on the desktop. The window manager puts it on the active screen.
// Enter adds the item and closes it, Esc closes it.
Window {
    id: win
    objectName: "addWindow"

    property string lang: "cs"

    signal submitted(var fields)
    signal closed()

    function summon() {
        visible = true
        raise()
        requestActivate()
        add.textField.forceActiveFocus()
    }

    width: frame.implicitWidth
    height: frame.implicitHeight
    flags: Qt.Dialog | Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint
    transientParent: null
    color: "transparent"
    title: Logic.t(lang, "add_placeholder")

    onVisibleChanged: {
        if (!visible)
            closed()
    }

    Rectangle {
        id: frame
        anchors.fill: parent
        implicitWidth: Kirigami.Units.gridUnit * 24
        implicitHeight: add.implicitHeight + 2 * Kirigami.Units.largeSpacing
        radius: Kirigami.Units.gridUnit * 0.5
        color: Kirigami.Theme.backgroundColor
        border.width: 1
        border.color: Look.fade(Kirigami.Theme.textColor, 0.2)

        QuickAdd {
            id: add
            anchors.fill: parent
            anchors.margins: Kirigami.Units.largeSpacing
            lang: win.lang
            closesOnEscape: true
            onSubmitted: fields => win.submitted(fields)
            onDone: win.close()
        }
    }
}
