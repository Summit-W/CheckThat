import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// A background event, read-only (docs/podklady-design/detail-udalosti.html, on the
// desktop without the button for a new task): the stripe, the title, '<calendar> ·
// jen pro čtení', when, where, how it repeats, its description, and a link that
// hides the whole calendar on every device.
PlasmaComponents.Popup {
    id: dialog

    property string lang: "cs"
    property var detail: null       // from Logic.eventDetail
    readonly property bool ready: detail !== null

    signal hideRequested(string calendarId)

    function show(value) {
        detail = value
        if (value)
            open()
    }

    width: Kirigami.Units.gridUnit * 18
    padding: Kirigami.Units.largeSpacing
    modal: false
    focus: true
    closePolicy: QQC2.Popup.CloseOnEscape | QQC2.Popup.CloseOnPressOutside

    contentItem: ColumnLayout {
        spacing: Kirigami.Units.largeSpacing

        RowLayout {
            Layout.fillWidth: true
            spacing: Kirigami.Units.largeSpacing

            Rectangle {
                objectName: "eventStripe"
                Layout.fillHeight: true
                Layout.preferredWidth: 5
                radius: 2.5
                color: dialog.ready ? dialog.detail.color : "transparent"
            }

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

                // '<calendar> · jen pro čtení' on a tint of the calendar's colour
                Rectangle {
                    Layout.maximumWidth: parent.width
                    implicitWidth: chipRow.implicitWidth + Kirigami.Units.largeSpacing * 1.5
                    implicitHeight: chipRow.implicitHeight + Kirigami.Units.smallSpacing * 1.5
                    radius: height / 2
                    // (#AARRGGBB: the colour at about a fifth)
                    color: dialog.ready ? "#38" + String(dialog.detail.color).replace("#", "") : "transparent"

                    Row {
                        id: chipRow
                        anchors.centerIn: parent
                        width: Math.min(implicitWidth, parent.width - Kirigami.Units.largeSpacing * 1.5)
                        spacing: Kirigami.Units.smallSpacing

                        Rectangle {
                            anchors.verticalCenter: parent.verticalCenter
                            width: 8
                            height: 8
                            radius: 4
                            color: dialog.ready ? dialog.detail.color : "transparent"
                        }

                        PlasmaComponents.Label {
                            objectName: "eventCalendar"
                            width: Math.min(implicitWidth, chipRow.parent.width - Kirigami.Units.largeSpacing * 1.5 - 8 - chipRow.spacing)
                            text: dialog.ready ? dialog.detail.label : ""
                            textFormat: Text.PlainText
                            elide: Text.ElideRight
                            font: Kirigami.Theme.smallFont
                        }
                    }
                }
            }
        }

        ColumnLayout {
            Layout.fillWidth: true
            spacing: Kirigami.Units.smallSpacing * 1.5

            DetailLine {
                objectName: "eventWhen"
                icon: "view-calendar-time-spent"
                text: dialog.ready ? dialog.detail.when : ""
            }

            DetailLine {
                objectName: "eventLocation"
                icon: "mark-location"
                text: dialog.ready ? dialog.detail.location : ""
            }

            DetailLine {
                objectName: "eventRepeat"
                icon: "media-playlist-repeat"
                text: dialog.ready ? dialog.detail.repeat : ""
            }

            DetailLine {
                objectName: "eventNotes"
                icon: "view-list-text"
                text: dialog.ready ? dialog.detail.notes : ""
                dim: true
            }
        }

        Kirigami.Separator {
            Layout.fillWidth: true
        }

        RowLayout {
            Layout.fillWidth: true

            PlasmaComponents.Button {
                objectName: "hideCalendar"
                flat: true
                text: dialog.ready ? Logic.t(dialog.lang, "hide_calendar", { name: dialog.detail.calendarName }) : ""
                Layout.maximumWidth: parent.width * 0.7
                onClicked: {
                    dialog.hideRequested(dialog.detail.calendarId)
                    dialog.close()
                }
            }

            Item {
                Layout.fillWidth: true
            }

            PlasmaComponents.Button {
                text: Logic.t(dialog.lang, "close")
                onClicked: dialog.close()
            }
        }
    }

    // One line of the detail with its icon; hidden when empty
    component DetailLine: RowLayout {
        property string icon
        property string text
        property bool dim: false

        Layout.fillWidth: true
        visible: text !== ""
        spacing: Kirigami.Units.largeSpacing

        Kirigami.Icon {
            Layout.alignment: Qt.AlignTop
            implicitWidth: Kirigami.Units.iconSizes.small
            implicitHeight: Kirigami.Units.iconSizes.small
            source: parent.icon
            opacity: 0.7
        }

        PlasmaComponents.Label {
            Layout.fillWidth: true
            text: parent.text
            textFormat: Text.PlainText
            wrapMode: Text.Wrap
            color: parent.dim ? Look.fade(Kirigami.Theme.textColor, 0.65) : Kirigami.Theme.textColor
        }
    }
}
