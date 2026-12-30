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

    Keys.onEscapePressed: closed()
    onVisibleChanged: {
        if (visible)
            forceActiveFocus()
    }

    ColumnLayout {
        anchors.fill: parent
        spacing: Kirigami.Units.smallSpacing

        RowLayout {
            Layout.fillWidth: true
            spacing: Kirigami.Units.smallSpacing

            IconPressable {
                objectName: "settingsBack"
                icon: "go-previous"
                name: Logic.t(page.lang, "back")
                onClicked: page.closed()
            }

            Text {
                Layout.fillWidth: true
                text: Logic.t(page.lang, "settings")
                color: Kirigami.Theme.textColor
                elide: Text.ElideRight
                font.family: Kirigami.Theme.defaultFont.family
                font.pointSize: Kirigami.Theme.defaultFont.pointSize * 1.6
                font.weight: Font.Bold
                Accessible.role: Accessible.Heading
                Accessible.name: text
            }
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
