import QtQuick
import QtQuick.Layouts
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic

// A countdown, new or edited (docs/design/desktop/odpocty-a-upravy.html): name, Datum,
// Narozeniny, Známý rok, Připomínky. Nothing is added without a date.
Sheet {
    id: dialog

    property string countdownId: ""          // "" while adding
    readonly property bool editing: countdownId !== ""
    property string name: ""
    property string day: ""
    property bool birthday: true
    property bool yearKnown: true
    property bool reminders: true
    property bool picking: false              // the month shown under Datum

    signal saveRequested(var form)
    signal deleteRequested()

    function form() {
        return { name: nameField.text, day: day, birthday: birthday, yearKnown: yearKnown, reminders: reminders }
    }

    readonly property bool ready: nameField.text.trim() !== "" && day !== ""

    function accept() {
        if (!ready) {
            if (day === "")
                picking = true
            return
        }
        saveRequested(form())
        close()
    }

    function pickDay(value) {
        day = value
        picking = false
    }

    property string first: ""                 // as it opened
    readonly property string now: JSON.stringify([nameField.text, day, birthday, yearKnown, reminders])

    title: Logic.t(lang, editing ? "edit_countdown" : "add_countdown")
    unsaved: now !== first
    inner: picking && day !== ""
    onInnerClosed: {
        picking = false
        dateRow.forceActiveFocus()
    }
    onCloseRequested: close()

    function open() {
        nameField.text = name
        first = now
        picking = day === ""
        if (picking)
            calendar.show("")
        start()
        nameField.forceActiveFocus()
    }

    PlasmaComponents.TextField {
        id: nameField
        objectName: "countdownName"
        Layout.fillWidth: true
        placeholderText: Logic.t(dialog.lang, "name")
        maximumLength: 200
        onAccepted: dialog.accept()
    }

    SettingRow {
        id: dateRow
        objectName: "countdownDateRow"
        label: Logic.t(dialog.lang, "date")
        value: Logic.countdownDayLabel(dialog.day, dialog.yearKnown, dialog.lang)
        onClicked: {
            dialog.picking = !dialog.picking
            if (dialog.picking)
                calendar.show(dialog.day)
        }
    }

    MonthGrid {
        id: calendar
        objectName: "countdownCalendar"
        Layout.fillWidth: true
        visible: dialog.picking
        lang: dialog.lang
        selected: dialog.day
        withYear: true
        onPicked: day => dialog.pickDay(day)
    }

    SettingRow {
        objectName: "birthdaySwitch"
        label: Logic.t(dialog.lang, "birthday")
        toggle: true
        checked: dialog.birthday
        onToggled: on => dialog.birthday = on
    }

    SettingRow {
        objectName: "yearSwitch"
        label: Logic.t(dialog.lang, dialog.birthday ? "year_known" : "give_year")
        toggle: true
        checked: dialog.yearKnown
        onToggled: on => dialog.yearKnown = on
    }

    SettingRow {
        objectName: "remindersSwitch"
        label: Logic.t(dialog.lang, "reminders")
        value: Logic.t(dialog.lang, "countdown_reminders")
        toggle: true
        checked: dialog.reminders
        onToggled: on => dialog.reminders = on
    }

    buttons: [
        SheetButton {
            objectName: "countdownDelete"
            used: dialog.editing
            text: Logic.t(dialog.lang, "delete")
            icon.name: "edit-delete"
            onClicked: {
                dialog.deleteRequested()
                dialog.close()
            }
        },
        SheetButton {
            used: !dialog.editing
            text: Logic.t(dialog.lang, "cancel")
            onClicked: dialog.close()
        },
        SheetButton {
            objectName: "countdownSave"
            text: Logic.t(dialog.lang, "save")
            highlighted: true
            enabled: dialog.ready
            onClicked: dialog.accept()
        }
    ]
}
