import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// The countdown window (docs/desktop-design/odpocty-a-upravy.html): name, Datum,
// Narozeniny, Známý rok, Připomínky. Adding: Enter adds, Esc cancels. Editing
// adds Smazat / Zrušit / Uložit. Nothing is added without a date.
PlasmaComponents.Popup {
    id: dialog

    property string lang: "cs"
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

    onAboutToShow: {
        nameField.text = name
        picking = day === ""
        if (picking)
            calendar.show("")
        nameField.forceActiveFocus()
    }

    width: Kirigami.Units.gridUnit * 18
    padding: Kirigami.Units.largeSpacing
    modal: false
    focus: true
    closePolicy: QQC2.Popup.CloseOnEscape | QQC2.Popup.CloseOnPressOutside

    contentItem: ColumnLayout {
        spacing: Kirigami.Units.smallSpacing

        Keys.onReturnPressed: dialog.accept()
        Keys.onEnterPressed: dialog.accept()

        PlasmaComponents.Label {
            text: Logic.t(dialog.lang, dialog.editing ? "edit_countdown" : "add_countdown")
            font.bold: true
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

        Text {
            visible: !dialog.editing
            Layout.topMargin: Kirigami.Units.smallSpacing
            text: Logic.t(dialog.lang, "countdown_hint")
            color: Look.fade(Kirigami.Theme.textColor, 0.5)
            font: Kirigami.Theme.smallFont
        }

        RowLayout {
            visible: dialog.editing
            Layout.fillWidth: true
            Layout.topMargin: Kirigami.Units.smallSpacing

            PlasmaComponents.Button {
                objectName: "countdownDelete"
                text: Logic.t(dialog.lang, "delete")
                flat: true
                icon.name: "edit-delete"
                onClicked: {
                    dialog.deleteRequested()
                    dialog.close()
                }
            }

            Item {
                Layout.fillWidth: true
            }

            PlasmaComponents.Button {
                text: Logic.t(dialog.lang, "cancel")
                onClicked: dialog.close()
            }

            PlasmaComponents.Button {
                objectName: "countdownSave"
                text: Logic.t(dialog.lang, "save")
                highlighted: true
                enabled: dialog.ready
                onClicked: dialog.accept()
            }
        }
    }
}
