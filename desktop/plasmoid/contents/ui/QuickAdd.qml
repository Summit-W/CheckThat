import QtQuick
import QtQuick.Layouts
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// The add field, as in TickTick: type a title with a day and time in it; what was
// recognized shows in the field in the accent colour. Enter adds the item, Esc drops it.
// The calendar icon opens the whole form with the text typed so far.
ColumnLayout {
    id: bar
    objectName: "quickAdd"

    property string lang: "cs"
    property string day: ""              // the day it adds to (open in the calendar), "" for none
    readonly property string recognized: Logic.recognizedLabel(input.text, new Date(), lang, day)
    readonly property string placeholder: day !== "" ? Logic.addOnText(day, lang) : Logic.t(lang, "add_placeholder")
    property alias textField: input
    property bool closesOnEscape: false   // Esc is done at once, not only on an empty field

    signal submitted(var fields)
    signal escaped()          // Esc on an empty field
    signal done()             // added, or Esc on an empty field (any field with closesOnEscape)

    spacing: Kirigami.Units.smallSpacing

    function reset() {
        input.text = ""
    }

    function add(form) {
        var fields = Logic.newFields(form, undefined, new Date(), lang)
        reset()
        submitted(fields)
        done()
    }

    function submit() {
        if (input.text.trim() !== "")
            add(Logic.newForm(input.text, day, new Date(), lang))
    }

    // The form exists only while open, so it costs nothing the rest of the time
    function openForm() {
        formLoader.active = true
        formLoader.item.fill("", Logic.newForm(input.text, day, new Date(), lang))
        formLoader.item.open()
    }

    Rectangle {
        id: box
        Layout.fillWidth: true
        implicitHeight: Kirigami.Units.gridUnit * 2.3
        radius: Kirigami.Units.smallSpacing * 2
        color: Look.fade(Kirigami.Theme.textColor, 0.05)
        border.width: input.activeFocus ? 1.5 : 1
        border.color: input.activeFocus ? Kirigami.Theme.highlightColor : Look.fade(Kirigami.Theme.textColor, 0.15)

        TapHandler {
            onTapped: input.forceActiveFocus()
        }

        HoverHandler {
            cursorShape: Qt.IBeamCursor
        }

        TextInput {
            id: input
            objectName: "quickAddField"
            anchors {
                left: parent.left
                leftMargin: Kirigami.Units.largeSpacing + 2
                right: picked.left
                rightMargin: Kirigami.Units.smallSpacing
                verticalCenter: parent.verticalCenter
            }
            clip: true
            maximumLength: 500
            selectByMouse: true
            activeFocusOnTab: true
            color: Kirigami.Theme.textColor
            selectionColor: Kirigami.Theme.highlightColor
            selectedTextColor: Kirigami.Theme.highlightedTextColor
            font.family: Kirigami.Theme.defaultFont.family
            font.pointSize: Kirigami.Theme.defaultFont.pointSize * 1.08
            Accessible.name: bar.placeholder

            Keys.onReturnPressed: bar.submit()
            Keys.onEnterPressed: bar.submit()
            Keys.onEscapePressed: event => {
                if (!bar.closesOnEscape && input.text !== "") {
                    bar.reset()
                } else {
                    input.focus = false
                    bar.escaped()
                    bar.done()
                }
            }

            Text {
                objectName: "quickAddPlaceholder"
                anchors.verticalCenter: parent.verticalCenter
                width: parent.width
                elide: Text.ElideRight
                visible: input.text === "" && input.preeditText === ""
                text: bar.placeholder
                color: Look.fade(Kirigami.Theme.textColor, 0.45)
                font: input.font
            }
        }

        // What was recognized ('Zítra 14:00') and the calendar icon
        Row {
            id: picked
            anchors {
                right: parent.right
                rightMargin: Kirigami.Units.smallSpacing
                verticalCenter: parent.verticalCenter
            }
            spacing: Kirigami.Units.smallSpacing

            Text {
                objectName: "recognizedLabel"
                anchors.verticalCenter: parent.verticalCenter
                visible: bar.recognized !== ""
                width: Math.min(implicitWidth, box.width * 0.45)
                elide: Text.ElideRight
                text: bar.recognized
                color: Kirigami.Theme.highlightColor
                font.family: Kirigami.Theme.defaultFont.family
                font.pointSize: Kirigami.Theme.defaultFont.pointSize * 0.95
                Accessible.name: Logic.t(bar.lang, "recognized") + " " + text
            }

            IconPressable {
                objectName: "calendarButton"
                icon: "view-calendar"
                name: Logic.t(bar.lang, "add_task")
                tint: bar.recognized !== "" ? Kirigami.Theme.highlightColor : Look.fade(Kirigami.Theme.textColor, 0.65)
                onClicked: bar.openForm()
            }
        }
    }

    Text {
        Layout.alignment: Qt.AlignRight
        Layout.rightMargin: Kirigami.Units.smallSpacing
        visible: input.activeFocus && input.text.trim() !== ""
        text: Logic.t(bar.lang, "add_hint")
        color: Look.fade(Kirigami.Theme.textColor, 0.4)
        font: Kirigami.Theme.smallFont
    }

    Loader {
        id: formLoader
        active: false
        Layout.preferredHeight: 0
        Layout.preferredWidth: 0

        sourceComponent: TaskDialog {
            objectName: "taskDialog"
            parent: box
            x: Math.round((box.width - width) / 2)
            y: box.height + Kirigami.Units.smallSpacing
            lang: bar.lang
            onSaveRequested: form => bar.add(form)
            onClosed: {
                input.forceActiveFocus()
                Qt.callLater(() => formLoader.active = false)
            }
        }
    }
}
