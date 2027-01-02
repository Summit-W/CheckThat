import QtQuick
import QtQuick.Window
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import Qt.labs.qmlmodels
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
        lists.jumping = true
        showPage("tasks")
        lists.jumping = false
        settingsShown = false
        visibilityShown = false
        calendarsShown = false
        openDay = ""
        for (var loader of [taskDialogLoader, eventDialogLoader, countdownDialogLoader]) {
            if (loader.item)
                loader.item.close()
        }
        summoned = true
        taskAdd.textField.forceActiveFocus()
    }

    // The ticked rows wait only while they are seen: then, and when a day of the calendar closes, they go
    readonly property bool listSeen: page === "tasks" && !settingsShown && !calendarsShown && Window.visibility !== Window.Hidden
    onListSeenChanged: forgetTicks()
    onOpenDayChanged: forgetTicks()
    onSettingsShownChanged: openDay = ""     // (in reach above an open day as well)
    onCalendarsShownChanged: openDay = ""
    function forgetTicks() {
        waitingRows.clear()
        store.dropTicks()
    }

    Waiting {
        id: waitingRows
        rows: view.store.rowsShown
        scrolling: list.moving
        onGone: keys => list.quietly(() => view.store.dropTicks(keys))
    }

    function showPage(name) {
        openDay = ""
        Plasmoid.configuration.view = name
    }

    // The panels over the lists, the day open in the calendar under them; they exist only while open
    readonly property bool covered: [taskDialogLoader, eventDialogLoader, countdownDialogLoader].some(loader => loader.item && loader.item.shown)

    function openTask(id) {
        var item = view.store.cache.items[id]
        if (!item)
            return
        fillTask(id, Logic.itemForm(item), null)
    }

    // A new task: from an add field (`bar`, emptied once it is saved), or made from an event, which stays as it is
    function openNewTask(form, bar) {
        if (form)
            fillTask("", form, bar || null)
    }

    function fillTask(id, form, bar) {
        taskDialogLoader.active = true
        var dialog = taskDialogLoader.item
        dialog.fill(id, form)
        dialog.bar = bar
        dialog.open()
        if (bar)
            dialog.from = bar.textField
    }

    function closeDay() {
        openDay = ""
        if (calendarLoader.item)
            calendarLoader.item.focusDays()
    }

    function openEvent(key) {
        var detail = view.store.eventDetail(key)
        if (detail)
            showEvent(detail, key)
    }

    function showEvent(detail, key) {
        eventDialogLoader.active = true
        eventDialogLoader.item.show(key || "", detail)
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

    // The pages, sliding inside the card
    Item {
        id: pages
        anchors.fill: parent
        enabled: !view.covered
        clip: true

        readonly property real margin: view.card ? Kirigami.Units.gridUnit * 0.9 : Kirigami.Units.smallSpacing

        Slide {
            anchors.fill: parent
            anchors.margins: pages.margin
            shown: view.settingsShown
            covered: view.calendarsShown || view.visibilityShown

            SettingsPage {
                id: settingsPage
                anchors.fill: parent
                store: view.store
                lang: view.lang
                onClosed: view.closeSettings()
                onConfigureRequested: configureAction.trigger()
                onCalendarsRequested: view.calendarsShown = true
                onVisibilityRequested: {
                    view.visibilityShown = true
                    visibilityPage.forceActiveFocus()
                }
            }
        }

        Slide {
            anchors.fill: parent
            anchors.margins: pages.margin
            shown: view.visibilityShown

            VisibilityPage {
                id: visibilityPage
                anchors.fill: parent
                lang: view.lang
                onClosed: {
                    view.visibilityShown = false
                    settingsPage.forceActiveFocus()
                }
            }
        }

        Slide {
            anchors.fill: parent
            anchors.margins: pages.margin
            shown: view.calendarsShown

            CalendarsPage {
                id: calendarsPage
                anchors.fill: parent
                shown: view.calendarsShown
                store: view.store
                lang: view.lang
                onClosed: view.closeCalendars()
            }
        }

        Slide {
            id: mainSlide
            anchors.fill: parent
            anchors.margins: pages.margin
            covered: view.settingsShown || view.calendarsShown

            ColumnLayout {
                anchors.fill: parent
                spacing: Kirigami.Units.smallSpacing * 2

                RowLayout {
                    Layout.fillWidth: true
                    spacing: 0

                    // Agenda / Kalendář / Odpočty: the one shown in full colour, the others dimmed (closer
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
                                text: Logic.t(view.lang, "agenda")
                                active: view.page === "tasks"
                                onActivated: view.showPage("tasks")
                            }

                            PageTab {
                                id: calendarTab
                                objectName: "calendarTab"
                                size: tabs.look.font
                                text: Logic.t(view.lang, "title_calendar")
                                active: view.page === "calendar"
                                onActivated: {
                                    // (open already: back to today)
                                    var again = active && calendarLoader.item
                                    view.showPage("calendar")
                                    if (again)
                                        calendarLoader.item.home()
                                }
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
                        onClicked: {
                            view.settingsShown = true
                            settingsPage.forceActiveFocus()
                        }
                    }
                }

                Item {
                    id: lists
                    objectName: "lists"
                    Layout.fillWidth: true
                    Layout.fillHeight: true
                    clip: moving

                    // The three pages are side by side; which one is in the middle, on its way to `target`
                    readonly property int target: view.page === "calendar" ? 1 : view.page === "countdowns" ? 2 : 0
                    property real at: target
                    readonly property bool moving: at !== target
                    function bottomIn(item, tall, wide) {
                        return mapToItem(item, 0, height).y
                    }
                    property bool jumping: false     // (opened by the shortcut: there at once)

                    Behavior on at {
                        enabled: !lists.jumping && lists.width > 0
                        NumberAnimation {
                            duration: Look.appear(Kirigami.Units)
                            easing.type: Easing.OutCubic
                        }
                    }

                    ColumnLayout {
                        x: Math.round((0 - lists.at) * lists.width)
                        width: lists.width
                        height: lists.height
                        visible: Math.abs(lists.at) < 1
                        spacing: Kirigami.Units.smallSpacing * 2

                        QuickAdd {
                            id: taskAdd
                            Layout.fillWidth: true
                            lang: view.lang
                            enabled: view.store.configured
                            onSubmitted: fields => view.store.add(fields)
                            onFormRequested: form => view.openNewTask(form, taskAdd)
                            onDone: {
                                if (view.summoned) {
                                    view.summoned = false
                                    view.dismissed()
                                }
                            }
                        }

                        MovingList {
                            id: list
                            objectName: "taskList"
                            Layout.fillWidth: true
                            Layout.fillHeight: true
                            model: view.store.model

                            // A heading or a task
                            delegate: DelegateChooser {
                                role: "kind"

                                DelegateChoice {
                                    roleValue: "heading"

                                    SectionHeader {
                                        required property int index
                                        width: list.width
                                        lang: view.lang
                                        counts: view.store.counts
                                        away: waitingRows.away("group:" + heading)
                                        shut: waitingRows.shut("group:" + heading)
                                        collapsed: view.store.collapsed
                                        onActiveFocusChanged: {
                                            if (activeFocus)
                                                list.positionViewAtIndex(index, ListView.Contain)
                                        }
                                        onToggled: group => view.store.toggleGroup(group)
                                    }
                                }

                                DelegateChoice {
                                    TaskRow {
                                        required property int index
                                        width: list.width
                                        onActiveFocusChanged: {
                                            if (activeFocus)
                                                list.positionViewAtIndex(index, ListView.Contain)
                                        }
                                        lang: view.lang
                                        waits: waitingRows
                                        onTicked: {
                                            if (view.store.complete(taskId))
                                                waitingRows.ticked(key)
                                            else
                                                follow()  // (there was nothing to tick any more)
                                        }
                                        onUnticked: waitingRows.back(view.store.untick(key, taskId))
                                        onOpenRequested: id => view.openTask(id)
                                        onEventRequested: key => view.openEvent(key)
                                    }
                                }
                            }
                        }
                    }

                    // (exists only while shown, so the other pages cost nothing)
                    Loader {
                        id: calendarLoader
                        x: Math.round((1 - lists.at) * lists.width)
                        width: lists.width
                        height: lists.height
                        active: view.store.configured && (view.page === "calendar" || item !== null && Math.abs(lists.at - 1) < 1)
                        sourceComponent: CalendarPage {
                            store: view.store
                            lang: view.lang
                            onCalendarsRequested: view.calendarsShown = true
                            openDay: view.openDay
                            // (from the lower edge of the weeks to the upper one of the panel)
                            coveredWhenOpen: Math.max(0, dayPanel.target - (view.height - lists.bottomIn(view, view.height, view.width)))
                            onDayRequested: day => {
                                if (view.openDay === day) {
                                    view.closeDay()
                                } else {
                                    view.openDay = day
                                    dayPanel.takeFocus()
                                }
                            }
                            onCloseRequested: {
                                if (view.openDay !== "")
                                    view.closeDay()
                            }
                        }
                    }

                    ColumnLayout {
                        x: Math.round((2 - lists.at) * lists.width)
                        width: lists.width
                        height: lists.height
                        visible: Math.abs(lists.at - 2) < 1
                        spacing: Kirigami.Units.smallSpacing * 2

                        CountdownAdd {
                            id: countdownAdd
                            Layout.fillWidth: true
                            lang: view.lang
                            enabled: view.store.configured
                            onOpenRequested: name => view.openCountdown("", name)
                        }

                        MovingList {
                            id: countdownList
                            objectName: "countdownList"
                            Layout.fillWidth: true
                            Layout.fillHeight: true
                            model: view.store.countdownModel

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
                    }

                    ColumnLayout {
                        anchors.centerIn: parent
                        width: parent.width - Kirigami.Units.gridUnit * 4
                        visible: opacity > 0
                        opacity: !lists.moving && (view.page === "calendar" ? !view.store.configured
                                                   : (view.page === "tasks" ? list.count : countdownList.count) === 0) ? 1 : 0
                        spacing: Kirigami.Units.largeSpacing

                        Behavior on opacity {
                            enabled: !lists.moving
                            NumberAnimation {
                                duration: Look.change(Kirigami.Units)
                            }
                        }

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
        }
    }

    DayPanel {
        id: dayPanel
        anchors.fill: parent
        radius: view.card ? Kirigami.Units.gridUnit * 0.8 : 0
        store: view.store
        lang: view.lang
        day: view.openDay
        enabled: shown && !view.covered
        onCloseRequested: view.closeDay()
        onFormRequested: form => view.openNewTask(form, addField)
        onOpenRequested: id => view.openTask(id)
        onEventRequested: key => view.openEvent(key)
    }

    Loader {
        id: taskDialogLoader
        active: false
        anchors.fill: parent
        sourceComponent: TaskDialog {
            objectName: "taskDialog"
            property QuickAdd bar: null
            radius: dayPanel.radius
            lang: view.lang
            onSaveRequested: form => {
                if (bar)
                    bar.add(form)
                else if (isNew)
                    view.store.add(Logic.newFields(form, undefined, new Date(), lang))
                else
                    view.store.editItem(taskId, form)
            }
            onDeleteRequested: view.store.deleteItem(taskId)
            onGone: Qt.callLater(() => taskDialogLoader.active = false)
        }
    }

    Loader {
        id: eventDialogLoader
        active: false
        anchors.fill: parent
        sourceComponent: EventDialog {
            objectName: "eventDialog"
            radius: dayPanel.radius
            lang: view.lang
            onHideRequested: id => view.store.hideCalendar(id)
            onTaskRequested: key => view.openNewTask(Logic.eventForm(view.store.cache.calendars, view.store.events, key, view.lang))
            onGone: Qt.callLater(() => eventDialogLoader.active = false)
        }
    }

    Loader {
        id: countdownDialogLoader
        active: false
        anchors.fill: parent
        sourceComponent: CountdownDialog {
            objectName: "countdownDialog"
            radius: dayPanel.radius
            lang: view.lang
            onSaveRequested: form => {
                var done = editing ? view.store.editCountdown(countdownId, form) : view.store.addCountdown(form)
                if (done && !editing)
                    countdownAdd.reset()
            }
            onDeleteRequested: view.store.deleteCountdown(countdownId)
            onGone: Qt.callLater(() => countdownDialogLoader.active = false)
        }
    }

    // 'Agenda' / 'Kalendář' / 'Odpočty' in the heading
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
        color: Look.fade(Kirigami.Theme.textColor, strength)
        property real strength: active ? 1 : 0.38
        Behavior on strength {
            NumberAnimation {
                duration: Look.change(Kirigami.Units)
            }
        }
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
