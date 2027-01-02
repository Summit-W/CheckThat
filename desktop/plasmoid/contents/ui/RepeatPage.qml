import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// How an item repeats and until when, shown in place of the task's form: nothing changes
// until OK (the panel's button)
ColumnLayout {
    id: page
    objectName: "repeatPage"

    property string lang: "cs"
    property string day              // the item's start
    property var panel: Logic.repeatPanel(null, Logic.isoDay(new Date()))
    property bool picking: false     // the last day is being picked
    property bool unfolded: false    // the kinds of the end are shown
    property bool units: false       // the units of a custom repeat are shown
    readonly property bool weekly: panel.choice === "WEEKLY" || (panel.choice === "custom" && panel.kept === "" && panel.freq === "WEEKLY")

    function rule() {
        return Logic.panelRule(panel, day)
    }

    function show(rrule, start) {
        day = start
        panel = Logic.repeatPanel(rrule || null, start)
        picking = unfolded = units = false
        choices.itemAt(Math.max(0, choices.model.indexOf(panel.choice))).forceActiveFocus()
    }

    function change(changes) {
        panel = Logic.panelWith(panel, changes)
    }

    // The arrow keys go through the choices
    function step(index) {
        var next = choices.itemAt(index)
        if (next) {
            change({ choice: next.modelData })
            next.forceActiveFocus()
        }
    }

    function setEnd(kind) {
        picking = kind === "until"
        if (kind === "until")
            change({ until: panel.until || day, count: 0 })
        else
            change({ until: "", count: kind === "count" ? panel.count || 10 : 0 })
    }

    spacing: Kirigami.Units.smallSpacing

    Repeater {
        id: choices
        model: ["never", "DAILY", "WEEKLY", "MONTHLY", "YEARLY", "custom"]

        PlasmaComponents.RadioButton {
            required property string modelData
            required property int index
            objectName: "repeat-" + modelData
            Keys.onUpPressed: page.step(index - 1)
            Keys.onDownPressed: page.step(index + 1)
            text: Logic.t(page.lang, "repeat_" + modelData)
            checked: page.panel.choice === modelData
            onToggled: {
                page.change({ choice: modelData })
                checked = Qt.binding(() => page.panel.choice === modelData)
            }
        }
    }

    // 'Každý 2. týden' of a custom repeat
    RowLayout {
        visible: page.panel.choice === "custom"
        spacing: Kirigami.Units.smallSpacing
        Layout.leftMargin: Kirigami.Units.gridUnit

        PlasmaComponents.Label {
            text: Logic.t(page.lang, "every_" + page.panel.freq, null, page.panel.interval)
        }

        QQC2.SpinBox {
            objectName: "repeatInterval"
            from: 1
            to: 999
            editable: true
            value: page.panel.interval
            onValueModified: page.change({ interval: value })
        }

        PlasmaComponents.Label {
            visible: text !== ""
            text: Logic.t(page.lang, "after_interval")
        }

        PlasmaComponents.Button {
            id: unitButton
            objectName: "repeatUnit"
            text: Logic.t(page.lang, "unit_" + page.panel.freq, null, page.panel.interval)
            onClicked: page.units = !page.units
        }
    }

    Loader {
        active: page.units && page.panel.choice === "custom"
        visible: active
        Layout.fillWidth: true
        sourceComponent: Choices {
            objectName: "unitChoices"
            model: ["DAILY", "WEEKLY", "MONTHLY", "YEARLY"].map(freq => ({ value: freq, label: Logic.t(page.lang, "unit_" + freq, null, page.panel.interval) }))
            value: page.panel.freq
            onPicked: freq => {
                page.change({ freq: freq })
                page.units = false
                unitButton.forceActiveFocus()
            }
        }
    }

    // The weekdays
    Row {
        visible: page.weekly
        spacing: Kirigami.Units.smallSpacing
        Layout.leftMargin: Kirigami.Units.gridUnit

        Repeater {
            model: Logic.t(page.lang, "weekdays")

            Pressable {
                id: weekday
                required property string modelData
                required property int index
                readonly property bool on: page.panel.weekdays.indexOf(index) >= 0
                objectName: "weekday-" + index
                width: Kirigami.Units.gridUnit * 1.9
                height: width
                radius: width / 2
                Accessible.role: Accessible.CheckBox
                Accessible.name: Logic.t(page.lang, "weekdays_long")[index]
                Accessible.checked: on
                onClicked: page.panel = Logic.panelWithWeekday(page.panel, index)

                Rectangle {
                    anchors.fill: parent
                    anchors.margins: 2
                    radius: width / 2
                    color: weekday.on ? Kirigami.Theme.highlightColor : Look.fade(Kirigami.Theme.textColor, 0.08)
                }

                PlasmaComponents.Label {
                    anchors.centerIn: parent
                    text: weekday.modelData
                    font: Kirigami.Theme.smallFont
                    color: weekday.on ? Kirigami.Theme.highlightedTextColor : Kirigami.Theme.textColor
                }
            }
        }
    }

    SettingRow {
        id: endRow
        objectName: "repeatEndRow"
        visible: page.panel.choice !== "never"
        label: Logic.t(page.lang, "repeat_end")
        value: page.panel.count > 0 ? Logic.t(page.lang, "repeat_count")
             : page.panel.until !== "" ? Logic.dayLabel(page.panel.until, new Date(), page.lang) : Logic.t(page.lang, "repeat_never")
        onClicked: page.unfolded = !page.unfolded
    }

    Loader {
        active: endRow.visible && page.unfolded
        visible: active
        Layout.fillWidth: true
        sourceComponent: Choices {
            objectName: "endChoices"
            model: [["", "repeat_never"], ["until", "repeat_until"], ["count", "repeat_count"]].map(kind => ({ value: kind[0], label: Logic.t(page.lang, kind[1]) }))
            value: page.panel.count > 0 ? "count" : page.panel.until !== "" ? "until" : ""
            onPicked: kind => {
                page.setEnd(kind)
                page.unfolded = false
                endRow.forceActiveFocus()
            }
        }
    }

    QQC2.SpinBox {
        objectName: "repeatCount"
        visible: endRow.visible && page.panel.count > 0
        Layout.alignment: Qt.AlignRight
        from: 1
        to: 999
        editable: true
        value: Math.max(1, page.panel.count)
        Accessible.name: Logic.t(page.lang, "repeat_count")
        onValueModified: page.change({ count: value })
    }

    Loader {
        active: endRow.visible && page.picking
        visible: active
        Layout.fillWidth: true
        sourceComponent: MonthGrid {
            lang: page.lang
            selected: page.panel.until
            withYear: false
            onPicked: day => {
                page.change({ until: day < page.day ? page.day : day, count: 0 })
                page.picking = false
            }
        }
    }
}
