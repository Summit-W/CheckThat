import QtQuick
import QtQuick.Layouts
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// The add field of the countdowns: type the name, the calendar icon (or Enter)
// opens the countdown window, which needs a date before anything is added.
Rectangle {
    id: bar
    objectName: "countdownAdd"

    property string lang: "cs"
    property alias textField: input

    signal openRequested(string name)

    function open() {
        openRequested(input.text.trim())
    }

    function reset() {
        input.text = ""
    }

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
        objectName: "countdownAddField"
        anchors {
            left: parent.left
            leftMargin: Kirigami.Units.largeSpacing + 2
            right: calendarButton.left
            rightMargin: Kirigami.Units.smallSpacing
            verticalCenter: parent.verticalCenter
        }
        clip: true
        maximumLength: 200
        selectByMouse: true
        color: Kirigami.Theme.textColor
        selectionColor: Kirigami.Theme.highlightColor
        selectedTextColor: Kirigami.Theme.highlightedTextColor
        font.family: Kirigami.Theme.defaultFont.family
        font.pointSize: Kirigami.Theme.defaultFont.pointSize * 1.08
        Accessible.name: Logic.t(bar.lang, "add_countdown_placeholder")

        Keys.onReturnPressed: { if (input.text.trim() !== "") bar.open() }
        Keys.onEnterPressed: { if (input.text.trim() !== "") bar.open() }
        Keys.onEscapePressed: {
            if (input.text !== "")
                bar.reset()
            else
                input.focus = false
        }

        Text {
            objectName: "countdownAddPlaceholder"
            anchors.verticalCenter: parent.verticalCenter
            visible: input.text === "" && input.preeditText === ""
            text: Logic.t(bar.lang, "add_countdown_placeholder")
            color: Look.fade(Kirigami.Theme.textColor, 0.45)
            font: input.font
        }
    }

    Item {
        id: calendarButton
        objectName: "countdownCalendarButton"
        anchors {
            right: parent.right
            rightMargin: Kirigami.Units.smallSpacing
            verticalCenter: parent.verticalCenter
        }
        width: Kirigami.Units.gridUnit * 1.6
        height: width
        Accessible.role: Accessible.Button
        Accessible.name: Logic.t(bar.lang, "date")

        HoverHandler {
            id: calendarHover
            cursorShape: Qt.PointingHandCursor
        }

        TapHandler {
            onTapped: bar.open()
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
            color: Look.fade(Kirigami.Theme.textColor, 0.65)
        }
    }
}
