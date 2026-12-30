import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic

// 'Začátek   [so 2. 1.] [8:00]': a day and a time to pick, and for the end ✕ to take it away
Item {
    id: moment

    property string lang: "cs"
    property string label
    property string day              // "2026-11-27", or "" for no date
    property int minutes: -1         // -1: all day, no time to show
    property bool removable: false
    property alias dayButton: dayField
    property alias timeButton: timeField

    signal dayClicked()
    signal timeClicked()
    signal removed()

    Layout.fillWidth: true
    implicitWidth: Kirigami.Units.gridUnit * 13
    implicitHeight: row.implicitHeight + Kirigami.Units.smallSpacing * 2

    RowLayout {
        id: row
        anchors.left: parent.left
        anchors.right: parent.right
        anchors.leftMargin: Kirigami.Units.smallSpacing
        anchors.rightMargin: Kirigami.Units.smallSpacing
        anchors.verticalCenter: parent.verticalCenter
        spacing: Kirigami.Units.smallSpacing

        PlasmaComponents.Label {
            text: moment.label
            elide: Text.ElideRight
            Layout.fillWidth: true
        }

        PlasmaComponents.Button {
            id: dayField
            text: moment.day !== "" ? Logic.dayLabel(moment.day, new Date(), moment.lang) : Logic.t(moment.lang, "no_date")
            Accessible.name: moment.label + ": " + text
            onClicked: moment.dayClicked()
        }

        PlasmaComponents.Button {
            id: timeField
            visible: moment.minutes >= 0
            text: Logic.clockText(Math.max(0, moment.minutes))
            Accessible.name: moment.label + ": " + text
            onClicked: moment.timeClicked()
        }

        PlasmaComponents.ToolButton {
            visible: moment.removable
            icon.name: "edit-delete-remove"
            display: QQC2.AbstractButton.IconOnly
            text: Logic.t(moment.lang, "remove_end")
            onClicked: moment.removed()
        }
    }

    Kirigami.Separator {
        anchors.left: parent.left
        anchors.right: parent.right
        anchors.bottom: parent.bottom
        opacity: 0.5
    }
}
