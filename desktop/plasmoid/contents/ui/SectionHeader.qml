import QtQuick
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// '⌄ Prošlé 1' above each group; a click folds the group away, as in TickTick
Item {
    id: header

    required property string section
    property string lang: "cs"
    property var counts: ({})
    property var collapsed: ({})
    readonly property bool folded: collapsed[section] === true

    signal toggled(string group)

    implicitHeight: Kirigami.Units.gridUnit * 1.9
    Accessible.role: Accessible.Button
    Accessible.name: Logic.t(lang, "group_" + section)

    HoverHandler {
        id: hover
        cursorShape: Qt.PointingHandCursor
    }

    TapHandler {
        onTapped: header.toggled(header.section)
    }

    Row {
        anchors {
            left: parent.left
            bottom: parent.bottom
            bottomMargin: Kirigami.Units.smallSpacing
        }
        spacing: Kirigami.Units.smallSpacing * 1.5

        Text {
            anchors.verticalCenter: parent.verticalCenter
            width: Kirigami.Units.gridUnit * 0.8
            horizontalAlignment: Text.AlignHCenter
            text: header.folded ? "›" : "⌄"
            color: Look.fade(Kirigami.Theme.textColor, hover.hovered ? 0.8 : 0.45)
            font.pixelSize: Kirigami.Units.gridUnit * 0.75
            font.bold: true
        }

        Text {
            anchors.verticalCenter: parent.verticalCenter
            text: Logic.t(header.lang, "group_" + header.section)
            color: Look.fade(Kirigami.Theme.textColor, 0.75)
            font.family: Kirigami.Theme.defaultFont.family
            font.pointSize: Kirigami.Theme.defaultFont.pointSize * 0.95
            font.weight: Font.DemiBold
        }

        Text {
            anchors.verticalCenter: parent.verticalCenter
            // The user's own items only; a day with nothing but background events shows none
            visible: (header.counts[header.section] || 0) > 0
            text: header.counts[header.section] || 0
            color: Look.fade(Kirigami.Theme.textColor, 0.4)
            font.family: Kirigami.Theme.defaultFont.family
            font.pointSize: Kirigami.Theme.defaultFont.pointSize * 0.95
        }
    }
}
