import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// A background event, read-only (docs/design/desktop/widgety.html): the title,
// '<calendar> · pouze pro čtení', when, where, how it repeats, its description; below, hiding
// the whole calendar on every device and a new task with the event's title and time.
FittingPopup {
    id: dialog

    property string lang: "cs"
    property string key: ""
    property var detail: null       // from Logic.eventDetail
    readonly property bool ready: detail !== null

    signal hideRequested(string calendarId)
    signal taskRequested(string key)

    function show(shownKey, value) {
        key = shownKey
        detail = value
        open()
    }

    width: Kirigami.Units.gridUnit * 18
    padding: Kirigami.Units.largeSpacing
    modal: false
    focus: true
    closePolicy: QQC2.Popup.CloseOnEscape | QQC2.Popup.CloseOnPressOutside

    contentItem: ColumnLayout {
        spacing: Kirigami.Units.largeSpacing

        ColumnLayout {
            Layout.fillWidth: true
            spacing: Kirigami.Units.smallSpacing

            PlasmaComponents.Label {
                objectName: "eventTitle"
                Layout.fillWidth: true
                text: dialog.ready ? dialog.detail.title : ""
                textFormat: Text.PlainText
                wrapMode: Text.Wrap
                font.bold: true
                font.pointSize: Kirigami.Theme.defaultFont.pointSize * 1.25
            }

            // '<calendar> · pouze pro čtení' with a dot in the calendar's colour
            RowLayout {
                Layout.fillWidth: true
                spacing: Kirigami.Units.smallSpacing * 1.5

                Rectangle {
                    implicitWidth: 10
                    implicitHeight: 10
                    radius: 5
                    color: dialog.ready ? dialog.detail.color : "transparent"
                }

                PlasmaComponents.Label {
                    objectName: "eventCalendar"
                    Layout.fillWidth: true
                    text: dialog.ready ? dialog.detail.label : ""
                    textFormat: Text.PlainText
                    elide: Text.ElideRight
                    color: Look.fade(Kirigami.Theme.textColor, 0.7)
                }
            }
        }

        ColumnLayout {
            Layout.fillWidth: true
            spacing: 0

            DetailLine {
                objectName: "eventWhen"
                label: Logic.t(dialog.lang, "time")
                text: dialog.ready ? dialog.detail.when : ""
            }

            DetailLine {
                objectName: "eventLocation"
                label: Logic.t(dialog.lang, "place")
                text: dialog.ready ? dialog.detail.location : ""
            }

            DetailLine {
                objectName: "eventRepeat"
                label: Logic.t(dialog.lang, "repeat")
                text: dialog.ready ? dialog.detail.repeat : ""
            }

            DetailLine {
                objectName: "eventNotes"
                label: Logic.t(dialog.lang, "note")
                text: dialog.ready ? dialog.detail.notes : ""
            }
        }

        // (under each other where a language's texts don't fit side by side)
        GridLayout {
            Layout.fillWidth: true
            columns: hideButton.implicitWidth + taskButton.implicitWidth + columnSpacing <= width ? 2 : 1

            PlasmaComponents.Button {
                id: hideButton
                objectName: "hideCalendar"
                Layout.fillWidth: true
                text: Logic.t(dialog.lang, "hide_calendar")
                onClicked: {
                    dialog.hideRequested(dialog.detail.calendarId)
                    dialog.close()
                }
            }

            PlasmaComponents.Button {
                id: taskButton
                objectName: "createTask"
                Layout.fillWidth: true
                text: Logic.t(dialog.lang, "create_task")
                onClicked: {
                    dialog.close()
                    dialog.taskRequested(dialog.key)
                }
            }
        }
    }

    // One line of the detail: what it is, and the value; hidden when empty
    component DetailLine: ColumnLayout {
        id: line

        property string label
        property string text

        Layout.fillWidth: true
        visible: text !== ""
        spacing: Kirigami.Units.smallSpacing * 1.5

        RowLayout {
            Layout.fillWidth: true
            Layout.topMargin: line.spacing
            spacing: Kirigami.Units.largeSpacing

            PlasmaComponents.Label {
                Layout.alignment: Qt.AlignTop
                Layout.preferredWidth: Kirigami.Units.gridUnit * 5
                text: line.label
                wrapMode: Text.Wrap
                color: Look.fade(Kirigami.Theme.textColor, 0.65)
            }

            PlasmaComponents.Label {
                Layout.fillWidth: true
                text: line.text
                textFormat: Text.PlainText
                wrapMode: Text.Wrap
            }
        }

        Kirigami.Separator {
            Layout.fillWidth: true
            opacity: 0.5
        }
    }
}
