import QtQuick
import QtQuick.Layouts
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// The add field, as in TickTick: type a title, the calendar icon opens a window
// with the day, time and reminder; what was picked shows in the field in the
// accent colour. Enter adds the item, Esc drops it.
ColumnLayout {
    id: bar
    objectName: "quickAdd"

    property string lang: "cs"
    property string day: ""       // "2026-11-27", or "" for no date
    property int minutes: -1      // time of day in minutes, or -1 for none
    property string reminder: "none"
    property alias textField: input
    property bool closesOnEscape: false   // Esc is done at once, not only on an empty field

    signal submitted(var fields)
    signal done()             // added, or Esc on an empty field (any field with closesOnEscape)

    spacing: Kirigami.Units.smallSpacing

    function setDay(value) {
        day = value
        if (value === "") {
            minutes = -1
            reminder = "none"
        } else if (!Logic.validReminder(reminder, minutes >= 0)) {
            reminder = "none"
        }
    }

    function setMinutes(value) {
        if (value >= 0 && day === "")
            day = Logic.dayForClock(value, new Date())
        minutes = value
        if (!Logic.validReminder(reminder, minutes >= 0))
            reminder = "none"
    }

    function reset() {
        input.text = ""
        day = ""
        minutes = -1
        reminder = "none"
    }

    function submit() {
        if (input.text.trim() === "")
            return
        var fields = Logic.buildFields(input.text, day, minutes, reminder)
        reset()
        submitted(fields)
        done()
    }

    // The date window exists only while open, so it costs nothing the rest of the time
    function openDate() {
        datePopupLoader.active = true
        datePopupLoader.item.open()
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
            color: Kirigami.Theme.textColor
            selectionColor: Kirigami.Theme.highlightColor
            selectedTextColor: Kirigami.Theme.highlightedTextColor
            font.family: Kirigami.Theme.defaultFont.family
            font.pointSize: Kirigami.Theme.defaultFont.pointSize * 1.08
            Accessible.name: Logic.t(bar.lang, "add_placeholder")

            Keys.onReturnPressed: bar.submit()
            Keys.onEnterPressed: bar.submit()
            Keys.onEscapePressed: event => {
                if (!bar.closesOnEscape && (input.text !== "" || bar.day !== "")) {
                    bar.reset()
                } else {
                    input.focus = false
                    bar.done()
                }
            }

            Text {
                objectName: "quickAddPlaceholder"
                anchors.verticalCenter: parent.verticalCenter
                width: parent.width
                elide: Text.ElideRight
                visible: input.text === "" && input.preeditText === ""
                text: Logic.t(bar.lang, "add_placeholder")
                color: Look.fade(Kirigami.Theme.textColor, 0.45)
                font: input.font
            }
        }

        // What was picked ('Zítra 14:00', a bell for a reminder) and the calendar icon
        Row {
            id: picked
            anchors {
                right: parent.right
                rightMargin: Kirigami.Units.smallSpacing
                verticalCenter: parent.verticalCenter
            }
            spacing: Kirigami.Units.smallSpacing

            Text {
                objectName: "pickedLabel"
                anchors.verticalCenter: parent.verticalCenter
                visible: bar.day !== ""
                text: Logic.pickedLabel(bar.day, bar.minutes, new Date(), bar.lang)
                color: Kirigami.Theme.highlightColor
                font.family: Kirigami.Theme.defaultFont.family
                font.pointSize: Kirigami.Theme.defaultFont.pointSize * 0.95

                TapHandler {
                    onTapped: bar.openDate()
                }
            }

            Kirigami.Icon {
                anchors.verticalCenter: parent.verticalCenter
                visible: bar.reminder !== "none"
                width: Kirigami.Units.iconSizes.small
                height: width
                source: "notifications"
                isMask: true
                color: Kirigami.Theme.highlightColor
            }

            Item {
                id: calendarButton
                objectName: "calendarButton"
                width: Kirigami.Units.gridUnit * 1.6
                height: width
                Accessible.role: Accessible.Button
                Accessible.name: Logic.t(bar.lang, "date")

                HoverHandler {
                    id: calendarHover
                    cursorShape: Qt.PointingHandCursor
                }

                TapHandler {
                    onTapped: bar.openDate()
                }

                Rectangle {
                    anchors.fill: parent
                    radius: Kirigami.Units.smallSpacing
                    color: Look.fade(Kirigami.Theme.textColor, calendarHover.hovered ? 0.1 : 0)
                }

                Kirigami.Icon {
                    anchors.centerIn: parent
                    width: Kirigami.Units.iconSizes.small
                    height: width
                    source: "view-calendar"
                    isMask: true
                    color: bar.day !== "" ? Kirigami.Theme.highlightColor : Look.fade(Kirigami.Theme.textColor, 0.65)
                }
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
        id: datePopupLoader
        active: false
        Layout.preferredHeight: 0
        Layout.preferredWidth: 0

        sourceComponent: DatePopup {
            objectName: "datePopup"
            parent: box
            x: box.width - width
            y: box.height + Kirigami.Units.smallSpacing
            target: bar
            lang: bar.lang
            onClosed: {
                input.forceActiveFocus()
                Qt.callLater(() => datePopupLoader.active = false)
            }
        }
    }
}
