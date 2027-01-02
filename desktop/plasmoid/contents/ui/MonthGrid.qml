import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic

// A month to pick a day from, with the year as a number to type or scroll
// (birthdays go far back). Used by the countdown and the task windows.
ColumnLayout {
    id: grid

    property string lang: "cs"
    property string selected: ""     // "2006-01-06"
    property bool withYear: true
    property int year: 2026
    property int month: 1
    property string today: Logic.isoDay(new Date())

    signal picked(string day)

    readonly property bool narrow: width < Kirigami.Units.gridUnit * 15
    readonly property real cell: Math.min(Kirigami.Units.gridUnit * 1.8, Math.floor(width / 7))

    // The day the arrow keys are on (Page Up and Page Down go by a month, Enter picks it)
    property string cursor: selected || today

    function moveCursor(days) {
        var next = Logic.parseDay(cursor)
        next.setDate(next.getDate() + days)
        cursor = Logic.isoDay(next)
        show(cursor)
    }

    spacing: Kirigami.Units.smallSpacing

    function show(day) {
        var shown = day !== "" ? Logic.parseDay(day) : new Date()
        year = shown.getFullYear()
        month = shown.getMonth() + 1
    }

    function shift(months) {
        var index = year * 12 + month - 1 + months
        year = Math.floor(index / 12)
        month = index % 12 + 1
    }

    Component.onCompleted: show(selected)

    GridLayout {
        Layout.fillWidth: true
        columns: 4

        PlasmaComponents.ToolButton {
            Layout.row: 0
            Layout.column: 0
            icon.name: "go-previous"
            display: QQC2.AbstractButton.IconOnly
            text: "‹"
            Accessible.name: Logic.t(grid.lang, "months")[(grid.month + 10) % 12]
            onClicked: grid.shift(-1)
        }

        Kirigami.Heading {
            Layout.row: 0
            Layout.column: 1
            Layout.columnSpan: yearBox.visible && !grid.narrow ? 1 : 2
            Layout.fillWidth: true
            level: 4
            horizontalAlignment: Text.AlignHCenter
            text: Logic.t(grid.lang, "months")[grid.month - 1]
        }

        // (in a narrow panel under the month)
        QQC2.SpinBox {
            id: yearBox
            objectName: "yearBox"
            Layout.row: grid.narrow ? 1 : 0
            Layout.column: grid.narrow ? 0 : 2
            Layout.columnSpan: grid.narrow ? 4 : 1
            Layout.alignment: Qt.AlignHCenter
            visible: grid.withYear
            from: 1900
            to: 2200
            value: grid.year
            editable: true
            textFromValue: (value, locale) => String(value)
            valueFromText: (text, locale) => parseInt(text, 10) || grid.year
            onValueModified: grid.year = value
        }

        PlasmaComponents.ToolButton {
            Layout.row: 0
            Layout.column: 3
            icon.name: "go-next"
            display: QQC2.AbstractButton.IconOnly
            text: "›"
            Accessible.name: Logic.t(grid.lang, "months")[grid.month % 12]
            onClicked: grid.shift(1)
        }
    }

    GridLayout {
        id: days
        objectName: "monthDays"
        activeFocusOnTab: true
        Accessible.role: Accessible.Table
        Accessible.name: Logic.dayLabel(grid.cursor, new Date(), grid.lang)
        Keys.onLeftPressed: grid.moveCursor(-1)
        Keys.onRightPressed: grid.moveCursor(1)
        Keys.onUpPressed: grid.moveCursor(-7)
        Keys.onDownPressed: grid.moveCursor(7)
        Keys.onReturnPressed: grid.picked(grid.cursor)
        Keys.onEnterPressed: grid.picked(grid.cursor)
        Keys.onSpacePressed: grid.picked(grid.cursor)
        Keys.onPressed: event => {
            if (event.key === Qt.Key_PageUp || event.key === Qt.Key_PageDown) {
                event.accepted = true
                grid.moveCursor(event.key === Qt.Key_PageUp ? -28 : 28)
            }
        }
        Layout.alignment: Qt.AlignHCenter
        columns: 7
        rowSpacing: 0
        columnSpacing: 0

        WheelHandler {
            onWheel: event => grid.shift(event.angleDelta.y > 0 ? -1 : 1)
        }

        Repeater {
            model: Logic.t(grid.lang, "weekdays")

            PlasmaComponents.Label {
                required property string modelData
                Layout.fillWidth: true
                horizontalAlignment: Text.AlignHCenter
                text: modelData
                font: Kirigami.Theme.smallFont
                opacity: 0.6
            }
        }

        Repeater {
            model: Logic.monthDays(grid.year, grid.month)

            PlasmaComponents.ToolButton {
                id: dayButton
                required property var modelData
                Layout.preferredWidth: grid.cell
                Layout.preferredHeight: Kirigami.Units.gridUnit * 1.8
                text: modelData.number
                checked: grid.selected === modelData.day
                opacity: modelData.inMonth ? 1 : 0.5
                focusPolicy: Qt.NoFocus
                onClicked: grid.picked(modelData.day)

                Rectangle {
                    anchors.centerIn: parent
                    width: Math.min(parent.width, parent.height) - Kirigami.Units.smallSpacing
                    height: width
                    radius: width / 2
                    color: "transparent"
                    border.color: Kirigami.Theme.highlightColor
                    readonly property bool onCursor: days.activeFocus && dayButton.modelData.day === grid.cursor
                    border.width: onCursor ? 2 : 1
                    visible: onCursor || (dayButton.modelData.day === grid.today && !dayButton.checked)
                }
            }
        }
    }
}
