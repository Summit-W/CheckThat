import QtQuick
import QtQuick.Layouts
import org.kde.plasma.plasmoid
import org.kde.plasma.core as PlasmaCore
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic

// CheckThat: the open items from the user's CheckThat server, with a field to add more.
//
// On the desktop it is pinned to the top-right corner of the screen (CornerWindow);
// the widget Plasma places on the desktop then only hosts it. Without a Wayland
// layer shell, or with the corner turned off in the settings, it shows on the
// desktop like any widget. In a panel it is an icon that opens the list.
//
// Plasma keeps the host at its old size (it ignores a maximum size for desktop
// widgets), so while the card is in the corner the host lets the mouse through
// to the desktop: an empty containmentMask on it and, outside edit mode, on the
// container Plasma wraps it in.
PlasmoidItem {
    id: root

    readonly property string lang: Logic.language(Plasmoid.configuration.language, Qt.locale().uiLanguages[0] || Qt.locale().name)
    // On the desktop the widget draws its own card; in a panel the popup has Plasma's
    readonly property bool onDesktop: Plasmoid.formFactor === PlasmaCore.Types.Planar
    property bool wayland: Qt.platform.pluginName === "wayland"   // the tests set it
    readonly property bool wantCorner: onDesktop && Plasmoid.configuration.keepInCorner === true && wayland
    readonly property bool inCorner: wantCorner && cornerLoader.status === Loader.Ready
    readonly property bool editMode: Plasmoid.containment && Plasmoid.containment.corona
                                     ? Plasmoid.containment.corona.editMode === true : false

    // Where the mouse goes through: a mask with nothing in it
    Item {
        id: noArea
        width: 0
        height: 0
    }
    // Set through Binding: Plasma's PlasmoidItem type doesn't offer the QtQuick
    // revision of Item that has containmentMask, so 'containmentMask:' won't load
    Binding {
        target: root
        property: "containmentMask"
        value: root.inCorner ? noArea : null
    }

    // Plasma's AppletContainer (the ancestor with editModeCondition) takes the left
    // button itself; in edit mode it keeps it, so the host can still be moved or removed
    property Item container: null
    function findContainer() {
        var item = parent
        while (item && !("editModeCondition" in item))
            item = item.parent
        if (item === container)
            return
        if (container)
            container.containmentMask = null
        container = item
        if (item)
            item.containmentMask = Qt.binding(() => root.inCorner && !root.editMode ? noArea : null)
    }
    onParentChanged: findContainer()
    onInCornerChanged: findContainer()
    Component.onDestruction: {
        if (container)
            container.containmentMask = null
    }

    Store {
        id: tasks
        serverUrl: Plasmoid.configuration.serverUrl
        token: Plasmoid.configuration.token
        lang: root.lang
        showBackground: Plasmoid.configuration.showBackground !== false
    }

    switchWidth: Kirigami.Units.gridUnit * 12
    switchHeight: Kirigami.Units.gridUnit * 12
    toolTipMainText: "CheckThat"
    toolTipSubText: tasks.summary

    // (not 'store: store': inside the object that name would mean its own property)
    compactRepresentation: CompactView {
        store: tasks
        plasmoidItem: root
    }

    fullRepresentation: Item {
        function summon() {
            if (view.item)
                view.item.summon()
        }

        // Pinned to the corner, the host is empty (a new one asks for a small size)
        Layout.preferredWidth: root.inCorner ? Kirigami.Units.gridUnit : Kirigami.Units.gridUnit * 21
        Layout.preferredHeight: root.inCorner ? Kirigami.Units.gridUnit : Kirigami.Units.gridUnit * 30
        Layout.minimumWidth: root.inCorner ? Kirigami.Units.gridUnit : Kirigami.Units.gridUnit * 14
        Layout.minimumHeight: root.inCorner ? Kirigami.Units.gridUnit : Kirigami.Units.gridUnit * 14

        Loader {
            id: view
            anchors.fill: parent
            active: !root.inCorner
            sourceComponent: FullView {
                store: tasks
                lang: root.lang
                card: root.onDesktop
                cardOpacity: Plasmoid.configuration.backgroundOpacity / 100
                onDismissed: {
                    if (!root.onDesktop)
                        root.expanded = false
                }
            }
        }
    }

    // Kept out of the representations, so it lives as long as the widget does
    Loader {
        id: cornerLoader
        active: root.wantCorner
        source: "CornerWindow.qml"
        onStatusChanged: {
            if (status === Loader.Error)
                console.warn("CheckThat: no Wayland layer shell for QML (org.kde.layershell), showing the widget on the desktop instead")
        }
        onLoaded: {
            item.store = tasks
            item.lang = Qt.binding(() => root.lang)
            item.cardOpacity = Qt.binding(() => Plasmoid.configuration.backgroundOpacity / 100)
            item.cardWidth = Qt.binding(() => Plasmoid.configuration.cornerWidth)
            item.cardHeight = Qt.binding(() => Plasmoid.configuration.cornerHeight)
            item.hostScreen = Qt.binding(() => root.Window.window && root.Window.window.screen ? root.Window.window.screen.name : "")
        }
    }

    // The keyboard shortcut (Plasma's own "Keyboard Shortcuts" page of the settings) opens
    // the add field: in the corner above the windows, in a panel in the popup
    readonly property string defaultShortcut: "Meta+Ctrl+T"
    activationTogglesExpanded: false
    function summon() {
        if (inCorner) {
            cornerLoader.item.summon()
        } else if (onDesktop) {
            if (fullRepresentationItem)
                fullRepresentationItem.summon()
        } else if (expanded) {
            expanded = false
        } else {
            expanded = true
            Qt.callLater(() => { if (root.fullRepresentationItem) root.fullRepresentationItem.summon() })
        }
    }
    Connections {
        target: Plasmoid
        function onActivated() {
            root.summon()
        }
    }

    onExpandedChanged: {
        if (root.expanded)
            tasks.refresh()
    }

    function updateBackground() {
        Plasmoid.backgroundHints = onDesktop ? PlasmaCore.Types.NoBackground : PlasmaCore.Types.DefaultBackground
    }

    onOnDesktopChanged: updateBackground()
    Component.onCompleted: {
        updateBackground()
        findContainer()
        if (!Plasmoid.configuration.shortcutGiven) {
            if (String(Plasmoid.globalShortcut) === "")
                Plasmoid.globalShortcut = defaultShortcut
            Plasmoid.configuration.shortcutGiven = true
        }
    }
}
