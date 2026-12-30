import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.plasma.plasmoid
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// The widget, laid out like TickTick's desktop widget: a bold heading with a
// ⋯ menu, the add field, then the open items by group. On the desktop it sits
// on its own rounded card; colours and font come from the Plasma theme.
Item {
    id: view
    objectName: "fullView"

    property var store
    property string lang: "cs"
    property bool card: true
    property real cardOpacity: 0.85
    // "tasks" or "countdowns", kept in the widget's settings so it survives a restart
    readonly property string page: Plasmoid.configuration.view === "countdowns" ? "countdowns" : "tasks"

    // In a panel, opened by the keyboard shortcut: the add field has the cursor until the item is
    // added or Esc is pressed; then 'dismissed' puts the widget back
    property bool summoned: false
    signal dismissed()

    function summon() {
        if (page !== "tasks")
            showPage("tasks")
        summoned = true
        taskAdd.textField.forceActiveFocus()
    }

    function showPage(name) {
        Plasmoid.configuration.view = name
    }

    // The edit windows exist only while open
    function openTask(id) {
        var item = view.store.cache.items[id]
        if (!item)
            return
        taskDialogLoader.active = true
        taskDialogLoader.item.fill(id, Logic.itemForm(item, view.lang))
        taskDialogLoader.item.open()
    }

    function openEvent(key) {
        var detail = view.store.eventDetail(key)
        if (!detail)
            return
        eventDialogLoader.active = true
        eventDialogLoader.item.show(detail)
    }

    function openCountdown(id, name) {
        countdownDialogLoader.active = true
        var dialog = countdownDialogLoader.item
        var cd = id ? view.store.cache.countdowns[id] : null
        var form = cd ? Logic.countdownForm(cd)
                      : { name: name || "", day: "", birthday: true, yearKnown: true, reminders: true }
        dialog.countdownId = cd ? id : ""
        dialog.name = form.name
        dialog.day = form.day
        dialog.birthday = form.birthday
        dialog.yearKnown = form.yearKnown
        dialog.reminders = form.reminders
        dialog.open()
    }

    Rectangle {
        objectName: "card"
        anchors.fill: parent
        visible: view.card
        radius: Kirigami.Units.gridUnit * 0.8
        color: Look.fade(Kirigami.Theme.backgroundColor, view.cardOpacity)
        border.width: 1
        border.color: Look.fade(Kirigami.Theme.textColor, 0.08)
    }

    ColumnLayout {
        anchors.fill: parent
        anchors.margins: view.card ? Kirigami.Units.gridUnit * 0.9 : Kirigami.Units.smallSpacing
        spacing: Kirigami.Units.smallSpacing * 2

        RowLayout {
            Layout.fillWidth: true
            spacing: 0

            // Úkoly / Odpočty: the one shown in full colour, the other dimmed
            // (in smaller letters when a narrow widget hasn't room for them, and when even that
            // isn't enough, the one not shown is cut with …)
            Row {
                id: tabs
                Layout.fillWidth: true
                spacing: Kirigami.Units.largeSpacing * 1.5 * fit
                clip: true

                readonly property real fullWidth: tasksTab.fullWidth + countdownsTab.fullWidth + Kirigami.Units.largeSpacing * 1.5
                // (a little less than the ratio: small letters are relatively wider)
                readonly property real fit: width >= fullWidth ? 1 : Math.max(0.55, 0.95 * width / fullWidth)
                readonly property real roomForOther: width - spacing - (view.page === "tasks" ? tasksTab : countdownsTab).implicitWidth

                PageTab {
                    id: tasksTab
                    objectName: "tasksTab"
                    fit: tabs.fit
                    width: active ? implicitWidth : Math.min(implicitWidth, tabs.roomForOther)
                    text: Logic.t(view.lang, "title")
                    active: view.page === "tasks"
                    onActivated: view.showPage("tasks")
                }

                PageTab {
                    id: countdownsTab
                    objectName: "countdownsTab"
                    fit: tabs.fit
                    width: active ? implicitWidth : Math.min(implicitWidth, tabs.roomForOther)
                    text: Logic.t(view.lang, "title_countdowns")
                    active: view.page === "countdowns"
                    onActivated: view.showPage("countdowns")
                }
            }

            // ⋯ like TickTick's: refresh and settings
            Item {
                id: moreButton
                objectName: "moreButton"
                implicitWidth: Kirigami.Units.gridUnit * 1.6
                implicitHeight: implicitWidth
                Accessible.role: Accessible.Button
                Accessible.name: Logic.t(view.lang, "more")

                HoverHandler {
                    id: moreHover
                    cursorShape: Qt.PointingHandCursor
                }

                TapHandler {
                    onTapped: moreMenu.popup(moreButton, moreButton.width - moreMenu.implicitWidth, moreButton.height)
                }

                Rectangle {
                    anchors.fill: parent
                    radius: width / 2
                    color: Look.fade(Kirigami.Theme.textColor, moreHover.hovered ? 0.1 : 0)
                }

                Row {
                    anchors.centerIn: parent
                    spacing: 3

                    Repeater {
                        model: 3

                        Rectangle {
                            width: 4
                            height: 4
                            radius: 2
                            color: Look.fade(Kirigami.Theme.textColor, 0.7)
                        }
                    }
                }
            }
        }

        QuickAdd {
            id: taskAdd
            Layout.fillWidth: true
            visible: view.page === "tasks"
            lang: view.lang
            enabled: view.store.configured
            onSubmitted: fields => view.store.add(fields)
            onDone: {
                if (view.summoned) {
                    view.summoned = false
                    view.dismissed()
                }
            }
        }

        CountdownAdd {
            id: countdownAdd
            Layout.fillWidth: true
            visible: view.page === "countdowns"
            lang: view.lang
            enabled: view.store.configured
            onOpenRequested: name => view.openCountdown("", name)
        }

        Item {
            Layout.fillWidth: true
            Layout.fillHeight: true

            ListView {
                id: countdownList
                objectName: "countdownList"
                anchors.fill: parent
                visible: view.page === "countdowns"
                model: view.store.countdownModel
                clip: true
                reuseItems: false
                boundsBehavior: Flickable.StopAtBounds
                QQC2.ScrollBar.vertical: PlasmaComponents.ScrollBar {
                    id: countdownScroll
                    opacity: countdownScroll.active || countdownScroll.hovered ? 1 : 0
                }

                delegate: CountdownRow {
                    width: countdownList.width
                    onOpenRequested: id => view.openCountdown(id, "")
                }
            }

            ListView {
                id: list
                objectName: "taskList"
                anchors.fill: parent
                visible: view.page === "tasks"
                model: view.store.model
                clip: true
                reuseItems: false
                boundsBehavior: Flickable.StopAtBounds

                // Shown only while scrolling or under the mouse
                QQC2.ScrollBar.vertical: PlasmaComponents.ScrollBar {
                    id: scrollBar
                    opacity: scrollBar.active || scrollBar.hovered ? 1 : 0

                    Behavior on opacity {
                        NumberAnimation {
                            duration: Kirigami.Units.longDuration
                        }
                    }
                }

                section.property: "group"
                section.delegate: SectionHeader {
                    width: list.width
                    lang: view.lang
                    counts: view.store.counts
                    collapsed: view.store.collapsed
                    onToggled: group => view.store.toggleGroup(group)
                }

                delegate: TaskRow {
                    width: list.width
                    lang: view.lang
                    onCompleteRequested: id => view.store.complete(id)
                    onOpenRequested: id => view.openTask(id)
                    onEventRequested: key => view.openEvent(key)
                }
            }

            ColumnLayout {
                anchors.centerIn: parent
                width: parent.width - Kirigami.Units.gridUnit * 4
                visible: (view.page === "tasks" ? list.count : countdownList.count) === 0
                spacing: Kirigami.Units.largeSpacing

                Text {
                    Layout.fillWidth: true
                    horizontalAlignment: Text.AlignHCenter
                    wrapMode: Text.Wrap
                    objectName: "emptyText"
                    text: Logic.t(view.lang, !view.store.configured ? "not_configured"
                                             : view.page === "tasks" ? "empty" : "countdowns_empty")
                    color: Look.fade(Kirigami.Theme.textColor, 0.6)
                    font.family: Kirigami.Theme.defaultFont.family
                    font.pointSize: Kirigami.Theme.defaultFont.pointSize * 1.1
                }

                Text {
                    Layout.fillWidth: true
                    visible: !view.store.configured
                    horizontalAlignment: Text.AlignHCenter
                    wrapMode: Text.Wrap
                    text: Logic.t(view.lang, "not_configured_help")
                    color: Look.fade(Kirigami.Theme.textColor, 0.5)
                    font: Kirigami.Theme.smallFont
                }

                PlasmaComponents.Button {
                    Layout.alignment: Qt.AlignHCenter
                    visible: !view.store.configured
                    action: configureAction
                }
            }
        }

        Text {
            Layout.fillWidth: true
            visible: text !== ""
            text: view.store.statusText
            textFormat: Text.PlainText
            wrapMode: Text.Wrap
            font: Kirigami.Theme.smallFont
            color: view.store.error !== "" && !view.store.offline
                   ? Kirigami.Theme.negativeTextColor : Look.fade(Kirigami.Theme.textColor, 0.55)
        }
    }

    Loader {
        id: taskDialogLoader
        active: false
        sourceComponent: TaskDialog {
            objectName: "taskDialog"
            parent: view
            x: Math.round((view.width - width) / 2)
            y: Kirigami.Units.gridUnit * 3
            lang: view.lang
            onSaveRequested: form => view.store.editItem(taskId, form)
            onDeleteRequested: view.store.deleteItem(taskId)
            onClosed: Qt.callLater(() => taskDialogLoader.active = false)
        }
    }

    Loader {
        id: eventDialogLoader
        active: false
        sourceComponent: EventDialog {
            objectName: "eventDialog"
            parent: view
            x: Math.round((view.width - width) / 2)
            y: Kirigami.Units.gridUnit * 3
            lang: view.lang
            onHideRequested: id => view.store.hideCalendar(id)
            onClosed: Qt.callLater(() => eventDialogLoader.active = false)
        }
    }

    Loader {
        id: countdownDialogLoader
        active: false
        sourceComponent: CountdownDialog {
            objectName: "countdownDialog"
            parent: view
            x: Math.round((view.width - width) / 2)
            y: Kirigami.Units.gridUnit * 3
            lang: view.lang
            onSaveRequested: form => {
                var done = editing ? view.store.editCountdown(countdownId, form) : view.store.addCountdown(form)
                if (done && !editing)
                    countdownAdd.reset()
            }
            onDeleteRequested: view.store.deleteCountdown(countdownId)
            onClosed: Qt.callLater(() => countdownDialogLoader.active = false)
        }
    }

    // 'Úkoly' / 'Odpočty' in the heading
    component PageTab: Text {
        id: tab

        property bool active
        property real fit: 1            // 1 = the full size of the letters
        readonly property real fullWidth: metrics.advanceWidth
        signal activated()

        TextMetrics {
            id: metrics
            text: tab.text
            font.family: tab.font.family
            font.weight: tab.font.weight
            font.pointSize: Kirigami.Theme.defaultFont.pointSize * 1.6
        }

        text: ""
        color: active ? Kirigami.Theme.textColor : Look.fade(Kirigami.Theme.textColor, 0.38)
        font.family: Kirigami.Theme.defaultFont.family
        font.pointSize: Kirigami.Theme.defaultFont.pointSize * 1.6 * fit
        font.weight: Font.Bold
        elide: Text.ElideRight
        Accessible.role: Accessible.PageTab
        Accessible.name: text
        Accessible.selected: active

        HoverHandler {
            cursorShape: Qt.PointingHandCursor
        }

        TapHandler {
            onTapped: tab.activated()
        }
    }

    PlasmaComponents.Menu {
        id: moreMenu
        objectName: "moreMenu"

        PlasmaComponents.MenuItem {
            text: Logic.t(view.lang, "refresh")
            icon.name: "view-refresh"
            enabled: view.store.configured
            onTriggered: view.store.refresh()
        }

        PlasmaComponents.MenuItem {
            action: configureAction
        }
    }

    QQC2.Action {
        id: configureAction
        text: Logic.t(view.lang, "configure")
        icon.name: "configure"
        onTriggered: Plasmoid.internalAction("configure").trigger()
    }
}
