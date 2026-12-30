import QtQuick
import QtQuick.Layouts
import org.kde.plasma.plasmoid
import org.kde.plasma.core as PlasmaCore
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic

// CheckThat: the open items from the user's CheckThat server, with a field to add more.
//
// On the desktop it is an ordinary widget: Plasma keeps its place and size, the card
// fills all of it. In a panel it is an icon that opens the list.
PlasmoidItem {
    id: root

    readonly property string lang: Logic.language(Plasmoid.configuration.language, Qt.locale().uiLanguages[0] || Qt.locale().name)
    // On the desktop the widget draws its own card; in a panel the popup has Plasma's
    readonly property bool onDesktop: Plasmoid.formFactor === PlasmaCore.Types.Planar

    Store {
        id: tasks
        serverUrl: Plasmoid.configuration.serverUrl
        token: Plasmoid.configuration.token
        lang: root.lang
        taskRange: Plasmoid.configuration.taskRange
        backgroundRange: Plasmoid.configuration.backgroundRange
        calendarRange: Plasmoid.configuration.calendarRange
    }

    // The system's window to choose a file must not close a panel's popup; where it did anyway,
    // the popup comes back with the form as it was
    readonly property bool picking: fullRepresentationItem !== null && fullRepresentationItem.picking
    hideOnWindowDeactivate: !picking
    onPickingChanged: {
        if (!picking && !onDesktop)
            expanded = true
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

    fullRepresentation: FullView {
        store: tasks
        lang: root.lang
        card: root.onDesktop
        cardOpacity: Plasmoid.configuration.backgroundOpacity / 100
        onDismissed: {
            if (!root.onDesktop)
                root.expanded = false
        }

        // The size of the popup in a panel. Not as Layout.preferredWidth: on the desktop, where
        // the size is the user's, Plasma would grow the saved one to it after a restart
        // (KDE bug 525564).
        implicitWidth: Kirigami.Units.gridUnit * 21
        implicitHeight: Kirigami.Units.gridUnit * 30
        // Above switchWidth and switchHeight, or the card would turn into the icon
        Layout.minimumWidth: Kirigami.Units.gridUnit * 13
        Layout.minimumHeight: Kirigami.Units.gridUnit * 13
    }

    // On the desktop the shortcut opens this window: the widget itself can't come above
    // the others. It exists only while open.
    Loader {
        id: addWindow
        active: false
        sourceComponent: AddWindow {
            lang: root.lang
            onSubmitted: fields => tasks.add(fields)
            onClosed: Qt.callLater(() => addWindow.active = false)
        }
    }

    // The keyboard shortcut (Plasma's own "Keyboard Shortcuts" page of the settings) opens
    // the add field: a small window on the desktop, the popup in a panel
    readonly property string defaultShortcut: "Meta+Ctrl+T"
    activationTogglesExpanded: false
    function summon() {
        if (onDesktop) {
            if (!tasks.configured)
                return Plasmoid.internalAction("configure").trigger()
            addWindow.active = true
            addWindow.item.summon()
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
        // Up to 0.18 one switch hid the background calendars
        if (Plasmoid.configuration.showBackground === false) {
            Plasmoid.configuration.backgroundRange = "none"
            Plasmoid.configuration.calendarRange = "none"
            Plasmoid.configuration.showBackground = true
        }
        if (!Plasmoid.configuration.shortcutGiven) {
            if (String(Plasmoid.globalShortcut) === "")
                Plasmoid.globalShortcut = defaultShortcut
            Plasmoid.configuration.shortcutGiven = true
        }
    }
}
