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

    RowLayout {
        Layout.fillWidth: true

        PlasmaComponents.ToolButton {
            icon.name: "go-previous"
            display: QQC2.AbstractButton.IconOnly
            text: "‹"
            focusPolicy: Qt.NoFocus
            onClicked: grid.shift(-1)
        }

        Kirigami.Heading {
            Layout.fillWidth: true
            level: 4
            horizontalAlignment: Text.AlignHCenter
            text: Logic.t(grid.lang, "months")[grid.month - 1]
        }

        QQC2.SpinBox {
            objectName: "yearBox"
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
            icon.name: "go-next"
            display: QQC2.AbstractButton.IconOnly
            text: "›"
            focusPolicy: Qt.NoFocus
            onClicked: grid.shift(1)
        }
    }

    GridLayout {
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
                Layout.preferredWidth: Kirigami.Units.gridUnit * 1.8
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
                    border.width: 1
                    visible: dayButton.modelData.day === grid.today && !dayButton.checked
                }
            }
        }
    }
}
