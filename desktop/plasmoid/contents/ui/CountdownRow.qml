import QtQuick
import org.kde.kirigami as Kirigami

import "../code/look.js" as Look

// One countdown: a round icon (a cake for birthdays, fireworks for the rest, in
// the Android app's colours), the name with '28. 12. · bude 21' under it, and
// the days left on the right.
Item {
    id: row

    required property string countdownId
    required property string name
    required property string sub
    required property int days
    required property string word
    required property bool birthday

    signal openRequested(string countdownId)

    implicitHeight: Math.max(Kirigami.Units.gridUnit * 2.8, texts.implicitHeight + Kirigami.Units.smallSpacing * 3)

    HoverHandler {
        id: hover
        cursorShape: Qt.PointingHandCursor
    }

    TapHandler {
        onTapped: row.openRequested(row.countdownId)
    }

    Rectangle {
        anchors.fill: parent
        anchors.bottomMargin: 1
        radius: Kirigami.Units.smallSpacing * 1.5
        color: Look.fade(Kirigami.Theme.textColor, hover.hovered ? 0.05 : 0)
    }

    Rectangle {
        id: badge
        objectName: "countdownIcon"
        anchors.left: parent.left
        anchors.leftMargin: Kirigami.Units.smallSpacing
        anchors.verticalCenter: parent.verticalCenter
        width: Kirigami.Units.gridUnit * 1.7
        height: width
        radius: width / 2
        color: row.birthday ? "#2E8C86" : "#B8466F"

        Kirigami.Icon {
            anchors.centerIn: parent
            width: Kirigami.Units.iconSizes.small
            height: width
            source: row.birthday ? "view-calendar-birthday" : "view-calendar-special-occasion"
            isMask: true
            color: "white"
        }
    }

    Column {
        id: texts
        anchors {
            left: badge.right
            leftMargin: Kirigami.Units.largeSpacing
            right: number.left
            rightMargin: Kirigami.Units.largeSpacing
            verticalCenter: parent.verticalCenter
        }
        spacing: 1

        Text {
            width: parent.width
            text: row.name
            textFormat: Text.PlainText
            elide: Text.ElideRight
            color: Kirigami.Theme.textColor
            font.family: Kirigami.Theme.defaultFont.family
            font.pointSize: Kirigami.Theme.defaultFont.pointSize * 1.08
        }

        Text {
            width: parent.width
            text: row.sub
            textFormat: Text.PlainText
            elide: Text.ElideRight
            color: Look.fade(Kirigami.Theme.textColor, 0.5)
            font: Kirigami.Theme.smallFont
        }
    }

    Column {
        id: number
        anchors.right: parent.right
        anchors.rightMargin: Kirigami.Units.smallSpacing
        anchors.verticalCenter: parent.verticalCenter

        Text {
            anchors.right: parent.right
            text: row.days
            color: Kirigami.Theme.highlightColor
            font.family: Kirigami.Theme.defaultFont.family
            font.pointSize: Kirigami.Theme.defaultFont.pointSize * 1.5
            font.weight: Font.DemiBold
        }

        Text {
            anchors.right: parent.right
            text: row.word
            color: Look.fade(Kirigami.Theme.textColor, 0.55)
            font: Kirigami.Theme.smallFont
        }
    }

    Rectangle {
        anchors {
            left: texts.left
            right: parent.right
            bottom: parent.bottom
        }
        height: 1
        color: Look.fade(Kirigami.Theme.textColor, 0.07)
    }
}
