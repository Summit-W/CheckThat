import QtQuick.Layouts
import org.kde.plasma.components as PlasmaComponents

// One of the buttons at the bottom of a panel, all as wide as each other
PlasmaComponents.Button {
    property bool used: true

    visible: used
    Layout.fillWidth: true
    Layout.preferredWidth: 1
}
