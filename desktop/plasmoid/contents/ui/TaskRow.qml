import QtQuick
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// One item, as in TickTick: a square checkbox, the title (and a short note),
// the date on the right, a hairline under it. Plain Text items keep it light.
// A background event (stripe set) has a stripe in its calendar's colour instead of
// the checkbox and a slightly dimmer title; a click opens its read-only detail.
// Keyboard: Tab or the arrows walk the rows, Enter opens, Space ticks.
Pressable {
    id: row
    objectName: "taskRow-" + taskId

    required property string taskId
    required property string title
    required property string date
    required property string tone
    required property string note
    required property string stripe      // a background event's colour, "" for an item
    readonly property bool event: stripe !== ""
    property string lang: "cs"
    property bool ticking: false          // ticked just now, the item changes a moment later
    // In the calendar's day also: ticked off already (the tick can be taken off), over, and
    // whether this occurrence of a repeating item can be ticked (only the next one)
    property bool done: false
    property bool dim: false
    property bool canTick: true
    readonly property bool ticked: done || ticking

    signal completeRequested(string taskId)
    signal reopenRequested(string taskId)
    signal openRequested(string taskId)
    signal eventRequested(string key)

    function tick() {
        if (ticking || event || !canTick)
            return
        if (done) {
            reopenRequested(taskId)
            return
        }
        ticking = true
        completeRequested(taskId)
    }

    onDoneChanged: ticking = false
    onDateChanged: ticking = false       // (a repeating item moved on to its next date)

    // How much of the tick is drawn
    property real drawn: ticked ? 1 : 0
    Behavior on drawn {
        NumberAnimation {
            duration: Look.change(Kirigami.Units)
            easing.type: Easing.OutCubic
        }
    }

    // (a tick taken back before the item changed)
    Timer {
        running: row.ticking
        interval: 1000
        onTriggered: row.ticking = false
    }

    implicitHeight: Math.max(Kirigami.Units.gridUnit * 2.2, texts.implicitHeight + Kirigami.Units.smallSpacing * 3)

    shade: 0.05
    Accessible.role: Accessible.ListItem
    Accessible.name: [title, note, date].filter(text => text !== "").join(", ")

    onClicked: {
        if (row.event)
            eventRequested(taskId)
        else if (!ticking)
            openRequested(taskId)
    }

    Keys.priority: Keys.BeforeItem
    Keys.onSpacePressed: event => {
        event.accepted = !row.event
        row.tick()
    }
    Keys.onUpPressed: nextItemInFocusChain(false).forceActiveFocus()
    Keys.onDownPressed: nextItemInFocusChain(true).forceActiveFocus()

    // The checkbox, with a hit area larger than the box
    Item {
        id: checkArea
        objectName: "check"
        width: Kirigami.Units.gridUnit * 1.6
        height: width
        anchors.left: parent.left
        anchors.verticalCenter: parent.verticalCenter
        Accessible.role: row.event ? Accessible.NoRole : Accessible.CheckBox
        Accessible.name: row.event ? "" : Logic.t(row.lang, row.done ? "undo" : "mark_done") + ": " + row.title
        Accessible.checked: row.ticked

        HoverHandler {
            id: checkHover
            enabled: row.canTick
            cursorShape: Qt.PointingHandCursor
        }

        // The box ticks, the rest of the row opens the window
        TapHandler {
            enabled: !row.event && row.canTick
            gesturePolicy: TapHandler.WithinBounds
            onTapped: row.tick()
        }

        // A background event: the stripe in its calendar's colour
        Rectangle {
            objectName: "stripe"
            anchors.centerIn: parent
            visible: row.event
            width: 4
            height: Math.round(Kirigami.Units.gridUnit * 0.95)
            radius: 2
            color: row.event ? row.stripe : "transparent"
            opacity: row.dim ? 0.4 : 1
        }

        Rectangle {
            id: box
            anchors.centerIn: parent
            visible: !row.event
            opacity: row.canTick ? 1 : 0.4
            width: Math.round(Kirigami.Units.gridUnit * 0.95)
            height: width
            radius: 3
            color: Look.fade(Kirigami.Theme.highlightColor, row.drawn)
            border.width: 1.5
            border.color: row.ticked || checkHover.hovered ? Kirigami.Theme.highlightColor
                                                           : Look.fade(Kirigami.Theme.textColor, 0.45)

            // The tick, drawn from the left
            Loader {
                active: row.drawn > 0
                anchors.fill: parent
                sourceComponent: Item {
                    Item {
                        width: parent.width * row.drawn
                        height: parent.height
                        clip: row.drawn < 1

                        Text {
                            x: Math.round((box.width - width) / 2)
                            anchors.verticalCenter: parent.verticalCenter
                            text: "✓"
                            color: Kirigami.Theme.highlightedTextColor
                            font.pixelSize: box.height * 0.8
                            font.bold: true
                        }
                    }
                }
            }
        }
    }

    Column {
        id: texts
        objectName: "texts"
        anchors {
            left: checkArea.right
            leftMargin: Kirigami.Units.smallSpacing
            right: dateText.left
            rightMargin: Kirigami.Units.largeSpacing
            verticalCenter: parent.verticalCenter
        }
        spacing: 1

        Text {
            width: parent.width
            text: row.title
            textFormat: Text.PlainText
            elide: Text.ElideRight
            color: Look.fade(Kirigami.Theme.textColor, row.dim ? 0.45 : row.event ? 0.8 : 1 - 0.55 * row.drawn)
            font.family: Kirigami.Theme.defaultFont.family
            font.pointSize: Kirigami.Theme.defaultFont.pointSize * 1.08
            font.strikeout: row.ticked
        }

        Text {
            width: parent.width
            visible: row.note !== ""
            text: row.note
            textFormat: Text.PlainText
            elide: Text.ElideRight
            color: Look.fade(Kirigami.Theme.textColor, 0.5)
            font: Kirigami.Theme.smallFont
        }
    }

    Text {
        id: dateText
        objectName: "date"
        anchors.right: parent.right
        anchors.rightMargin: Kirigami.Units.smallSpacing
        anchors.verticalCenter: parent.verticalCenter
        text: row.date
        color: row.tone === "overdue" ? Kirigami.Theme.negativeTextColor
             : row.tone === "today" ? Kirigami.Theme.highlightColor
             : Look.fade(Kirigami.Theme.textColor, 0.5)
        font.family: Kirigami.Theme.defaultFont.family
        font.pointSize: Kirigami.Theme.defaultFont.pointSize * 0.92
    }

    // Hairline from the title to the right edge
    Rectangle {
        anchors {
            left: texts.left
            right: parent.right
            bottom: parent.bottom
        }
        height: 1
        color: Look.fade(Kirigami.Theme.textColor, 0.07)
    }
}
