import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.plasma.plasmoid
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// The widget, laid out like TickTick's desktop widget: a bold heading with the
// settings, the add field, then the open items by group. On the desktop it sits
// on its own rounded card; colours and font come from the Plasma theme.
Item {
    id: view
    objectName: "fullView"

    property var store
    property string lang: "cs"
    property bool card: true
    property real cardOpacity: 0.85
    // "tasks", "calendar" or "countdowns", kept in the widget's settings so it survives a restart
    readonly property string page: ["calendar", "countdowns"].includes(Plasmoid.configuration.view) ? Plasmoid.configuration.view : "tasks"
    property string openDay: ""          // the day open in the calendar

    // The settings, in place of the lists
    property bool settingsShown: false
    property bool visibilityShown: false

    // The background calendars, opened from the settings or from the month; back to where from
    property bool calendarsShown: false
    // (a panel's popup must not close over the system's window for files)
    readonly property bool picking: calendarsShown && calendarsPage.picking

    function closeCalendars() {
        calendarsShown = false
        if (!settingsShown && calendarLoader.item)
            calendarLoader.item.focusDays()
    }

    function closeSettings() {
        settingsShown = false
        settingsButton.forceActiveFocus()
    }

    // In a panel, opened by the keyboard shortcut: the add field has the cursor until the item is
    // added or Esc is pressed; then 'dismissed' puts the widget back
    property bool summoned: false
    signal dismissed()

    function summon() {
        if (page !== "tasks")
            showPage("tasks")
        settingsShown = false
        visibilityShown = false
        calendarsShown = false
        openDay = ""
        summoned = true
        taskAdd.textField.forceActiveFocus()
    }

    function showPage(name) {
        openDay = ""
        Plasmoid.configuration.view = name
    }

    // The edit windows exist only while open
    function openTask(id) {
        var item = view.store.cache.items[id]
        if (!item)
            return
        taskDialogLoader.active = true
        taskDialogLoader.item.fill(id, Logic.itemForm(item))
        taskDialogLoader.item.open()
    }

    // A new task made from an event, the event itself stays as it is
    function openNewTask(form) {
        if (!form)
            return
        taskDialogLoader.active = true
        taskDialogLoader.item.fill("", form)
        taskDialogLoader.item.open()
    }

    function closeDay() {
        openDay = ""
        if (calendarLoader.item)
            calendarLoader.item.focusDays()
    }

    function openEvent(key) {
        var detail = view.store.eventDetail(key)
        if (!detail)
            return
        eventDialogLoader.active = true
        eventDialogLoader.item.show(key, detail)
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

    SettingsPage {
        anchors.fill: parent
        anchors.margins: view.card ? Kirigami.Units.gridUnit * 0.9 : Kirigami.Units.smallSpacing
        visible: view.settingsShown && !view.calendarsShown && !view.visibilityShown
        store: view.store
        lang: view.lang
        onClosed: view.closeSettings()
        onConfigureRequested: configureAction.trigger()
        onCalendarsRequested: view.calendarsShown = true
        onVisibilityRequested: view.visibilityShown = true
    }

    VisibilityPage {
        anchors.fill: parent
        anchors.margins: view.card ? Kirigami.Units.gridUnit * 0.9 : Kirigami.Units.smallSpacing
        visible: view.visibilityShown
        lang: view.lang
        onClosed: view.visibilityShown = false
    }

    CalendarsPage {
        id: calendarsPage
        anchors.fill: parent
        anchors.margins: view.card ? Kirigami.Units.gridUnit * 0.9 : Kirigami.Units.smallSpacing
        shown: view.calendarsShown
        store: view.store
        lang: view.lang
        onClosed: view.closeCalendars()
    }

    ColumnLayout {
        visible: !view.settingsShown && !view.calendarsShown
        anchors.fill: parent
        anchors.margins: view.card ? Kirigami.Units.gridUnit * 0.9 : Kirigami.Units.smallSpacing
        spacing: Kirigami.Units.smallSpacing * 2

        RowLayout {
            Layout.fillWidth: true
            spacing: 0

            // Úkoly / Kalendář / Odpočty: the one shown in full colour, the others dimmed (closer
            // together, then in smaller letters when a narrow widget hasn't room for them; when even
            // that isn't enough, they scroll sideways)
            Flickable {
                id: tabs
                objectName: "tabs"
                Layout.fillWidth: true
                implicitHeight: names.implicitHeight
                contentWidth: names.implicitWidth
                contentHeight: height
                interactive: contentWidth > width
                boundsBehavior: Flickable.StopAtBounds
                clip: true

                readonly property real fullSize: Kirigami.Theme.defaultFont.pointSize * 1.6
                // (whole pixels: letters are never drawn narrower than they were measured)
                readonly property var look: Logic.fitTabs(width, Math.ceil(tasksTab.fullWidth) + Math.ceil(calendarTab.fullWidth)
                                                              + Math.ceil(countdownsTab.fullWidth) + 6,
                                                          Kirigami.Units.largeSpacing * 1.5, Kirigami.Units.largeSpacing,
                                                          fullSize, Kirigami.Theme.defaultFont.pointSize * 0.8)
                readonly property Item focused: [tasksTab, calendarTab, countdownsTab].find(tab => tab.activeFocus) || null
                readonly property Item current: view.page === "calendar" ? calendarTab : view.page === "countdowns" ? countdownsTab : tasksTab

                // The tab shown, or the one the keyboard is on, is always in view
                function follow() {
                    var tab = focused || current
                    contentX = Math.max(0, Math.min(contentX, tab.x), tab.x + tab.width - width)
                }

                onFocusedChanged: follow()
                onCurrentChanged: follow()
                onWidthChanged: Qt.callLater(follow)
                onContentWidthChanged: Qt.callLater(follow)

                WheelHandler {
                    enabled: tabs.interactive
                    onWheel: event => {
                        var by = event.angleDelta.x || event.angleDelta.y
                        tabs.contentX = Math.max(0, Math.min(tabs.contentWidth - tabs.width, tabs.contentX - by / 3))
                    }
                }

                Row {
                    id: names
                    spacing: tabs.look.gap

                    PageTab {
                        id: tasksTab
                        objectName: "tasksTab"
                        size: tabs.look.font
                        text: Logic.t(view.lang, "title")
                        active: view.page === "tasks"
                        onActivated: view.showPage("tasks")
                    }

                    PageTab {
                        id: calendarTab
                        objectName: "calendarTab"
                        size: tabs.look.font
                        text: Logic.t(view.lang, "title_calendar")
                        active: view.page === "calendar"
                        onActivated: view.showPage("calendar")
                    }

                    PageTab {
                        id: countdownsTab
                        objectName: "countdownsTab"
                        size: tabs.look.font
                        text: Logic.t(view.lang, "title_countdowns")
                        active: view.page === "countdowns"
                        onActivated: view.showPage("countdowns")
                    }
                }
            }

            LogoButton {
                id: logoButton
                objectName: "logoButton"
                store: view.store
                lang: view.lang
            }

            IconPressable {
                id: settingsButton
                objectName: "settingsButton"
                icon: Qt.resolvedUrl("../icons/checkthat-settings.svg")
                iconSize: Kirigami.Units.iconSizes.smallMedium
                name: Logic.t(view.lang, "settings")
                onClicked: view.settingsShown = true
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
                    required property int index
                    width: countdownList.width
                    onActiveFocusChanged: {
                        if (activeFocus)
                            countdownList.positionViewAtIndex(index, ListView.Contain)
                    }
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
                    required property int index
                    width: list.width
                    onActiveFocusChanged: {
                        if (activeFocus)
                            list.positionViewAtIndex(index, ListView.Contain)
                    }
                    lang: view.lang
                    onCompleteRequested: id => view.store.complete(id)
                    onOpenRequested: id => view.openTask(id)
                    onEventRequested: key => view.openEvent(key)
                }
            }

            // (exists only while shown, so the other pages cost nothing)
            Loader {
                id: calendarLoader
                anchors.fill: parent
                active: view.page === "calendar" && view.store.configured
                sourceComponent: CalendarPage {
                    store: view.store
                    lang: view.lang
                    onCalendarsRequested: view.calendarsShown = true
                    onDayRequested: day => {
                        view.openDay = day
                        dayPanel.takeFocus()
                    }
                }
            }

            ColumnLayout {
                anchors.centerIn: parent
                width: parent.width - Kirigami.Units.gridUnit * 4
                visible: view.page === "calendar" ? !view.store.configured : (view.page === "tasks" ? list.count : countdownList.count) === 0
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

            UndoBar {
                anchors.left: parent.left
                anchors.right: parent.right
                anchors.bottom: parent.bottom
                lang: view.lang
                undo: view.store.undo
                onClicked: view.store.takeBack()
            }
        }

        Text {
            Layout.fillWidth: true
            visible: text !== ""
            objectName: "statusText"
            text: logoButton.tells ? view.store.statusText : ""
            textFormat: Text.PlainText
            wrapMode: Text.Wrap
            font: Kirigami.Theme.smallFont
            color: view.store.error !== "" && !view.store.offline
                   ? Kirigami.Theme.negativeTextColor : Look.fade(Kirigami.Theme.textColor, 0.55)
        }
    }

    DayPanel {
        id: dayPanel
        anchors.fill: parent
        radius: view.card ? Kirigami.Units.gridUnit * 0.8 : 0
        store: view.store
        lang: view.lang
        day: view.openDay
        onClosed: view.closeDay()
        onOpenRequested: id => view.openTask(id)
        onEventRequested: key => view.openEvent(key)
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
            onSaveRequested: form => {
                if (isNew)
                    view.store.add(Logic.newFields(form, undefined, new Date(), lang))
                else
                    view.store.editItem(taskId, form)
            }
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
            onTaskRequested: key => view.openNewTask(Logic.eventForm(view.store.cache.calendars, view.store.events, key, view.lang))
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

    // 'Úkoly' / 'Kalendář' / 'Odpočty' in the heading
    component PageTab: Text {
        id: tab

        property bool active
        property real size              // of the letters, in points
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
        font.pointSize: size
        font.weight: Font.Bold
        Accessible.role: Accessible.PageTab
        Accessible.name: text
        Accessible.selected: active
        Accessible.onPressAction: activated()
        activeFocusOnTab: true
        font.underline: activeFocus
        Keys.onReturnPressed: activated()
        Keys.onEnterPressed: activated()
        Keys.onSpacePressed: activated()

        HoverHandler {
            cursorShape: Qt.PointingHandCursor
        }

        TapHandler {
            onTapped: tab.activated()
        }
    }

    QQC2.Action {
        id: configureAction
        text: Logic.t(view.lang, "configure")
        icon.name: "configure"
        onTriggered: Plasmoid.internalAction("configure").trigger()
    }
}
