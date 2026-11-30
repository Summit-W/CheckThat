import QtQuick
import QtQuick.Controls.impl

// Draws theme icons, for previews. Like Kirigami.Icon, `color` tints the icon
// (IconImage does that with its own `color` property).
Item {
    id: icon
    property var source
    property bool active
    property bool isMask: false
    property color color: "transparent"
    implicitWidth: 22
    implicitHeight: 22

    IconImage {
        anchors.fill: parent
        name: typeof icon.source === "string" ? icon.source : ""
        color: icon.isMask ? icon.color : "transparent"
        sourceSize: Qt.size(icon.width, icon.height)
    }
}
