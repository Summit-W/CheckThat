import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// The date window, as in TickTick: quick days, a month, then Time and Reminder
// rows, and Zrušit / OK. Changes apply at once; OK closes, Zrušit drops the date.
PlasmaComponents.Popup {
    id: popup

    property var target              // the add field whose day, time and reminder this sets
    property string lang: "cs"
    property int year: 2026
    property int month: 1
    property string today: ""
    property var quickDays: []
    property bool typingTime: false

    function shift(months) {
        var index = year * 12 + month - 1 + months
        year = Math.floor(index / 12)
        month = index % 12 + 1
    }

    function confirmTime() {
        var minutes = Logic.parseClock(customTime.text)
        if (minutes >= 0) {
            target.setMinutes(minutes)
            typingTime = false
        }
    }

    onAboutToShow: {
        var now = new Date()
        today = Logic.isoDay(now)
        quickDays = Logic.quickDays(now)
        var shown = target.day !== "" ? Logic.parseDay(target.day) : now
        year = shown.getFullYear()
        month = shown.getMonth() + 1
    }

    padding: Kirigami.Units.largeSpacing
    focus: true

    contentItem: ColumnLayout {
        spacing: Kirigami.Units.smallSpacing

        Keys.onReturnPressed: popup.close()

        GridLayout {
            Layout.fillWidth: true
            columns: 2
            rowSpacing: Kirigami.Units.smallSpacing
            columnSpacing: Kirigami.Units.smallSpacing

            Repeater {
                model: popup.quickDays

                PlasmaComponents.Button {
                    required property var modelData
                    Layout.fillWidth: true
                    text: Logic.t(popup.lang, modelData.key)
                    checked: popup.target.day === modelData.day
                    focusPolicy: Qt.NoFocus
                    onClicked: {
                        popup.target.setDay(modelData.day)
                        if (modelData.day === "")
                            popup.close()
                    }
                }
            }
        }

        Kirigami.Separator {
            Layout.fillWidth: true
            Layout.topMargin: Kirigami.Units.smallSpacing
            Layout.bottomMargin: Kirigami.Units.smallSpacing
        }

        RowLayout {
            Layout.fillWidth: true

            PlasmaComponents.ToolButton {
                icon.name: "go-previous"
                display: QQC2.AbstractButton.IconOnly
                text: "‹"
                focusPolicy: Qt.NoFocus
                onClicked: popup.shift(-1)
            }

            Kirigami.Heading {
                Layout.fillWidth: true
                level: 4
                horizontalAlignment: Text.AlignHCenter
                text: Logic.monthTitle(popup.year, popup.month, popup.lang)
            }

            PlasmaComponents.ToolButton {
                icon.name: "go-next"
                display: QQC2.AbstractButton.IconOnly
                text: "›"
                focusPolicy: Qt.NoFocus
                onClicked: popup.shift(1)
            }
        }

        GridLayout {
            columns: 7
            rowSpacing: 0
            columnSpacing: 0

            WheelHandler {
                onWheel: event => popup.shift(event.angleDelta.y > 0 ? -1 : 1)
            }

            Repeater {
                model: Logic.t(popup.lang, "weekdays")

                PlasmaComponents.Label {
                    required property string modelData
                    Layout.fillWidth: true
                    horizontalAlignment: Text.AlignHCenter
                    text: modelData
                    font: Kirigami.Theme.smallFont
                    opacity: 0.6
                }
            }

            Repeater {
                model: Logic.monthDays(popup.year, popup.month)

                PlasmaComponents.ToolButton {
                    id: dayButton
                    required property var modelData
                    Layout.preferredWidth: Kirigami.Units.gridUnit * 2
                    Layout.preferredHeight: Kirigami.Units.gridUnit * 2
                    text: modelData.number
                    checked: popup.target.day === modelData.day
                    opacity: modelData.inMonth ? 1 : 0.5
                    focusPolicy: Qt.NoFocus
                    onClicked: popup.target.setDay(modelData.day)

                    // Today, ringed
                    Rectangle {
                        anchors.centerIn: parent
                        width: Math.min(parent.width, parent.height) - Kirigami.Units.smallSpacing
                        height: width
                        radius: width / 2
                        color: "transparent"
                        border.color: Kirigami.Theme.highlightColor
                        border.width: 1
                        visible: dayButton.modelData.day === popup.today && !dayButton.checked
                    }
                }
            }
        }

        Kirigami.Separator {
            Layout.fillWidth: true
            Layout.topMargin: Kirigami.Units.smallSpacing
        }

        OptionRow {
            id: timeRow
            objectName: "timeRow"
            Layout.fillWidth: true
            iconName: "clock"
            label: Logic.t(popup.lang, "time")
            value: popup.target.minutes >= 0 ? Logic.clockText(popup.target.minutes) : Logic.t(popup.lang, "no_time")
            onClicked: timeMenu.popup(timeRow, timeRow.width - timeMenu.implicitWidth, timeRow.height)
        }

        RowLayout {
            Layout.fillWidth: true
            visible: popup.typingTime
            spacing: Kirigami.Units.smallSpacing

            PlasmaComponents.TextField {
                id: customTime
                Layout.fillWidth: true
                placeholderText: "13:45"
                inputMethodHints: Qt.ImhPreferNumbers
                onAccepted: popup.confirmTime()
            }

            PlasmaComponents.Button {
                text: Logic.t(popup.lang, "ok")
                enabled: Logic.parseClock(customTime.text) >= 0
                onClicked: popup.confirmTime()
            }
        }

        OptionRow {
            id: reminderRow
            objectName: "reminderRow"
            Layout.fillWidth: true
            iconName: "notifications"
            label: Logic.t(popup.lang, "reminder")
            value: popup.target.day !== "" ? Logic.reminderLabel(popup.target.reminder, popup.lang) : Logic.t(popup.lang, "needs_date")
            enabled: popup.target.day !== ""
            onClicked: reminderMenu.popup(reminderRow, reminderRow.width - reminderMenu.implicitWidth, reminderRow.height)
        }

        RowLayout {
            Layout.fillWidth: true
            Layout.topMargin: Kirigami.Units.smallSpacing

            PlasmaComponents.Button {
                text: Logic.t(popup.lang, "clear")
                flat: true
                onClicked: {
                    popup.target.setDay("")
                    popup.close()
                }
            }

            Item {
                Layout.fillWidth: true
            }

            PlasmaComponents.Button {
                text: Logic.t(popup.lang, "ok")
                highlighted: true
                onClicked: popup.close()
            }
        }
    }

    PlasmaComponents.Menu {
        id: timeMenu
        objectName: "timeMenu"

        // Built afresh each time, so the tick always matches the current choice
        property var options: []
        onAboutToShow: options = [-1].concat(Logic.commonTimes())

        Instantiator {
            model: timeMenu.options
            delegate: PlasmaComponents.MenuItem {
                required property int modelData
                text: modelData >= 0 ? Logic.clockText(modelData) : Logic.t(popup.lang, "no_time")
                checkable: true
                checked: popup.target.minutes === modelData
                onTriggered: popup.target.setMinutes(modelData)
            }
            onObjectAdded: (index, object) => timeMenu.insertItem(index, object)
            onObjectRemoved: (index, object) => timeMenu.removeItem(object)
        }

        PlasmaComponents.MenuSeparator {}

        PlasmaComponents.MenuItem {
            text: Logic.t(popup.lang, "other_time") + "…"
            onTriggered: {
                popup.typingTime = true
                customTime.text = popup.target.minutes >= 0 ? Logic.clockText(popup.target.minutes) : ""
                customTime.forceActiveFocus()
            }
        }
    }

    PlasmaComponents.Menu {
        id: reminderMenu
        objectName: "reminderMenu"

        property var options: []
        onAboutToShow: options = Logic.reminderOptions(popup.target.minutes >= 0)

        Instantiator {
            model: reminderMenu.options
            delegate: PlasmaComponents.MenuItem {
                required property string modelData
                text: Logic.reminderLabel(modelData, popup.lang)
                checkable: true
                checked: popup.target.reminder === modelData
                onTriggered: popup.target.reminder = modelData
            }
            onObjectAdded: (index, object) => reminderMenu.insertItem(index, object)
            onObjectRemoved: (index, object) => reminderMenu.removeItem(object)
        }
    }

    // 'Čas ....... 14:00 ›'
    component OptionRow: Item {
        id: option

        property string iconName
        property string label
        property string value

        signal clicked()

        // A fixed width: long values elide instead of widening the window
        implicitWidth: Kirigami.Units.gridUnit * 10
        implicitHeight: Kirigami.Units.gridUnit * 2
        opacity: enabled ? 1 : 0.5

        HoverHandler {
            id: optionHover
            cursorShape: Qt.PointingHandCursor
        }

        TapHandler {
            onTapped: option.clicked()
        }

        Rectangle {
            anchors.fill: parent
            radius: Kirigami.Units.smallSpacing
            color: Look.fade(Kirigami.Theme.textColor, optionHover.hovered && option.enabled ? 0.07 : 0)
        }

        RowLayout {
            anchors.fill: parent
            anchors.leftMargin: Kirigami.Units.smallSpacing
            anchors.rightMargin: Kirigami.Units.smallSpacing
            spacing: Kirigami.Units.smallSpacing * 2

            Kirigami.Icon {
                Layout.preferredWidth: Kirigami.Units.iconSizes.small
                Layout.preferredHeight: Kirigami.Units.iconSizes.small
                source: option.iconName
            }

            PlasmaComponents.Label {
                text: option.label
                elide: Text.ElideRight
                Layout.fillWidth: true
                Layout.minimumWidth: implicitWidth
            }

            PlasmaComponents.Label {
                text: option.value
                elide: Text.ElideRight
                horizontalAlignment: Text.AlignRight
                Layout.fillWidth: true
                opacity: 0.7
            }

            PlasmaComponents.Label {
                text: "›"
                opacity: 0.5
            }
        }
    }
}
