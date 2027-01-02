import QtQuick
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// '⌄ Prošlé 1' above each group; a click folds the group away, as in TickTick
Pressable {
    id: header

    required property string heading     // the group
    property real away: 0                // going away with the last row of its group, as in TaskRow
    property real shut: 0
    property string lang: "cs"
    property var counts: ({})
    property var collapsed: ({})
    readonly property bool folded: collapsed[heading] === true

    signal toggled(string group)

    implicitHeight: Kirigami.Units.gridUnit * 1.9
    height: implicitHeight * (1 - shut)
    clip: shut > 0
    opacity: 1 - away
    transform: Translate {
        x: Logic.ROW_WAY * header.away
    }
    shade: 0
    Accessible.name: Logic.t(lang, "group_" + heading)

    onClicked: toggled(heading)
    Keys.onUpPressed: nextItemInFocusChain(false).forceActiveFocus()
    Keys.onDownPressed: nextItemInFocusChain(true).forceActiveFocus()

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
            text: "›"
            rotation: header.folded ? 0 : 90
            color: Look.fade(Kirigami.Theme.textColor, header.hovered ? 0.8 : 0.45)
            font.pixelSize: Kirigami.Units.gridUnit * 0.95
            font.bold: true

            Behavior on rotation {
                NumberAnimation {
                    duration: Look.change(Kirigami.Units)
                    easing.type: Easing.OutCubic
                }
            }
        }

        Text {
            anchors.verticalCenter: parent.verticalCenter
            text: Logic.t(header.lang, "group_" + header.heading)
            color: Look.fade(Kirigami.Theme.textColor, 0.75)
            font.family: Kirigami.Theme.defaultFont.family
            font.pointSize: Kirigami.Theme.defaultFont.pointSize * 0.95
            font.weight: Font.DemiBold
        }

        Text {
            anchors.verticalCenter: parent.verticalCenter
            // The user's own items only; a day with nothing but background events shows none
            visible: (header.counts[header.heading] || 0) > 0
            text: header.counts[header.heading] || 0
            color: Look.fade(Kirigami.Theme.textColor, 0.4)
            font.family: Kirigami.Theme.defaultFont.family
            font.pointSize: Kirigami.Theme.defaultFont.pointSize * 0.95
        }
    }
}
