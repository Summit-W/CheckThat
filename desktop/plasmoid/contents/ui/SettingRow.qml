import QtQuick
import QtQuick.Layouts
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

// One row of an edit window or of the settings: 'Datum ....... 6. 1. 2006 ›', a label with
// a switch, or a label with a text under it
Pressable {
    id: setting

    property string icon
    property string label
    property string sub                // under the label
    property color subColor: Kirigami.Theme.textColor
    property string value
    property bool toggle: false        // a switch instead of a value
    property bool checked: false
    property bool arrow: clickable && !toggle
    property alias switchItem: sw

    signal toggled(bool on)

    Layout.fillWidth: true
    implicitWidth: Kirigami.Units.gridUnit * 13
    implicitHeight: Math.max(Kirigami.Units.gridUnit * 2, texts.implicitHeight + Kirigami.Units.smallSpacing * 3)
    radius: Kirigami.Units.smallSpacing
    opacity: enabled ? 1 : 0.5
    Accessible.role: toggle ? Accessible.CheckBox : Accessible.Button
    Accessible.name: value !== "" ? label + ": " + value : label
    Accessible.description: sub
    Accessible.checked: checked

    onClicked: {
        if (toggle)
            toggled(!checked)
    }

    RowLayout {
        anchors.fill: parent
        anchors.leftMargin: Kirigami.Units.smallSpacing
        anchors.rightMargin: Kirigami.Units.smallSpacing
        spacing: Kirigami.Units.smallSpacing * 2

        Kirigami.Icon {
            visible: setting.icon !== ""
            source: setting.icon
            isMask: true
            color: Kirigami.Theme.textColor
            opacity: 0.7
            Layout.preferredWidth: Kirigami.Units.iconSizes.small
            Layout.preferredHeight: Kirigami.Units.iconSizes.small
            Layout.rightMargin: Kirigami.Units.smallSpacing
        }

        ColumnLayout {
            id: texts
            spacing: 0
            Layout.fillWidth: setting.sub !== ""

            PlasmaComponents.Label {
                text: setting.label
                elide: Text.ElideRight
                Layout.minimumWidth: setting.sub !== "" ? 0 : implicitWidth
                Layout.fillWidth: setting.sub !== ""
            }

            PlasmaComponents.Label {
                visible: setting.sub !== ""
                text: setting.sub
                textFormat: Text.PlainText
                font: Kirigami.Theme.smallFont
                color: setting.subColor
                wrapMode: Text.Wrap
                Layout.fillWidth: true
                opacity: 0.7
            }
        }

        PlasmaComponents.Label {
            visible: setting.value !== ""
            text: setting.value
            font: setting.toggle ? Kirigami.Theme.smallFont : Kirigami.Theme.defaultFont
            elide: Text.ElideRight
            horizontalAlignment: Text.AlignRight
            Layout.fillWidth: true
            opacity: 0.7
        }

        Item {
            visible: setting.value === "" && setting.sub === ""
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
            visible: setting.arrow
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
