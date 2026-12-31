import QtQuick
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// 'Dokončeno: Nákup   Vrátit zpět', for six seconds after an item is ticked off or deleted
Rectangle {
    id: bar
    objectName: "undoBar"

    property string lang: "cs"
    property var undo: null
    property string label

    signal clicked()

    // (the text stays while the bar fades away)
    onUndoChanged: {
        if (undo)
            label = undo.text
    }

    implicitHeight: Math.max(Kirigami.Units.gridUnit * 2.3, text.implicitHeight + Kirigami.Units.largeSpacing * 2)
    radius: Kirigami.Units.smallSpacing * 2
    color: Kirigami.Theme.backgroundColor
    opacity: undo ? 1 : 0
    visible: opacity > 0
    enabled: undo !== null
    Accessible.role: Accessible.AlertMessage
    Accessible.name: label

    // Comes up from below and goes back
    transform: Translate {
        y: (1 - bar.opacity) * bar.height / 2
    }

    Behavior on opacity {
        NumberAnimation {
            duration: bar.undo ? Look.appear(Kirigami.Units) : Look.vanish(Kirigami.Units)
            easing.type: Easing.OutCubic
        }
    }

    // Lighter (or darker) than the card
    Rectangle {
        anchors.fill: parent
        radius: bar.radius
        color: Look.fade(Kirigami.Theme.textColor, 0.14)
    }

    Text {
        id: text
        anchors {
            left: parent.left
            leftMargin: Kirigami.Units.largeSpacing
            right: button.left
            rightMargin: Kirigami.Units.smallSpacing
            verticalCenter: parent.verticalCenter
        }
        text: bar.label
        textFormat: Text.PlainText
        wrapMode: Text.Wrap
        maximumLineCount: 2
        elide: Text.ElideRight
        color: Kirigami.Theme.textColor
        font: Kirigami.Theme.defaultFont
    }

    Pressable {
        id: button
        objectName: "undoButton"
        anchors {
            right: parent.right
            rightMargin: Kirigami.Units.smallSpacing
            verticalCenter: parent.verticalCenter
        }
        width: action.implicitWidth + Kirigami.Units.largeSpacing * 2
        height: Kirigami.Units.gridUnit * 1.7
        shade: 0.1
        Accessible.name: action.text
        onClicked: bar.clicked()

        Text {
            id: action
            anchors.centerIn: parent
            text: Logic.t(bar.lang, "undo")
            color: Kirigami.Theme.highlightColor
            font.family: Kirigami.Theme.defaultFont.family
            font.pointSize: Kirigami.Theme.defaultFont.pointSize
            font.weight: Font.DemiBold
        }
    }
}
