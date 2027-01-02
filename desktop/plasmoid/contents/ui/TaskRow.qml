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
    // Ticked off; in the calendar's day also over, and whether this occurrence of a repeating item can
    // be ticked (only the next one)
    required property bool done
    required property string key
    property bool dim: false
    property bool canTick: true
    property Waiting waits: null          // of a list its ticked rows leave after a while
    readonly property bool waiting: waits !== null && waits.has(key)

    signal ticked()
    signal unticked()
    signal openRequested(string taskId)
    signal eventRequested(string key)

    // The box goes with the tap, what the data say follows
    property var mark: Logic.boxAt(false)
    property real clock: 0
    property bool ready: false
    readonly property var frame: Logic.boxFrame(mark, clock)
    readonly property bool still: Kirigami.Units.longDuration <= 1

    function tick() {
        if (event || !canTick || waits !== null && waits.goes(key))
            return
        clock = Date.now()
        mark = Logic.boxTap(mark, clock, still)
        if (mark.done)
            ticked()
        else
            unticked()
    }

    onDoneChanged: {
        if (ready)
            follow()
    }
    function follow() {
        clock = Date.now()
        mark = Logic.boxFollow(mark, done, clock, still)
    }
    Component.onCompleted: {
        mark = Logic.boxAt(done)
        ready = true
    }

    FrameAnimation {
        running: Logic.boxMoves(row.mark, row.clock)
        onTriggered: row.clock = Date.now()
    }

    // It doesn't leave from under the mouse or the keyboard
    readonly property bool holding: waiting && (hovered || activeFocus)
    onHoldingChanged: waits.hold(key, holding)
    Component.onDestruction: {
        if (holding)
            waits.hold(key, false)
    }

    // Going away: to the side, and the gap closes after it
    readonly property real away: waits !== null ? waits.away(key) : 0
    readonly property real shut: waits !== null ? waits.shut(key) : 0
    height: implicitHeight * (1 - shut)
    clip: shut > 0
    opacity: 1 - away
    transform: Translate {
        x: Logic.ROW_WAY * row.away
    }

    implicitHeight: Math.max(Kirigami.Units.gridUnit * 2.2, texts.implicitHeight + Kirigami.Units.smallSpacing * 3)

    shade: 0.05
    Accessible.role: Accessible.ListItem
    Accessible.name: [title, note, date, done ? Logic.t(lang, "completed") : ""].filter(text => text !== "").join(", ")

    onClicked: {
        if (row.event)
            eventRequested(taskId)
        else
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
        Accessible.name: row.event ? "" : Logic.t(row.lang, row.mark.done ? "undo" : "mark_done") + ": " + row.title
        Accessible.checked: row.mark.done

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
            color: "transparent"
            border.width: picture.active ? 0 : 1.5
            border.color: checkHover.hovered ? Kirigami.Theme.highlightColor : Look.fade(Kirigami.Theme.textColor, 0.45)

            // (only for a ticked one, so the others cost nothing)
            Loader {
                id: picture
                anchors.centerIn: parent
                active: !row.event && (row.mark.done || Logic.boxMoves(row.mark, row.clock))
                sourceComponent: TickPicture {
                    frame: row.frame
                    side: box.width
                    corner: box.radius
                    edge: box.border.color
                    rest: row.waits === null ? -1 : row.waiting ? row.waits.rest(row.key) : 0
                    beat: row.waiting ? row.waits.beat() : 0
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
            id: title
            width: parent.width
            text: row.title
            textFormat: Text.PlainText
            elide: Text.ElideRight
            color: Look.fade(Kirigami.Theme.textColor, row.dim && !row.done ? 0.45 : row.event ? 0.8 : 1 - 0.55 * row.frame.grey)
            font.family: Kirigami.Theme.defaultFont.family
            font.pointSize: Kirigami.Theme.defaultFont.pointSize * 1.08

            // Struck through from the left
            Rectangle {
                objectName: "strike"
                visible: width > 0
                y: Math.round(title.baselineOffset * 0.71)
                width: Math.min(title.contentWidth, title.width) * row.frame.strike
                height: 1
                color: title.color
            }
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
        // (the next date of a ticked repeating item is long)
        width: Math.min(implicitWidth, Math.round(row.width * 0.5))
        elide: Text.ElideRight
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
