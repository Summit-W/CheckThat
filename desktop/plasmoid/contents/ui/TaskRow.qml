import QtQuick
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// One item, as in TickTick: a square checkbox, the title (and a short note),
// the date on the right, a hairline under it. Plain Text items keep it light.
// A background event (stripe set) has a stripe in its calendar's colour instead of
// the checkbox and a slightly dimmer title; a click opens its read-only detail.
Item {
    id: row
    objectName: "taskRow-" + taskId

    required property string taskId
    required property string title
    required property string date
    required property string tone
    required property string note
    required property bool placeholder   // the stand-in row of a folded group
    required property string stripe      // a background event's colour, "" for an item
    readonly property bool event: stripe !== ""
    property string lang: "cs"
    property bool ticked: false

    signal completeRequested(string taskId)
    signal openRequested(string taskId)
    signal eventRequested(string key)

    function tick() {
        if (ticked || event)
            return
        ticked = true
        completeRequested(taskId)
    }

    visible: !placeholder
    implicitHeight: placeholder ? 0 : Math.max(Kirigami.Units.gridUnit * 2.2,
                                              texts.implicitHeight + Kirigami.Units.smallSpacing * 3)

    HoverHandler {
        id: hover
        cursorShape: Qt.PointingHandCursor
    }

    // The checkbox ticks, the rest of the row opens the edit window
    TapHandler {
        onTapped: (point) => {
            var inBox = checkArea.mapFromItem(row, point.position)
            if (row.event)
                row.eventRequested(row.taskId)
            else if (checkArea.contains(inBox))
                row.tick()
            else if (!row.ticked)
                row.openRequested(row.taskId)
        }
    }

    Rectangle {
        anchors.fill: parent
        anchors.bottomMargin: 1
        radius: Kirigami.Units.smallSpacing * 1.5
        color: Look.fade(Kirigami.Theme.textColor, hover.hovered ? 0.05 : 0)
    }

    // The checkbox, with a hit area larger than the box
    Item {
        id: checkArea
        objectName: "check"
        width: Kirigami.Units.gridUnit * 1.6
        height: width
        anchors.left: parent.left
        // level with the title's line (anchors can't reach into the column)
        y: texts.y + titleText.y + (titleText.height - height) / 2
        Accessible.role: row.event ? Accessible.NoRole : Accessible.CheckBox
        Accessible.name: row.event ? "" : Logic.t(row.lang, "mark_done") + ": " + row.title
        Accessible.checked: row.ticked

        HoverHandler {
            id: checkHover
            cursorShape: Qt.PointingHandCursor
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
        }

        Rectangle {
            anchors.centerIn: parent
            visible: !row.event
            width: Math.round(Kirigami.Units.gridUnit * 0.95)
            height: width
            radius: 3
            color: row.ticked ? Kirigami.Theme.highlightColor : "transparent"
            border.width: 1.5
            border.color: row.ticked || checkHover.hovered ? Kirigami.Theme.highlightColor
                                                           : Look.fade(Kirigami.Theme.textColor, 0.45)

            Text {
                anchors.centerIn: parent
                visible: row.ticked
                text: "✓"
                color: Kirigami.Theme.highlightedTextColor
                font.pixelSize: parent.height * 0.8
                font.bold: true
            }
        }
    }

    Column {
        id: texts
        anchors {
            left: checkArea.right
            leftMargin: Kirigami.Units.smallSpacing
            right: dateText.left
            rightMargin: Kirigami.Units.largeSpacing
            verticalCenter: parent.verticalCenter
        }
        spacing: 1

        Text {
            id: titleText
            width: parent.width
            text: row.title
            textFormat: Text.PlainText
            elide: Text.ElideRight
            color: row.ticked ? Look.fade(Kirigami.Theme.textColor, 0.45)
                 : row.event ? Look.fade(Kirigami.Theme.textColor, 0.8) : Kirigami.Theme.textColor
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
        anchors.right: parent.right
        anchors.rightMargin: Kirigami.Units.smallSpacing
        y: texts.y + titleText.y + (titleText.height - height) / 2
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
