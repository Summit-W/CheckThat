import QtQuick
import QtQuick.Layouts
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic

// The settings inside the widget, in place of the lists: syncing, and the way to Plasma's
// own window with the server, language and look. The arrow or Esc goes back.
FocusScope {
    id: page
    objectName: "settingsPage"

    property var store
    property string lang: "cs"

    signal closed()
    signal configureRequested()
    signal calendarsRequested()
    signal visibilityRequested()

    Keys.onEscapePressed: closed()
    onVisibleChanged: {
        if (visible)
            forceActiveFocus()
    }

    ColumnLayout {
        anchors.fill: parent
        spacing: Kirigami.Units.smallSpacing

        PageHeader {
            lang: page.lang
            title: Logic.t(page.lang, "settings")
            onBack: page.closed()
        }

        SettingRow {
            objectName: "visibilityRow"
            icon: Qt.resolvedUrl("../icons/checkthat-eye.svg")
            label: Logic.t(page.lang, "visibility")
            sub: ["title", "title_calendar"].map(key => Logic.t(page.lang, key)).join(" · ")
            onClicked: page.visibilityRequested()
        }

        SettingRow {
            id: calendarsRow
            objectName: "calendarsRow"
            icon: Qt.resolvedUrl("../icons/checkthat-calendar-link.svg")
            label: Logic.t(page.lang, "background")
            sub: page.visible ? Logic.calendarsShown(page.store.cache.calendars, page.lang, page.store.revision) : ""
            enabled: page.store.configured
            onClicked: page.calendarsRequested()
        }

        SettingRow {
            objectName: "syncRow"
            icon: "view-refresh"
            label: Logic.t(page.lang, "sync")
            sub: page.store.syncText
            subColor: page.store.error !== "" && !page.store.offline ? Kirigami.Theme.negativeTextColor : Kirigami.Theme.textColor
            arrow: false
            enabled: page.store.configured
            onClicked: page.store.refresh()
        }

        SettingRow {
            objectName: "moreSettingsRow"
            icon: "configure"
            label: Logic.t(page.lang, "more_settings")
            sub: ["server", "language", "look"].map(key => Logic.t(page.lang, key)).join(" · ")
            onClicked: page.configureRequested()
        }

        Item {
            Layout.fillHeight: true
        }
    }
}
