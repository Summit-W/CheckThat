import QtQuick
import org.kde.kirigami as Kirigami

import "../code/look.js" as Look

// An icon to press, as large as a finger needs (the gear, the arrow back, the calendar)
Pressable {
    id: button

    property string icon
    property string name          // for screen readers
    property color tint: Look.fade(Kirigami.Theme.textColor, 0.7)
    property real iconSize: Kirigami.Units.iconSizes.small

    implicitWidth: Kirigami.Units.gridUnit * 1.6
    implicitHeight: implicitWidth
    shade: 0.1
    Accessible.name: name

    Kirigami.Icon {
        anchors.centerIn: parent
        width: button.iconSize
        height: width
        source: button.icon
        isMask: true
        color: button.tint
    }
}
