import QtQuick
import QtQuick.Layouts
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

// A few values to pick one from, under the row they belong to
ColumnLayout {
    id: choices

    property var model: []               // [{value, label}]
    property var value

    signal picked(var value)

    Layout.fillWidth: true
    Layout.leftMargin: Kirigami.Units.gridUnit
    spacing: 0

    function takeFocus() {
        var at = model.findIndex(option => option.value === value)
        options.itemAt(Math.max(0, at))?.forceActiveFocus()
    }

    Component.onCompleted: takeFocus()

    Repeater {
        id: options
        model: choices.model

        PlasmaComponents.RadioButton {
            id: option
            required property var modelData
            required property int index
            objectName: "choice-" + modelData.value
            Layout.fillWidth: true
            text: modelData.label
            checked: choices.value === modelData.value
            Keys.onUpPressed: options.itemAt(index - 1)?.forceActiveFocus()
            Keys.onDownPressed: options.itemAt(index + 1)?.forceActiveFocus()
            Keys.onReturnPressed: choices.picked(modelData.value)
            Keys.onEnterPressed: choices.picked(modelData.value)
            onClicked: {
                checked = Qt.binding(() => choices.value === option.modelData.value)
                choices.picked(modelData.value)
            }
        }
    }
}
