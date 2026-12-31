import QtQuick
import org.kde.plasma.plasmoid
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

// In a panel: the logo, with how many items are overdue or due today
MouseArea {
    id: compact

    property var store
    property var plasmoidItem

    hoverEnabled: true
    onClicked: plasmoidItem.expanded = !plasmoidItem.expanded

    Kirigami.Icon {
        anchors.fill: parent
        source: Qt.resolvedUrl("../icons/checkthat.svg")
        isMask: true
        color: Kirigami.Theme.textColor
        active: compact.containsMouse
    }

    Rectangle {
        visible: compact.store.dueCount > 0
        anchors {
            right: parent.right
            bottom: parent.bottom
        }
        height: Math.round(Math.min(parent.width, parent.height) * 0.5)
        width: Math.max(height, badge.implicitWidth + Kirigami.Units.smallSpacing)
        radius: height / 2
        color: Kirigami.Theme.highlightColor

        PlasmaComponents.Label {
            id: badge
            anchors.centerIn: parent
            text: compact.store.dueCount
            color: Kirigami.Theme.highlightedTextColor
            font.pixelSize: Math.max(8, parent.height * 0.7)
        }
    }
}
