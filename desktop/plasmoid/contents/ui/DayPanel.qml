import QtQuick
import QtQuick.Layouts
import org.kde.plasma.components as PlasmaComponents
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look
import "../code/rows.js" as Rows

// An open day, from below: its name, the field that adds to it, and what is on it. The calendar above stays in reach:
// another day only changes what is in here. Esc, the cross, the same day again or a pull down close it.
Sheet {
    id: panel
    objectName: "dayPanel"

    property var store
    property string day: ""              // "" while closed
    property string shownDay: ""         // (stays while the panel slides away)
    readonly property string content: shownDay === "" ? "[]" : JSON.stringify(store.dayRows(shownDay, store.revision))
    property alias addField: add

    signal openRequested(string taskId)
    signal eventRequested(string key)
    signal formRequested(var form)

    shown: day !== ""
    aside: true
    fixedHeight: Logic.dayHeight(height, Kirigami.Units.gridUnit)
    title: shownDay !== "" ? Logic.dayTitle(shownDay, new Date(), lang) : ""
    fillingHeight: add.implicitHeight + Kirigami.Units.smallSpacing * 1.5
                   + Math.max(list.contentHeight, Kirigami.Units.gridUnit * 5)
    onDayChanged: {
        if (day === "" || day === shownDay)
            return
        // (what is typed stays and goes to the other day)
        var other = shownDay !== ""
        list.quietly(() => shownDay = day)
        if (other)
            changing.restart()
    }
    onGone: {
        shownDay = ""
        add.reset()
    }

    NumberAnimation {
        id: changing
        target: dayRows
        property: "opacity"
        from: 0
        to: 1
        duration: Look.change(Kirigami.Units)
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

    ListModel {
        id: dayModel
    }

    filling: ColumnLayout {
        anchors.fill: parent
        spacing: Kirigami.Units.smallSpacing * 1.5

        QuickAdd {
            id: add
            objectName: "dayAdd"
            Layout.fillWidth: true
            lang: panel.lang
            day: panel.shownDay
            enabled: panel.store.configured
            onSubmitted: fields => panel.store.add(fields)
            onFormRequested: form => panel.formRequested(form)
            onEscaped: panel.closeRequested()
        }

        Item {
            id: dayRows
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
