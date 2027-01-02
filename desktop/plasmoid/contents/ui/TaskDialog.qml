import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic

// The whole form of a task, the same for a new one and for editing: title, all day, start,
// end, repeat, reminder, note. Closing it without saving changes nothing.
// A new task's dates follow the text of its title until one is picked here (as in the app).
Sheet {
    id: dialog

    property string taskId: ""           // "" for a new task
    readonly property bool isNew: taskId === ""
    property var form: Logic.newForm("", "", new Date(), "en")
    property var first: form             // as it opened
    property string picking: ""          // the day being picked: "start", "end" or ""
    property string typing: ""           // the time being picked
    property bool reminding: false       // the reminder is being picked
    property bool repeating: false       // the panel of the repeat is shown instead
    readonly property bool dated: form.day !== ""
    readonly property string problem: Logic.formProblem(form)
    readonly property string recognized: isNew ? Logic.formRecognized(form, new Date(), lang) : ""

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
        reminding = false
        repeating = false
    }

    title: Logic.t(lang, repeating ? "repeat" : isNew ? "add_task" : "edit_task")
    unsaved: repeating || JSON.stringify(form) !== JSON.stringify(first)
    crossGoesBack: repeating
    inner: repeating || picking !== "" || typing !== "" || reminding
    onCloseRequested: close()
    onInnerClosed: repeating ? closeRepeat() : fold()

    // The keyboard goes back to the row it was unfolded from
    function fold() {
        if (!inner)
            return
        var row = reminding ? reminderRow : picking === "start" ? startRow.dayButton : picking === "end" ? endRow.dayButton
                : typing === "start" ? startRow.timeButton : endRow.timeButton
        unfold("")
        row.forceActiveFocus()
    }

    function open() {
        start()
        titleField.forceActiveFocus()
        if (isNew)
            titleField.cursorPosition = titleField.text.length
    }

    // One of the rows shows what there is to pick under it: "picking", "typing" or "reminding"
    function unfold(what, which) {
        picking = what === "picking" && picking !== which ? which : ""
        typing = what === "typing" && typing !== which ? which : ""
        reminding = what === "reminding" && !reminding
    }

    // A change of the dates by hand; from then on the title no longer moves them
    function change(next) {
        form = Logic.formWith(next, { manual: true })
    }

    function setDay(which, day) {
        fold()
        change(which === "start" ? Logic.formWithStart(form, day, form.minutes) : Logic.formWith(form, { endDay: day }))
    }

    function setMinutes(which, minutes) {
        fold()
        change(which === "start" ? Logic.formWithStart(form, form.day, minutes) : Logic.formWith(form, { endMinutes: minutes }))
    }

    function accept() {
        if (problem !== "")
            return
        saveRequested(form)
        close()
    }

    RepeatPage {
        id: repeatPage
        visible: dialog.repeating
        lang: dialog.lang
    }

    ColumnLayout {
        id: formPage
        Layout.fillWidth: true
        visible: !dialog.repeating
        spacing: Kirigami.Units.smallSpacing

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
            onDayClicked: dialog.unfold("picking", "start")
            onTimeClicked: dialog.unfold("typing", "start")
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
            onDayClicked: dialog.unfold("picking", "end")
            onTimeClicked: dialog.unfold("typing", "end")
            onRemoved: {
                dialog.unfold("")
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
            onClicked: dialog.unfold("reminding")
        }

        Loader {
            active: dialog.reminding
            visible: active
            Layout.fillWidth: true
            sourceComponent: Choices {
                objectName: "reminderChoices"
                model: Logic.reminderChoices(dialog.form, dialog.first).map(key => ({ value: key, label: Logic.reminderLabel(key, dialog.lang) }))
                value: dialog.form.reminder
                onPicked: key => {
                    dialog.form = Logic.formWith(dialog.form, { reminder: key })
                    dialog.fold()
                }
            }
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
    }

    buttons: [
        SheetButton {
            id: deleteButton
            objectName: "taskDelete"
            used: !dialog.isNew && !dialog.repeating
            text: Logic.t(dialog.lang, "delete")
            icon.name: "edit-delete"
            onClicked: {
                dialog.deleteRequested()
                dialog.close()
            }
        },
        SheetButton {
            id: cancelButton
            used: dialog.isNew || dialog.repeating
            text: Logic.t(dialog.lang, "cancel")
            onClicked: dialog.repeating ? dialog.closeRepeat() : dialog.close()
        },
        SheetButton {
            objectName: "taskSave"
            used: !dialog.repeating
            text: Logic.t(dialog.lang, "save")
            highlighted: true
            enabled: dialog.problem === ""
            onClicked: dialog.accept()
        },
        SheetButton {
            objectName: "repeatApply"
            used: dialog.repeating
            text: Logic.t(dialog.lang, "ok")
            highlighted: true
            onClicked: {
                dialog.form = Logic.formWith(dialog.form, { rrule: repeatPage.rule() })
                dialog.closeRepeat()
            }
        }
    ]

    function openRepeat() {
        unfold("")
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

    // The common times, and any other one typed
    component TimeTyping: Loader {
        id: timeTyping
        property string which
        readonly property int minutes: which === "start" ? dialog.form.minutes : dialog.form.endMinutes
        active: dialog.typing === which
        visible: active
        Layout.fillWidth: true

        sourceComponent: ColumnLayout {
            objectName: "timeChoices"
            spacing: Kirigami.Units.smallSpacing

            function confirm() {
                var minutes = Logic.parseClock(customTime.text)
                if (minutes >= 0)
                    dialog.setMinutes(timeTyping.which, minutes)
            }

            GridLayout {
                Layout.fillWidth: true
                columns: 4
                rowSpacing: Kirigami.Units.smallSpacing
                columnSpacing: Kirigami.Units.smallSpacing

                Repeater {
                    model: Logic.commonTimes()

                    PlasmaComponents.ToolButton {
                        required property int modelData
                        objectName: "time-" + modelData
                        Layout.fillWidth: true
                        Layout.preferredWidth: 1
                        text: Logic.clockText(modelData)
                        checked: timeTyping.minutes === modelData
                        onClicked: dialog.setMinutes(timeTyping.which, modelData)
                    }
                }
            }

            RowLayout {
                spacing: Kirigami.Units.smallSpacing

                PlasmaComponents.TextField {
                    id: customTime
                    objectName: "customTime"
                    Layout.fillWidth: true
                    Layout.preferredWidth: 1
                    placeholderText: Logic.t(dialog.lang, "other_time")
                    Accessible.name: Logic.t(dialog.lang, "other_time")
                    inputMethodHints: Qt.ImhPreferNumbers
                    text: Logic.clockText(Math.max(0, timeTyping.minutes))
                    onAccepted: confirm()
                    Component.onCompleted: {
                        forceActiveFocus()
                        selectAll()
                    }
                }

                PlasmaComponents.Button {
                    text: Logic.t(dialog.lang, "ok")
                    enabled: Logic.parseClock(customTime.text) >= 0
                    onClicked: confirm()
                }
            }
        }
    }
}
