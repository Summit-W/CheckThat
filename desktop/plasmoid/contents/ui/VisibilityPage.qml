import QtQuick
import QtQuick.Layouts
import org.kde.plasma.plasmoid
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic

// How far ahead the tasks and the background calendars show in each tab, on this computer
FocusScope {
    id: page
    objectName: "visibilityPage"

    property string lang: "cs"
    // The setting of each row; background: with the choice not to show
    readonly property var tabs: [
        { name: "title", rows: [{ key: "taskRange", label: "title" }, { key: "backgroundRange", label: "background" }] },
        { name: "title_calendar", rows: [{ key: "calendarRange", label: "background" }] }
    ]

    signal closed()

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
            title: Logic.t(page.lang, "visibility")
            onBack: page.closed()
        }

        Repeater {
            model: page.tabs

            ColumnLayout {
                id: tab
                required property var modelData
                Layout.fillWidth: true
                spacing: Kirigami.Units.smallSpacing

                PlasmaComponents.Label {
                    text: Logic.t(page.lang, "tab_named", { name: Logic.t(page.lang, tab.modelData.name) })
                    font.weight: Font.DemiBold
                    elide: Text.ElideRight
                    Layout.fillWidth: true
                    Layout.topMargin: Kirigami.Units.smallSpacing
                    Layout.leftMargin: Kirigami.Units.smallSpacing
                }

                Repeater {
                    model: tab.modelData.rows

                    SettingRow {
                        id: row
                        required property var modelData
                        objectName: modelData.key
                        label: Logic.t(page.lang, modelData.label)
                        sub: Logic.rangeText(Plasmoid.configuration[modelData.key], page.lang)
                        onClicked: menu.show(modelData, row)
                    }
                }
            }
        }

        Item {
            Layout.fillHeight: true
        }
    }

    PlasmaComponents.Menu {
        id: menu
        objectName: "rangeMenu"

        property string key: ""
        property var options: []

        function show(setting, row) {
            key = setting.key
            options = Logic.ranges(setting.label === "background")
            popup(row, 0, row.height)
        }

        Instantiator {
            model: menu.options
            delegate: PlasmaComponents.MenuItem {
                required property string modelData
                text: Logic.rangeText(modelData, page.lang)
                checkable: true
                checked: Plasmoid.configuration[menu.key] === modelData
                onTriggered: Plasmoid.configuration[menu.key] = modelData
            }
            onObjectAdded: (index, object) => menu.insertItem(index, object)
            onObjectRemoved: (index, object) => menu.removeItem(object)
        }
    }
}
