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
PlasmoidItem {
    id: root

    readonly property string lang: Logic.language(Plasmoid.configuration.language, Qt.locale().uiLanguages[0] || Qt.locale().name)
    // On the desktop the widget draws its own card; in a panel the popup has Plasma's
    readonly property bool onDesktop: Plasmoid.formFactor === PlasmaCore.Types.Planar
    readonly property bool wantCorner: onDesktop && Plasmoid.configuration.keepInCorner === true
                                       && Qt.platform.pluginName === "wayland"
    readonly property bool inCorner: wantCorner && cornerLoader.status === Loader.Ready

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
        // Pinned to the corner, what stays on the desktop is just a small, empty spot
        Layout.preferredWidth: root.inCorner ? Kirigami.Units.gridUnit : Kirigami.Units.gridUnit * 21
        Layout.preferredHeight: root.inCorner ? Kirigami.Units.gridUnit : Kirigami.Units.gridUnit * 30
        Layout.minimumWidth: root.inCorner ? Kirigami.Units.gridUnit : Kirigami.Units.gridUnit * 14
        Layout.minimumHeight: root.inCorner ? Kirigami.Units.gridUnit : Kirigami.Units.gridUnit * 14
        Layout.maximumWidth: root.inCorner ? Kirigami.Units.gridUnit : Infinity
        Layout.maximumHeight: root.inCorner ? Kirigami.Units.gridUnit : Infinity

        Loader {
            anchors.fill: parent
            active: !root.inCorner
            sourceComponent: FullView {
                store: tasks
                lang: root.lang
                card: root.onDesktop
                cardOpacity: Plasmoid.configuration.backgroundOpacity / 100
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

    onExpandedChanged: {
        if (expanded)
            tasks.refresh()
    }

    function updateBackground() {
        Plasmoid.backgroundHints = onDesktop ? PlasmaCore.Types.NoBackground : PlasmaCore.Types.DefaultBackground
    }

    onOnDesktopChanged: updateBackground()
    Component.onCompleted: updateBackground()
}
