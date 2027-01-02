import QtQuick
import QtQuick.Layouts
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look
import "../code/rows.js" as Rows

// An open day, from below over the month: its name, the field that adds to it, and what is on it
// (the ticked-off ones last). Esc, the cross or a click above it close it.
FocusScope {
    id: panel
    objectName: "dayPanel"

    property var store
    property string lang: "cs"
    property string day: ""              // "" while closed
    property string shownDay: ""         // (stays while the panel slides away)
    property real radius: 0
    readonly property bool shown: day !== ""
    readonly property string content: shownDay === "" ? "[]" : JSON.stringify(store.dayRows(shownDay, store.revision))
    property alias addField: add

    signal closed()
    signal openRequested(string taskId)
    signal eventRequested(string key)

    visible: sheet.y < height
    onDayChanged: {
        if (day === "" || day === shownDay)
            return
        shownDay = day
        add.reset()  // (what was typed belonged to the other day)
    }
    onVisibleChanged: {
        if (!visible)
            shownDay = ""
    }
    onContentChanged: fill()

    // Row by row, so the list keeps its place and the keyboard its row
    property var filled: []
    function fill() {
        filled = Rows.fill(dayModel, filled, JSON.parse(content), "key")
    }

    function takeFocus() {
        add.textField.forceActiveFocus()
    }

    Keys.onEscapePressed: panel.closed()

    ListModel {
        id: dayModel
    }

    // The month behind it, darker; a click there closes the day
    Rectangle {
        anchors.fill: parent
        radius: panel.radius
        color: Qt.rgba(0, 0, 0, 0.35)
        opacity: panel.shown ? 1 : 0

        Behavior on opacity {
            NumberAnimation {
                duration: panel.shown ? Look.appear(Kirigami.Units) : Look.vanish(Kirigami.Units)
            }
        }

        TapHandler {
            gesturePolicy: TapHandler.WithinBounds
            onTapped: panel.closed()
        }

        // (the month under it stays where it is)
        WheelHandler {
            onWheel: event => event.accepted = true
        }
    }

    Rectangle {
        id: sheet
        objectName: "daySheet"
        width: parent.width
        height: Math.round(Math.max(parent.height * 0.56, Math.min(parent.height * 0.94, Kirigami.Units.gridUnit * 17)))
        y: panel.shown ? panel.height - height : panel.height
        radius: Math.max(panel.radius, Kirigami.Units.smallSpacing * 2)
        color: Kirigami.Theme.backgroundColor

        Behavior on y {
            enabled: panel.shownDay !== ""
            NumberAnimation {
                duration: panel.shown ? Look.appear(Kirigami.Units) : Look.vanish(Kirigami.Units)
                easing.type: Easing.OutCubic
            }
        }

        // Lighter (or darker) than the card
        Rectangle {
            anchors.fill: parent
            radius: parent.radius
            bottomLeftRadius: panel.radius
            bottomRightRadius: panel.radius
            color: Look.fade(Kirigami.Theme.textColor, 0.08)
            border.width: 1
            border.color: Look.fade(Kirigami.Theme.textColor, 0.12)
        }

        TapHandler {
            gesturePolicy: TapHandler.WithinBounds   // (not through to the month)
        }

        ColumnLayout {
            anchors.fill: parent
            anchors.margins: Kirigami.Units.gridUnit * 0.8
            spacing: Kirigami.Units.smallSpacing * 1.5

            RowLayout {
                Layout.fillWidth: true

                PlasmaComponents.Label {
                    objectName: "dayTitle"
                    Layout.fillWidth: true
                    font.pointSize: Kirigami.Theme.defaultFont.pointSize * 1.15
                    font.weight: Font.Bold
                    textFormat: Text.PlainText
                    elide: Text.ElideRight
                    text: panel.shownDay !== "" ? Logic.dayTitle(panel.shownDay, new Date(), panel.lang) : ""
                }

                IconPressable {
                    objectName: "closeDay"
                    icon: "window-close"
                    name: Logic.t(panel.lang, "close")
                    onClicked: panel.closed()
                }
            }

            QuickAdd {
                id: add
                objectName: "dayAdd"
                Layout.fillWidth: true
                lang: panel.lang
                day: panel.shownDay
                enabled: panel.store.configured
                onSubmitted: fields => panel.store.add(fields)
                onEscaped: panel.closed()
            }

            Item {
                Layout.fillWidth: true
                Layout.fillHeight: true

                MovingList {
                    id: list
                    objectName: "dayList"
                    anchors.fill: parent
                    model: dayModel

                    delegate: TaskRow {
                        required property int index
                        required dim
                        required canTick
                        width: list.width
                        lang: panel.lang
                        onActiveFocusChanged: {
                            if (activeFocus)
                                list.positionViewAtIndex(index, ListView.Contain)
                        }
                        onTicked: {
                            if (!panel.store.complete(taskId, true))
                                follow()
                        }
                        onUnticked: panel.store.untick(key, taskId)
                        onOpenRequested: id => panel.openRequested(id)
                        onEventRequested: key => panel.eventRequested(key)
                    }
                }

                Text {
                    objectName: "nothingPlanned"
                    anchors.centerIn: parent
                    width: parent.width
                    horizontalAlignment: Text.AlignHCenter
                    wrapMode: Text.Wrap
                    visible: dayModel.count === 0
                    text: Logic.t(panel.lang, "nothing_planned")
                    color: Look.fade(Kirigami.Theme.textColor, 0.6)
                    font: Kirigami.Theme.defaultFont
                }

                UndoBar {
                    objectName: "dayUndoBar"
                    anchors.left: parent.left
                    anchors.right: parent.right
                    anchors.bottom: parent.bottom
                    lang: panel.lang
                    undo: panel.store.undo
                    onClicked: panel.store.takeBack()
                }
            }
        }
    }
}
