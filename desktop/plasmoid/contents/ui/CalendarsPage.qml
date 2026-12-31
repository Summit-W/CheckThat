import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look
import "../code/rows.js" as Rows

// The background calendars, in place of the lists: their state, a switch to show each, their
// order (drag the handle, or Up and Down on it) and a form to add or edit one. They are kept on
// the server, so nothing here works without a connection.
FocusScope {
    id: page
    objectName: "calendarsPage"

    property var store
    property string lang: "cs"
    property bool shown: false
    property string problem: ""
    readonly property alias editing: form.shown
    readonly property alias picking: form.picking
    readonly property string content: visible ? JSON.stringify(Logic.calendarRows(store.cache.calendars, new Date(), lang, store.revision)) : "[]"

    signal closed()

    onShownChanged: {
        problem = ""
        if (shown)
            Qt.callLater(focusFirst)
    }
    onContentChanged: fill()
    Keys.onEscapePressed: closed()

    function focusFirst() {
        addButton.forceActiveFocus()
    }

    // Row by row, so a row being dragged and the keyboard stay where they are
    function fill() {
        if (list.dragged !== "")
            return
        var before = []
        for (var i = 0; i < rowModel.count; i++)
            before.push({ calendarId: rowModel.get(i).calendarId })  // (dragging moves them too)
        Rows.fill(rowModel, before, JSON.parse(content), "calendarId")
    }

    function moveTo(id, to) {
        var ids = Logic.movedCalendar(store.cache.calendars, id, to)
        if (ids)
            store.orderCalendars(ids, failed)
    }

    function failed(refused) {
        problem = refused ? Logic.calendarProblem(refused, lang).text : ""
    }

    ListModel {
        id: rowModel
    }

    Slide {
        anchors.fill: parent
        covered: form.shown

        ColumnLayout {
            anchors.fill: parent
            spacing: Kirigami.Units.smallSpacing * 1.5

            PageHeader {
                lang: page.lang
                title: Logic.t(page.lang, "background")
                sub: page.shown ? Logic.calendarsShown(page.store.cache.calendars, page.lang, page.store.revision) : ""
                onBack: page.closed()
            }

            PlasmaComponents.Label {
                objectName: "calendarsProblem"
                Layout.fillWidth: true
                visible: page.problem !== ""
                text: page.problem
                textFormat: Text.PlainText
                wrapMode: Text.Wrap
                font: Kirigami.Theme.smallFont
                color: Kirigami.Theme.negativeTextColor
            }

            PlasmaComponents.ScrollView {
                id: scroll
                Layout.fillWidth: true
                Layout.fillHeight: true
                QQC2.ScrollBar.horizontal.policy: QQC2.ScrollBar.AlwaysOff

                ListView {
                    id: list
                    objectName: "calendarList"
                    clip: true
                    reuseItems: false
                    boundsBehavior: Flickable.StopAtBounds
                    model: rowModel

                    property string dragged: ""

                    moveDisplaced: Transition {
                        NumberAnimation {
                            property: "y"
                            duration: Look.change(Kirigami.Units)
                        }
                    }

                    delegate: Pressable {
                        id: row

                        required property int index
                        required property string calendarId
                        required property string name
                        required property string color
                        required property string state
                        required property bool failed
                        required property bool shown

                        width: list.width
                        implicitHeight: Math.max(Kirigami.Units.gridUnit * 2.4, rowTexts.implicitHeight + Kirigami.Units.smallSpacing * 3)
                        objectName: "calendarRow"
                        shade: 0.05
                        Accessible.name: name + ", " + state
                        onClicked: form.show(calendarId)
                        onActiveFocusChanged: {
                            if (activeFocus)
                                list.positionViewAtIndex(index, ListView.Contain)
                        }

                        RowLayout {
                            anchors.fill: parent
                            anchors.leftMargin: Kirigami.Units.smallSpacing
                            anchors.rightMargin: Kirigami.Units.smallSpacing
                            spacing: Kirigami.Units.smallSpacing * 2

                            // Drag it, or Up and Down while the keyboard is on it
                            IconPressable {
                                id: handle
                                objectName: "calendarHandle"
                                implicitWidth: Kirigami.Units.gridUnit * 1.2
                                icon: Qt.resolvedUrl("../icons/checkthat-drag.svg")
                                name: row.name + ": " + Logic.t(page.lang, "move_up") + " (↑), " + Logic.t(page.lang, "move_down") + " (↓)"
                                Keys.onUpPressed: page.moveTo(row.calendarId, row.index - 1)
                                Keys.onDownPressed: page.moveTo(row.calendarId, row.index + 1)

                                DragHandler {
                                    id: drag
                                    target: null
                                    xAxis.enabled: false
                                    cursorShape: Qt.ClosedHandCursor
                                    onActiveChanged: {
                                        if (active) {
                                            list.dragged = row.calendarId
                                            return
                                        }
                                        list.dragged = ""
                                        page.moveTo(row.calendarId, row.index)
                                        page.fill()
                                    }
                                    onCentroidChanged: {
                                        if (!active)
                                            return
                                        var y = handle.mapToItem(list.contentItem, 0, centroid.position.y).y
                                        var to = Math.max(0, Math.min(list.count - 1, Math.floor(y / row.height)))
                                        if (to !== row.index)
                                            rowModel.move(row.index, to, 1)
                                    }
                                }
                            }

                            Rectangle {
                                implicitWidth: 12
                                implicitHeight: 12
                                radius: 6
                                color: row.color
                                opacity: row.shown ? 1 : 0.45
                            }

                            ColumnLayout {
                                id: rowTexts
                                Layout.fillWidth: true
                                spacing: 0

                                PlasmaComponents.Label {
                                    Layout.fillWidth: true
                                    text: row.name
                                    textFormat: Text.PlainText
                                    elide: Text.ElideRight
                                    opacity: row.shown ? 1 : 0.6
                                }

                                PlasmaComponents.Label {
                                    Layout.fillWidth: true
                                    visible: text !== ""
                                    text: row.state
                                    textFormat: Text.PlainText
                                    wrapMode: Text.Wrap
                                    font: Kirigami.Theme.smallFont
                                    color: row.failed ? Kirigami.Theme.negativeTextColor : Look.fade(Kirigami.Theme.textColor, 0.65)
                                }
                            }

                            PlasmaComponents.Switch {
                                objectName: "calendarSwitch"
                                checked: row.shown
                                Accessible.name: Logic.t(page.lang, "show_calendar", { name: row.name })
                                onToggled: {
                                    page.store.setCalendarShown(row.calendarId, checked, page.failed)
                                    checked = Qt.binding(() => row.shown)
                                }
                            }
                        }

                        Kirigami.Separator {
                            anchors.left: parent.left
                            anchors.right: parent.right
                            anchors.bottom: parent.bottom
                            opacity: 0.5
                        }
                    }

                    // Without any calendar: what they are
                    ColumnLayout {
                        visible: rowModel.count === 0
                        width: list.width
                        spacing: Kirigami.Units.smallSpacing * 2

                        PlasmaComponents.Label {
                            Layout.fillWidth: true
                            text: Logic.t(page.lang, "connect_calendar")
                            wrapMode: Text.Wrap
                            font.bold: true
                        }

                        PlasmaComponents.Label {
                            Layout.fillWidth: true
                            text: Logic.t(page.lang, "background_intro")
                            wrapMode: Text.Wrap
                            opacity: 0.75
                        }
                    }
                }
            }

            PlasmaComponents.Label {
                Layout.fillWidth: true
                visible: rowModel.count > 0 && page.height > Kirigami.Units.gridUnit * 18
                text: Logic.t(page.lang, "calendars_hint")
                wrapMode: Text.Wrap
                font: Kirigami.Theme.smallFont
                opacity: 0.65
            }

            PlasmaComponents.Button {
                id: addButton
                objectName: "addCalendar"
                Layout.fillWidth: true
                icon.name: "list-add"
                text: Logic.t(page.lang, "add_calendar")
                onClicked: form.show("")
            }
        }
    }

    Slide {
        anchors.fill: parent
        shown: form.shown

        CalendarForm {
            id: form
            anchors.fill: parent
            store: page.store
            lang: page.lang
            onClosed: Qt.callLater(page.focusFirst)
        }
    }
}
