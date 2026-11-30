import QtQuick
import QtQuick.Controls as T
import QtQuick.Controls.impl

T.ToolButton {
    id: control
    implicitWidth: 32
    implicitHeight: 32
    background: Rectangle {
        radius: control.height / 2 > 14 ? 4 : 3
        color: control.checked ? "#3daee9" : (control.hovered ? (testDark ? "#3a3f44" : "#e3e5e7") : "transparent")
    }
    contentItem: Item {
        IconImage {
            anchors.centerIn: parent
            visible: control.display === T.AbstractButton.IconOnly && control.icon.name !== ""
            name: control.icon.name
            width: 16
            height: 16
            sourceSize: Qt.size(16, 16)
        }
        Text {
            anchors.centerIn: parent
            visible: control.display !== T.AbstractButton.IconOnly || control.icon.name === ""
            text: control.text
            color: control.checked ? "#ffffff" : (testDark ? "#fcfcfc" : "#232629")
            font: control.font
        }
    }
}
