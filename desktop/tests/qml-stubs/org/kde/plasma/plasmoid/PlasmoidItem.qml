import QtQuick

Item {
    id: item
    property Component fullRepresentation
    property Component compactRepresentation
    property bool expanded: false
    property bool hideOnWindowDeactivate: true
    property string toolTipMainText
    property string toolTipSubText
    property real switchWidth
    property real switchHeight
    property bool showCompact: testCompact
    property bool activationTogglesExpanded: true
    readonly property Item fullRepresentationItem: representation.item && !showCompact ? representation.item : expandedFull.item

    // in a panel, the popup's content while expanded
    Loader {
        id: expandedFull
        active: item.showCompact && item.expanded
        sourceComponent: item.fullRepresentation
    }

    Loader {
        id: representation
        objectName: "representation"
        anchors.fill: parent
        sourceComponent: item.showCompact ? item.compactRepresentation : item.fullRepresentation
    }
}
