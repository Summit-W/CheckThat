import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic

// The whole form of a task, the same for a new one and for editing: title, all day, start,
// end, repeat, reminder, note. Closing it without saving changes nothing.
// A new task's dates follow the text of its title until one is picked here (as in the app).
FittingPopup {
    id: dialog

    property string lang: "cs"
    property string taskId: ""           // "" for a new task
    readonly property bool isNew: taskId === ""
    property var form: Logic.newForm("", "", new Date(), "en")
    property var first: form             // as it opened
    property string picking: ""          // the day being picked: "start", "end" or ""
    property string typing: ""           // the time being typed
    property bool repeating: false       // the panel of the repeat is shown instead
    readonly property bool dated: form.day !== ""
    readonly property string problem: Logic.formProblem(form)
    readonly property string recognized: isNew ? Logic.recognizedLabel(form.title, new Date(), lang) : ""

    signal saveRequested(var form)
    signal deleteRequested()

    // With Logic.itemForm(...) and the item's id, or Logic.newForm(...) and ""
    function fill(id, filled) {
        taskId = id
        first = filled
        form = filled
        titleField.text = filled.title
        notesField.text = filled.notes
        picking = ""
        typing = ""
        repeating = false
    }

    // A change of the dates by hand; from then on the title no longer moves them
    function change(next) {
        form = Logic.formWith(next, { manual: true })
    }

    function setDay(which, day) {
        picking = ""
        change(which === "start" ? Logic.formWithStart(form, day, form.minutes) : Logic.formWith(form, { endDay: day }))
    }

    function setMinutes(which, minutes) {
        typing = ""
        change(which === "start" ? Logic.formWithStart(form, form.day, minutes) : Logic.formWith(form, { endMinutes: minutes }))
    }

    function pick(which) {
        typing = ""
        picking = picking === which ? "" : which
    }

    function accept() {
        if (problem !== "")
            return
        saveRequested(form)
        close()
    }

    onOpened: {
        titleField.forceActiveFocus()
        if (isNew)
            titleField.cursorPosition = titleField.text.length
    }

    padding: Kirigami.Units.largeSpacing
    focus: true
    closePolicy: QQC2.Popup.CloseOnEscape | QQC2.Popup.CloseOnPressOutside

    contentItem: Item {
        implicitWidth: Math.max(Kirigami.Units.gridUnit * 18, formPage.implicitWidth, repeatPage.visible ? repeatPage.implicitWidth : 0)
        implicitHeight: dialog.repeating ? repeatPage.implicitHeight : formPage.implicitHeight

        // Esc closes only what is on top: the repeat, an open calendar, then the window
        Keys.onEscapePressed: event => {
            event.accepted = dialog.repeating || dialog.picking !== "" || dialog.typing !== ""
            if (dialog.repeating)
                dialog.closeRepeat()
            dialog.picking = ""
            dialog.typing = ""
        }

        RepeatPage {
            id: repeatPage
            anchors.fill: parent
            visible: dialog.repeating
            lang: dialog.lang
            onApplied: rrule => {
                dialog.form = Logic.formWith(dialog.form, { rrule: rrule })
                dialog.closeRepeat()
            }
            onCancelled: dialog.closeRepeat()
        }

        ColumnLayout {
            id: formPage
            anchors.fill: parent
            visible: !dialog.repeating
            spacing: Kirigami.Units.smallSpacing

            RowLayout {
                Layout.fillWidth: true

                PlasmaComponents.Label {
                    Layout.fillWidth: true
                    text: Logic.t(dialog.lang, dialog.isNew ? "add_task" : "edit_task")
                    font.bold: true
                    elide: Text.ElideRight
                }

                PlasmaComponents.ToolButton {
                    icon.name: "window-close"
                    display: QQC2.AbstractButton.IconOnly
                    text: Logic.t(dialog.lang, "close")
                    onClicked: dialog.close()
                }
            }

            PlasmaComponents.TextField {
                id: titleField
                objectName: "taskTitle"
                Layout.fillWidth: true
                placeholderText: Logic.t(dialog.lang, "name")
                maximumLength: 500
                onTextChanged: {
                    if (text !== dialog.form.title)
                        dialog.form = dialog.isNew ? Logic.formWithText(dialog.form, text, new Date(), dialog.lang)
                                                   : Logic.formWith(dialog.form, { title: text })
                }
                onAccepted: dialog.accept()
            }

            PlasmaComponents.Label {
                objectName: "taskRecognized"
                Layout.fillWidth: true
                visible: dialog.recognized !== ""
                text: Logic.t(dialog.lang, "recognized") + " " + dialog.recognized
                font: Kirigami.Theme.smallFont
                elide: Text.ElideRight
                opacity: 0.7
            }

            SettingRow {
                objectName: "taskAllDayRow"
                label: Logic.capitalized(Logic.t(dialog.lang, "all_day"))
                toggle: true
                checked: dialog.form.minutes < 0
                onToggled: on => dialog.change(Logic.formWithAllDay(dialog.form, on, new Date()))
            }

            MomentRow {
                id: startRow
                objectName: "taskStartRow"
                lang: dialog.lang
                label: Logic.t(dialog.lang, "start")
                day: dialog.form.day
                minutes: dialog.form.minutes
                onDayClicked: dialog.pick("start")
                onTimeClicked: timeMenu.show("start", startRow.timeButton)
            }

            DayPicker {
                which: "start"
            }

            TimeTyping {
                which: "start"
            }

            MomentRow {
                id: endRow
                objectName: "taskEndRow"
                visible: dialog.form.endDay !== ""
                lang: dialog.lang
                label: Logic.t(dialog.lang, "end")
                day: dialog.form.endDay
                minutes: dialog.form.endMinutes
                removable: true
                onDayClicked: dialog.pick("end")
                onTimeClicked: timeMenu.show("end", endRow.timeButton)
                onRemoved: {
                    dialog.picking = ""
                    dialog.typing = ""
                    dialog.change(Logic.formWithEnd(dialog.form, false))
                }
            }

            SettingRow {
                objectName: "taskAddEndRow"
                visible: !endRow.visible
                label: Logic.t(dialog.lang, "end")
                value: Logic.t(dialog.lang, dialog.dated ? "add" : "needs_date")
                enabled: dialog.dated
                onClicked: dialog.change(Logic.formWithEnd(dialog.form, true))
            }

            DayPicker {
                which: "end"
            }

            TimeTyping {
                which: "end"
            }

            PlasmaComponents.Label {
                objectName: "taskProblem"
                visible: dialog.problem === "end"
                text: Logic.t(dialog.lang, "end_before_start")
                font: Kirigami.Theme.smallFont
                color: Kirigami.Theme.negativeTextColor
            }

            SettingRow {
                id: repeatRow
                objectName: "taskRepeatRow"
                label: Logic.t(dialog.lang, "repeat")
                value: dialog.dated ? Logic.repeatText(dialog.form.rrule, dialog.lang) : Logic.t(dialog.lang, "needs_date")
                enabled: dialog.dated
                onClicked: dialog.openRepeat()
            }

            SettingRow {
                id: reminderRow
                objectName: "taskReminderRow"
                label: Logic.t(dialog.lang, "reminder")
                value: dialog.dated ? Logic.reminderLabel(dialog.form.reminder, dialog.lang) : Logic.t(dialog.lang, "needs_date")
                enabled: dialog.dated
                onClicked: reminderMenu.popup(reminderRow, reminderRow.width - reminderMenu.implicitWidth, reminderRow.height)
            }

            PlasmaComponents.TextArea {
                id: notesField
                objectName: "taskNotes"
                Layout.fillWidth: true
                Layout.topMargin: Kirigami.Units.smallSpacing
                Layout.preferredHeight: Math.max(Kirigami.Units.gridUnit * 3.5, implicitHeight)
                Layout.maximumHeight: Kirigami.Units.gridUnit * 9
                placeholderText: Logic.t(dialog.lang, "note")
                Accessible.name: Logic.t(dialog.lang, "note")
                wrapMode: TextEdit.Wrap
                KeyNavigation.priority: KeyNavigation.BeforeItem
                KeyNavigation.tab: dialog.isNew ? cancelButton : deleteButton
                onTextChanged: {
                    if (text !== dialog.form.notes)
                        dialog.form = Logic.formWith(dialog.form, { notes: text })
                }
            }

            RowLayout {
                Layout.fillWidth: true
                Layout.topMargin: Kirigami.Units.smallSpacing

                PlasmaComponents.Button {
                    id: deleteButton
                    objectName: "taskDelete"
                    visible: !dialog.isNew
                    text: Logic.t(dialog.lang, "delete")
                    icon.name: "edit-delete"
                    flat: true
                    onClicked: {
                        dialog.deleteRequested()
                        dialog.close()
                    }
                }

                Item {
                    Layout.fillWidth: true
                }

                PlasmaComponents.Button {
                    id: cancelButton
                    visible: dialog.isNew
                    text: Logic.t(dialog.lang, "cancel")
                    onClicked: dialog.close()
                }

                PlasmaComponents.Button {
                    objectName: "taskSave"
                    text: Logic.t(dialog.lang, "save")
                    highlighted: true
                    enabled: dialog.problem === ""
                    onClicked: dialog.accept()
                }
            }
        }
    }

    function openRepeat() {
        picking = ""
        typing = ""
        repeating = true
        repeatPage.show(form.rrule, form.day)
    }

    function closeRepeat() {
        repeating = false
        repeatRow.forceActiveFocus()
    }

    // The month under the row whose day is being picked; it exists only while open
    component DayPicker: Loader {
        id: dayPicker
        property string which
        active: dialog.picking === which
        visible: active
        Layout.fillWidth: true

        sourceComponent: ColumnLayout {
            MonthGrid {
                Layout.fillWidth: true
                lang: dialog.lang
                selected: dayPicker.which === "start" ? dialog.form.day : dialog.form.endDay
                withYear: false
                onPicked: day => dialog.setDay(dayPicker.which, day)
            }

            PlasmaComponents.Button {
                visible: dayPicker.which === "start"
                Layout.alignment: Qt.AlignRight
                text: Logic.t(dialog.lang, "no_date")
                flat: true
                onClicked: dialog.setDay("start", "")
            }
        }
    }

    // Any other time, typed
    component TimeTyping: Loader {
        id: timeTyping
        property string which
        active: dialog.typing === which
        visible: active
        Layout.fillWidth: true

        sourceComponent: RowLayout {
            spacing: Kirigami.Units.smallSpacing

            function confirm() {
                var minutes = Logic.parseClock(customTime.text)
                if (minutes >= 0)
                    dialog.setMinutes(timeTyping.which, minutes)
            }

            PlasmaComponents.TextField {
                id: customTime
                objectName: "customTime"
                Layout.fillWidth: true
                placeholderText: "13:45"
                inputMethodHints: Qt.ImhPreferNumbers
                text: Logic.clockText(Math.max(0, timeTyping.which === "start" ? dialog.form.minutes : dialog.form.endMinutes))
                onAccepted: parent.confirm()
                Component.onCompleted: {
                    forceActiveFocus()
                    selectAll()
                }
            }

            PlasmaComponents.Button {
                text: Logic.t(dialog.lang, "ok")
                enabled: Logic.parseClock(customTime.text) >= 0
                onClicked: parent.confirm()
            }
        }
    }

    PlasmaComponents.Menu {
        id: timeMenu
        objectName: "timeMenu"

        property string which: "start"
        property var options: []

        function show(which, button) {
            dialog.picking = ""
            timeMenu.which = which
            popup(button, 0, button.height)
        }

        onAboutToShow: options = Logic.commonTimes()

        Instantiator {
            model: timeMenu.options
            delegate: PlasmaComponents.MenuItem {
                required property int modelData
                text: Logic.clockText(modelData)
                checkable: true
                checked: (timeMenu.which === "start" ? dialog.form.minutes : dialog.form.endMinutes) === modelData
                onTriggered: dialog.setMinutes(timeMenu.which, modelData)
            }
            onObjectAdded: (index, object) => timeMenu.insertItem(index, object)
            onObjectRemoved: (index, object) => timeMenu.removeItem(object)
        }

        PlasmaComponents.MenuSeparator {}

        PlasmaComponents.MenuItem {
            text: Logic.t(dialog.lang, "other_time") + "…"
            onTriggered: dialog.typing = timeMenu.which
        }
    }

    PlasmaComponents.Menu {
        id: reminderMenu
        objectName: "reminderMenu"

        property var options: []
        onAboutToShow: options = Logic.reminderChoices(dialog.form, dialog.first)

        Instantiator {
            model: reminderMenu.options
            delegate: PlasmaComponents.MenuItem {
                required property string modelData
                text: Logic.reminderLabel(modelData, dialog.lang)
                checkable: true
                checked: dialog.form.reminder === modelData
                onTriggered: dialog.form = Logic.formWith(dialog.form, { reminder: modelData })
            }
            onObjectAdded: (index, object) => reminderMenu.insertItem(index, object)
            onObjectRemoved: (index, object) => reminderMenu.removeItem(object)
        }
    }
}
