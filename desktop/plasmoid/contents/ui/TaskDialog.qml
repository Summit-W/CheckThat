import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// The task window: title, Datum, Čas, Připomínka, Opakování (only shown; it is
// changed on the phone), Popisek, and Smazat / Zrušit / Uložit.
PlasmaComponents.Popup {
    id: dialog

    property string lang: "cs"
    property string taskId: ""
    property string title: ""
    property string day: ""
    property int minutes: -1
    property string reminder: "none"
    property string notes: ""
    property string repeat: ""
    property string firstReminder: "none"    // as the item came, for the 'other' choice
    property bool firstHasTime: false
    property bool picking: false
    property bool typingTime: false

    signal saveRequested(var form)
    signal deleteRequested()

    // Called by the list with Logic.itemForm(...)
    function fill(id, form) {
        taskId = id
        title = form.title
        day = form.day
        minutes = form.minutes
        reminder = form.reminder
        notes = form.notes
        repeat = form.repeat
        firstReminder = form.reminder
        firstHasTime = form.minutes >= 0
    }

    function reminderFits(key) {
        if (key === "other")
            return firstReminder === "other" && firstHasTime === (minutes >= 0)
        return Logic.validReminder(key, minutes >= 0)
    }

    function setDay(value) {
        day = value
        picking = false
        if (value === "") {
            minutes = -1
            reminder = "none"
        } else if (!reminderFits(reminder)) {
            reminder = "none"
        }
    }

    function setMinutes(value) {
        if (value >= 0 && day === "")
            day = Logic.dayForClock(value, new Date())
        minutes = value
        if (!reminderFits(reminder))
            reminder = firstReminder === "other" && reminderFits("other") ? "other" : "none"
    }

    function confirmTime() {
        var value = Logic.parseClock(customTime.text)
        if (value >= 0) {
            setMinutes(value)
            typingTime = false
        }
    }

    function form() {
        return { title: titleField.text, day: day, minutes: minutes, reminder: reminder, notes: notesField.text }
    }

    readonly property bool ready: titleField.text.trim() !== ""

    function accept() {
        if (!ready)
            return
        saveRequested(form())
        close()
    }

    onAboutToShow: {
        titleField.text = title
        notesField.text = notes
        picking = false
        typingTime = false
        titleField.forceActiveFocus()
    }

    padding: Kirigami.Units.largeSpacing
    focus: true
    closePolicy: QQC2.Popup.CloseOnEscape | QQC2.Popup.CloseOnPressOutside

    contentItem: ColumnLayout {
        spacing: Kirigami.Units.smallSpacing

        PlasmaComponents.Label {
            text: Logic.t(dialog.lang, "edit_task")
            font.bold: true
        }

        PlasmaComponents.TextField {
            id: titleField
            objectName: "taskTitle"
            Layout.fillWidth: true
            placeholderText: Logic.t(dialog.lang, "name")
            maximumLength: 500
            onAccepted: dialog.accept()
        }

        SettingRow {
            objectName: "taskDateRow"
            label: Logic.t(dialog.lang, "date")
            value: dialog.day !== "" ? Logic.dayLabel(dialog.day, new Date(), dialog.lang) : Logic.t(dialog.lang, "no_date")
            onClicked: {
                dialog.picking = !dialog.picking
                if (dialog.picking)
                    calendar.show(dialog.day)
            }
        }

        ColumnLayout {
            visible: dialog.picking
            Layout.fillWidth: true

            MonthGrid {
                id: calendar
                Layout.fillWidth: true
                lang: dialog.lang
                selected: dialog.day
                withYear: false
                onPicked: day => dialog.setDay(day)
            }

            PlasmaComponents.Button {
                Layout.alignment: Qt.AlignRight
                text: Logic.t(dialog.lang, "no_date")
                flat: true
                onClicked: dialog.setDay("")
            }
        }

        SettingRow {
            id: timeRow
            objectName: "taskTimeRow"
            label: Logic.t(dialog.lang, "time")
            value: dialog.minutes >= 0 ? Logic.clockText(dialog.minutes) : Logic.t(dialog.lang, "no_time")
            onClicked: timeMenu.popup(timeRow, timeRow.width - timeMenu.implicitWidth, timeRow.height)
        }

        RowLayout {
            Layout.fillWidth: true
            visible: dialog.typingTime
            spacing: Kirigami.Units.smallSpacing

            PlasmaComponents.TextField {
                id: customTime
                Layout.fillWidth: true
                placeholderText: "13:45"
                inputMethodHints: Qt.ImhPreferNumbers
                onAccepted: dialog.confirmTime()
            }

            PlasmaComponents.Button {
                text: Logic.t(dialog.lang, "ok")
                enabled: Logic.parseClock(customTime.text) >= 0
                onClicked: dialog.confirmTime()
            }
        }

        SettingRow {
            id: reminderRow
            objectName: "taskReminderRow"
            label: Logic.t(dialog.lang, "reminder")
            value: dialog.day !== "" ? Logic.reminderLabel(dialog.reminder, dialog.lang) : Logic.t(dialog.lang, "needs_date")
            enabled: dialog.day !== ""
            onClicked: reminderMenu.popup(reminderRow, reminderRow.width - reminderMenu.implicitWidth, reminderRow.height)
        }

        SettingRow {
            objectName: "taskRepeatRow"
            label: Logic.t(dialog.lang, "repeat")
            value: dialog.repeat
            clickable: false
        }

        PlasmaComponents.Label {
            Layout.topMargin: Kirigami.Units.smallSpacing
            text: Logic.t(dialog.lang, "notes")
            font: Kirigami.Theme.smallFont
            opacity: 0.7
        }

        PlasmaComponents.TextArea {
            id: notesField
            objectName: "taskNotes"
            Layout.fillWidth: true
            Layout.preferredHeight: Math.max(Kirigami.Units.gridUnit * 3.5, implicitHeight)
            Layout.maximumHeight: Kirigami.Units.gridUnit * 9
            wrapMode: TextEdit.Wrap
        }

        RowLayout {
            Layout.fillWidth: true
            Layout.topMargin: Kirigami.Units.smallSpacing

            PlasmaComponents.Button {
                objectName: "taskDelete"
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
                text: Logic.t(dialog.lang, "cancel")
                onClicked: dialog.close()
            }

            PlasmaComponents.Button {
                objectName: "taskSave"
                text: Logic.t(dialog.lang, "save")
                highlighted: true
                enabled: dialog.ready
                onClicked: dialog.accept()
            }
        }
    }

    PlasmaComponents.Menu {
        id: timeMenu

        property var options: []
        onAboutToShow: options = [-1].concat(Logic.commonTimes())

        Instantiator {
            model: timeMenu.options
            delegate: PlasmaComponents.MenuItem {
                required property int modelData
                text: modelData >= 0 ? Logic.clockText(modelData) : Logic.t(dialog.lang, "no_time")
                checkable: true
                checked: dialog.minutes === modelData
                onTriggered: dialog.setMinutes(modelData)
            }
            onObjectAdded: (index, object) => timeMenu.insertItem(index, object)
            onObjectRemoved: (index, object) => timeMenu.removeItem(object)
        }

        PlasmaComponents.MenuSeparator {}

        PlasmaComponents.MenuItem {
            text: Logic.t(dialog.lang, "other_time") + "…"
            onTriggered: {
                dialog.typingTime = true
                customTime.text = dialog.minutes >= 0 ? Logic.clockText(dialog.minutes) : ""
                customTime.forceActiveFocus()
            }
        }
    }

    PlasmaComponents.Menu {
        id: reminderMenu

        property var options: []
        onAboutToShow: options = Logic.reminderOptions(dialog.minutes >= 0)
            .concat(dialog.reminderFits("other") ? ["other"] : [])

        Instantiator {
            model: reminderMenu.options
            delegate: PlasmaComponents.MenuItem {
                required property string modelData
                text: Logic.reminderLabel(modelData, dialog.lang)
                checkable: true
                checked: dialog.reminder === modelData
                onTriggered: dialog.reminder = modelData
            }
            onObjectAdded: (index, object) => reminderMenu.insertItem(index, object)
            onObjectRemoved: (index, object) => reminderMenu.removeItem(object)
        }
    }
}
