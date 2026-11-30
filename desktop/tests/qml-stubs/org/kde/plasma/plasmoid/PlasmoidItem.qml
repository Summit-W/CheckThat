import QtQuick

Item {
    id: item
    property Component fullRepresentation
    property Component compactRepresentation
    property bool expanded: false
    property string toolTipMainText
    property string toolTipSubText
    property real switchWidth
    property real switchHeight
    property bool showCompact: testCompact

    Loader {
        objectName: "representation"
        anchors.fill: parent
        sourceComponent: item.showCompact ? item.compactRepresentation : item.fullRepresentation
    }
}
