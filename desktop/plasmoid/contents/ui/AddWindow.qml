import QtQuick
import QtQuick.Window
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// Only the add field, in a small window above the others: the keyboard shortcut opens it
// when the widget is on the desktop. The window manager puts it on the active screen.
// Enter adds the item and closes it, Esc closes it. The calendar icon opens the whole form: the window grows to it.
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

    readonly property TaskDialog form: formLoader.item
    readonly property bool formShown: form !== null && form.shown
    property real tall: formShown ? Math.max(add.implicitHeight, Math.min(form.natural, Screen.desktopAvailableHeight * Logic.SHEET_MOST))
                                  : add.implicitHeight + 2 * Kirigami.Units.largeSpacing
    Behavior on tall {
        enabled: win.visible
        NumberAnimation {
            duration: win.formShown ? Look.appear(Kirigami.Units) : Look.vanish(Kirigami.Units)
            easing.type: Easing.OutCubic
        }
    }

    width: frame.implicitWidth
    height: Math.ceil(tall)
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
        radius: Kirigami.Units.gridUnit * 0.5
        color: Kirigami.Theme.backgroundColor
        border.width: 1
        border.color: Look.fade(Kirigami.Theme.textColor, 0.2)

        QuickAdd {
            id: add
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.top: parent.top
            anchors.margins: Kirigami.Units.largeSpacing
            visible: !win.formShown
            lang: win.lang
            closesOnEscape: true
            onSubmitted: fields => win.submitted(fields)
            onFormRequested: form => {
                formLoader.active = true
                win.form.fill("", form)
                win.form.open()
            }
            onDone: win.close()
        }

        Loader {
            id: formLoader
            anchors.fill: parent
            active: false
            sourceComponent: TaskDialog {
                objectName: "taskDialog"
                still: true
                radius: frame.radius
                lang: win.lang
                onSaveRequested: form => add.add(form)
                onGone: {
                    add.textField.forceActiveFocus()
                    Qt.callLater(() => formLoader.active = false)
                }
            }
        }
    }
}
