import QtQuick
import org.kde.kirigami as Kirigami

import "../code/look.js" as Look

// Colours to pick from, eight in a row; one stop for Tab, the arrows change the colour
Item {
    id: picker

    property var choices: []             // [{color, palette, name}]
    property int selected: -1

    signal picked(var choice)

    readonly property int columns: 8
    readonly property real cell: Math.min(width / columns, Kirigami.Units.gridUnit * 2)

    implicitHeight: Math.ceil(choices.length / columns) * cell
    activeFocusOnTab: true
    Accessible.role: Accessible.RadioButton
    Accessible.name: selected >= 0 ? choices[selected].name : ""

    function pick(index) {
        if (index >= 0 && index < choices.length)
            picked(choices[index])
    }

    Keys.onLeftPressed: pick(selected - 1)
    Keys.onRightPressed: pick(selected + 1)
    Keys.onUpPressed: pick(selected - columns)
    Keys.onDownPressed: pick(selected + columns)

    Repeater {
        model: picker.choices

        Rectangle {
            required property int index
            required property var modelData
            readonly property bool on: index === picker.selected

            objectName: "color" + index
            x: (index % picker.columns) * picker.width / picker.columns + (picker.width / picker.columns - width) / 2
            y: Math.floor(index / picker.columns) * picker.cell + 1
            width: picker.cell - 2
            height: width
            radius: width / 2
            color: "transparent"
            border.width: on ? 2 : 0
            border.color: picker.activeFocus ? Kirigami.Theme.highlightColor : Kirigami.Theme.textColor

            Rectangle {
                anchors.fill: parent
                anchors.margins: 4
                radius: width / 2
                color: parent.modelData.color
                scale: hover.hovered ? 1.1 : 1
            }

            HoverHandler {
                id: hover
                cursorShape: Qt.PointingHandCursor
            }

            TapHandler {
                onTapped: {
                    picker.forceActiveFocus()
                    picker.pick(parent.index)
                }
            }
        }
    }
}
