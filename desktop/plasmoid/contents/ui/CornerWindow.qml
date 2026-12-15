import QtQuick
import QtQuick.Window
import org.kde.layershell 1.0 as LayerShell
import org.kde.kirigami as Kirigami

// The widget pinned to the top-right corner of a screen, a little in from the
// edges: a Wayland layer surface just above the desktop and below the windows,
// placed by KWin itself, so it stays in the corner whatever the resolution.
// When the screen goes away (another monitor plugged in, lid closed), it comes
// back on the screen the desktop is shown on now.
Window {
    id: corner
    objectName: "cornerWindow"

    property var store: null            // set by main.qml right after loading
    property string lang: "cs"
    property real cardOpacity: 0.85
    property int cardWidth: 380
    property int cardHeight: 660
    property string hostScreen: ""      // name of the screen the desktop with the widget is on
    readonly property int inset: 20     // how far in from the screen's edges
    property bool placing: false
    // Called up by the keyboard shortcut: above the windows, with the keyboard, until the
    // item is added or Esc is pressed
    property bool summoned: false

    function summon() {
        if (!cardLoader.item)
            return
        summoned = true
        requestActivate()
        cardLoader.item.summon()
    }

    // Show it on the desktop's screen. A layer surface can't move between screens
    // while shown, so for another screen it is hidden first.
    function placeOnScreen() {
        placing = true
        var screens = Qt.application.screens
        for (var i = 0; i < screens.length; i++) {
            if (screens[i].name === hostScreen && (!screen || screen.name !== hostScreen)) {
                visible = false
                screen = screens[i]
            }
        }
        visible = true
        placing = false
    }

    width: cardWidth + inset
    height: cardHeight + inset
    color: "transparent"
    transientParent: null
    title: "CheckThat"

    LayerShell.Window.scope: "checkthat"
    LayerShell.Window.layer: summoned ? LayerShell.Window.LayerTop : LayerShell.Window.LayerBottom
    LayerShell.Window.anchors: LayerShell.Window.AnchorTop | LayerShell.Window.AnchorRight
    LayerShell.Window.exclusionZone: 0
    LayerShell.Window.keyboardInteractivity: summoned ? LayerShell.Window.KeyboardInteractivityExclusive
                                                      : LayerShell.Window.KeyboardInteractivityOnDemand

    onHostScreenChanged: replaceTimer.restart()
    // Not right away: main.qml sets hostScreen only after loading, and a first
    // surface on another screen did not always move over
    Component.onCompleted: Qt.callLater(placeOnScreen)

    // Screens settle a moment after a change; then show the widget where the desktop is
    Timer {
        id: replaceTimer
        interval: 500
        onTriggered: corner.placeOnScreen()
    }

    Connections {
        target: Qt.application
        function onScreensChanged() {
            replaceTimer.restart()
        }
    }

    // KWin closes a layer surface whose screen disappeared; bring it back
    onVisibleChanged: {
        if (!visible && !placing)
            replaceTimer.restart()
    }

    Loader {
        id: cardLoader
        anchors {
            fill: parent
            topMargin: corner.inset
            rightMargin: corner.inset
        }
        active: corner.store !== null
        sourceComponent: FullView {
            store: corner.store
            lang: corner.lang
            card: true
            cardOpacity: corner.cardOpacity
            onDismissed: corner.summoned = false
        }
    }
}
