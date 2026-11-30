import QtQuick
import QtQuick.Layouts
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/look.js" as Look

// One row of an edit window: 'Datum ....... 6. 1. 2006 ›', or a label with a switch
Item {
    id: setting

    property string label
    property string value
    property bool toggle: false        // a switch instead of a value
    property bool checked: false
    property bool clickable: !toggle
    property alias switchItem: sw

    signal clicked()
    signal toggled(bool on)

    Layout.fillWidth: true
    implicitWidth: Kirigami.Units.gridUnit * 13
    implicitHeight: Kirigami.Units.gridUnit * 2
    opacity: enabled ? 1 : 0.5

    HoverHandler {
        id: hover
        cursorShape: setting.clickable || setting.toggle ? Qt.PointingHandCursor : Qt.ArrowCursor
    }

    TapHandler {
        enabled: setting.clickable || setting.toggle
        onTapped: {
            if (setting.toggle)
                setting.toggled(!setting.checked)
            else
                setting.clicked()
        }
    }

    Rectangle {
        anchors.fill: parent
        radius: Kirigami.Units.smallSpacing
        color: Look.fade(Kirigami.Theme.textColor, hover.hovered && (setting.clickable || setting.toggle) ? 0.07 : 0)
    }

    RowLayout {
        anchors.fill: parent
        anchors.leftMargin: Kirigami.Units.smallSpacing
        anchors.rightMargin: Kirigami.Units.smallSpacing
        spacing: Kirigami.Units.smallSpacing * 2

        PlasmaComponents.Label {
            text: setting.label
            elide: Text.ElideRight
            Layout.minimumWidth: implicitWidth
        }

        PlasmaComponents.Label {
            visible: !setting.toggle || setting.value !== ""
            text: setting.value
            font: setting.toggle ? Kirigami.Theme.smallFont : Kirigami.Theme.defaultFont
            elide: Text.ElideRight
            horizontalAlignment: Text.AlignRight
            Layout.fillWidth: true
            opacity: 0.7
        }

        Item {
            visible: setting.toggle && setting.value === ""
            Layout.fillWidth: true
        }

        PlasmaComponents.Switch {
            id: sw
            visible: setting.toggle
            checked: setting.checked
            focusPolicy: Qt.NoFocus
            onToggled: {
                setting.toggled(checked)
                checked = Qt.binding(() => setting.checked)
            }
        }

        PlasmaComponents.Label {
            visible: setting.clickable
            text: "›"
            opacity: 0.5
        }
    }

    Kirigami.Separator {
        anchors.left: parent.left
        anchors.right: parent.right
        anchors.bottom: parent.bottom
        opacity: 0.5
    }
}
