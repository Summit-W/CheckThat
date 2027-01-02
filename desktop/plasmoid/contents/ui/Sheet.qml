import QtQuick
import QtQuick.Window
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// The panel everything in the widget opens in (docs/design/desktop/vysouvaci-panel.html): it comes from
// below and never reaches over the card. Its lower edge stands on the card's, only the upper one moves, and
// what is in it is uncovered with it. As tall as its content needs, in a small widget the whole card.
// What doesn't fit scrolls; the heading and the buttons stay.
FocusScope {
    id: sheet

    property string lang: "cs"
    property string title
    property bool shown: false
    property real radius: 0              // of the card's corners
    property bool unsaved: false         // a click above the panel doesn't close it then
    property bool crossGoesBack: false   // (the cross closes only what is inside, as Esc does)
    property bool inner: false           // something is open inside, Esc closes that first
    property bool aside: false           // what is behind it stays in reach; pulled down by its heading, it closes
    property real fixedHeight: -1        // as tall whatever is in it
    property bool still: false           // no motion of its own (its window grows instead)

    default property alias body: column.data
    property alias buttons: footer.data
    property alias filling: room.data    // instead of `body`: it scrolls by itself
    property real fillingHeight: -1      // how tall that would like to be

    signal closeRequested()
    signal innerClosed()
    signal gone()                        // it has slid away

    // The height it needs, and the one it gets
    readonly property real natural: Math.ceil(heading.implicitHeight + (fillingHeight >= 0 ? fillingHeight : column.implicitHeight)
                                              + (footer.used.length > 0 ? footer.implicitHeight + frame.spacing : 0) + frame.spacing + 2 * frame.margin)
    readonly property real target: still ? height : fixedHeight >= 0 ? fixedHeight : Logic.sheetHeight(natural, height, Kirigami.Units.gridUnit)
    property real moved: shown ? target : 0
    property real pulled: 0
    readonly property real tall: Math.max(0, Math.min(moved, height) - pulled)
    property bool open: false            // wholly uncovered; from then on a change of its height moves the buttons with it

    // The keyboard goes back to where the panel was opened from
    property Item from: null

    function start() {
        from = Window.activeFocusItem
        shown = true
        forceActiveFocus()
    }

    function close() {
        if (!shown)
            return
        shown = false
        if (from)
            from.forceActiveFocus()
        from = null
    }

    function leave() {
        if (inner)
            innerClosed()
        else
            closeRequested()
    }

    visible: shown || moved > 0
    enabled: shown
    onShownChanged: {
        open = false
        if (shown && pulled > 0)
            back.restart()
        settle()
    }
    onMovedChanged: settle()
    function settle() {
        if (shown && moved >= target)
            open = true
        else if (!shown && moved <= 0) {
            pulled = 0
            gone()
        }
    }

    Behavior on moved {
        enabled: !sheet.still
        NumberAnimation {
            duration: sheet.shown ? Look.appear(Kirigami.Units) : Look.vanish(Kirigami.Units)
            easing.type: Easing.OutCubic
        }
    }

    NumberAnimation {
        id: back
        target: sheet
        property: "pulled"
        to: 0
        duration: Look.change(Kirigami.Units)
        easing.type: Easing.OutCubic
    }

    Keys.onEscapePressed: leave()

    // What is behind it, darker, and out of reach
    Rectangle {
        visible: !sheet.aside
        anchors.fill: parent
        radius: sheet.radius
        color: Qt.rgba(0, 0, 0, 0.45)
        opacity: sheet.target > 0 ? Math.min(1, sheet.moved / sheet.target) : 0

        MouseArea {
            objectName: "sheetShade"
            anchors.fill: parent
            hoverEnabled: true
            acceptedButtons: Qt.AllButtons
            onWheel: wheel => wheel.accepted = true
            onClicked: {
                if (!sheet.unsaved)
                    sheet.closeRequested()
            }
        }
    }

    Item {
        id: edge
        objectName: "sheetEdge"
        anchors.left: parent.left
        anchors.right: parent.right
        anchors.bottom: parent.bottom
        height: sheet.tall
        clip: true

        // The lower corners are the card's. Lower than both corners together, it is cut off from above:
        // a rectangle that low would have smaller corners and stick out of the card's
        Rectangle {
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.bottom: parent.bottom
            height: Math.max(parent.height, topLeftRadius + bottomLeftRadius)
            topLeftRadius: Math.max(sheet.radius, Kirigami.Units.smallSpacing * 2)
            topRightRadius: topLeftRadius
            bottomLeftRadius: sheet.radius > 0 ? sheet.radius + 1 : 0   // (a hair inside the card's, so its smoothed edge doesn't show through)
            bottomRightRadius: bottomLeftRadius
            color: Qt.tint(Kirigami.Theme.backgroundColor, Look.fade(Kirigami.Theme.textColor, 0.08))
            border.width: 1
            border.color: Look.fade(Kirigami.Theme.textColor, 0.12)
        }

        MouseArea {
            anchors.fill: parent             // (not through to what is behind)
            acceptedButtons: Qt.AllButtons
            hoverEnabled: true
            onWheel: wheel => wheel.accepted = true
        }

        ColumnLayout {
            id: frame
            readonly property real margin: Kirigami.Units.gridUnit * 0.8

            x: margin
            y: margin
            width: parent.width - 2 * margin
            height: (sheet.open && sheet.pulled === 0 ? sheet.tall : sheet.target) - 2 * margin
            spacing: Kirigami.Units.smallSpacing * 1.5

            RowLayout {
                id: heading
                Layout.fillWidth: true

                DragHandler {
                    objectName: "sheetPull"
                    enabled: sheet.aside
                    target: null
                    xAxis.enabled: false
                    cursorShape: Qt.ClosedHandCursor
                    onActiveTranslationChanged: {
                        if (active) {
                            back.stop()
                            sheet.pulled = Math.max(0, activeTranslation.y)
                        }
                    }
                    onActiveChanged: {
                        if (active)
                            return
                        if (sheet.pulled > Kirigami.Units.gridUnit * 4)
                            sheet.closeRequested()
                        else if (sheet.pulled > 0)
                            back.restart()
                    }
                }

                PlasmaComponents.Label {
                    objectName: "sheetTitle"
                    Layout.fillWidth: true
                    font.pointSize: Kirigami.Theme.defaultFont.pointSize * 1.15
                    font.weight: Font.Bold
                    textFormat: Text.PlainText
                    wrapMode: Text.Wrap
                    maximumLineCount: 4
                    elide: Text.ElideRight
                    text: sheet.title
                    Accessible.role: Accessible.Heading
                }

                IconPressable {
                    objectName: "sheetClose"
                    Layout.alignment: Qt.AlignTop
                    icon: "window-close"
                    name: Logic.t(sheet.lang, "close")
                    onClicked: {
                        if (sheet.crossGoesBack)
                            sheet.innerClosed()
                        else
                            sheet.closeRequested()
                    }
                }
            }

            Item {
                id: room
                Layout.fillWidth: true
                Layout.fillHeight: true

                Flickable {
                    id: scroll
                    objectName: "sheetScroll"
                    anchors.fill: parent
                    visible: sheet.fillingHeight < 0
                    contentWidth: width
                    contentHeight: column.implicitHeight
                    interactive: contentHeight > height + 1
                    boundsBehavior: Flickable.StopAtBounds
                    clip: interactive

                    // What the keyboard is on is always in view
                    readonly property Item focused: sheet.activeFocus ? sheet.Window.activeFocusItem : null
                    onFocusedChanged: Qt.callLater(follow)
                    onHeightChanged: follow()
                    onContentHeightChanged: Qt.callLater(follow)   // (what was unfolded gets its place only later)
                    function follow() {
                        for (var item = focused; item && item !== column; item = item.parent) {}
                        if (!item || !focused)
                            return
                        var y = focused.mapToItem(column, 0, 0).y
                        contentY = Math.max(0, Math.min(contentY, y), Math.min(y + focused.height, contentHeight) - height)
                    }

                    QQC2.ScrollBar.vertical: PlasmaComponents.ScrollBar {
                        visible: scroll.interactive
                    }

                    ColumnLayout {
                        id: column
                        width: scroll.width
                        spacing: Kirigami.Units.smallSpacing
                    }
                }
            }

            // Side by side, and under each other when their whole texts don't fit
            GridLayout {
                id: footer
                objectName: "sheetButtons"
                Layout.fillWidth: true
                visible: used.length > 0
                columnSpacing: Kirigami.Units.smallSpacing * 2
                rowSpacing: Kirigami.Units.smallSpacing
                readonly property var used: children.filter(button => button.used)
                readonly property real widest: used.reduce((most, button) => Math.max(most, button.implicitWidth), 0)
                columns: used.length * (widest + columnSpacing) - columnSpacing <= width ? Math.max(1, used.length) : 1
            }
        }
    }
}
