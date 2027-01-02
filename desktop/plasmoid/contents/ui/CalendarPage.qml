import QtQuick
import QtQuick.Layouts
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// The calendar: one band of weeks that scrolls up and down and stops at the start of a week, as in the app. The days
// have the titles of what is on them, longer items as bars across days; where titles don't fit, up to three dots under
// the number. The rules are weekBars, fitWeek and weeksIn in logic.js. A notch of the wheel is a week, a touchpad and a
// finger move it as they go; the arrows and Page Up / Page Down go to another month, the arrow keys walk the days and
// Enter opens one.
ColumnLayout {
    id: page
    objectName: "calendarPage"

    property var store
    property string lang: "cs"
    property string openDay: ""                // the day open in the panel below
    property real coveredWhenOpen: 0           // how much of the weeks that panel hides
    readonly property string today: store.today
    property string cursor: today              // the day the keyboard is on

    // How much fits decides between titles and dots, not a size chosen beforehand
    readonly property real chip: Math.ceil(chipMetrics.height)
    readonly property real chipGap: 2
    readonly property real circle: Math.round(Kirigami.Units.gridUnit * 1.35)
    readonly property real label: Math.ceil(labelMetrics.height * 0.9)
    readonly property real chipsTop: 2 * label + circle + 4
    readonly property var fits: Logic.weeksIn(grid.width, grid.height, chipsTop, chip + chipGap, Kirigami.Units.gridUnit * 2.33, Kirigami.Units.gridUnit * 2.2)
    readonly property bool titles: fits.titles
    readonly property real weekHeight: grid.height / fits.weeks

    // Where it is, in weeks of the band (Logic.weekAt, counted from the day in `band`)
    property string band: ""
    property real at: Logic.WEEKS_AROUND
    property int goal: Logic.WEEKS_AROUND      // the week it stops at
    property real speed: 0                     // weeks per second
    readonly property int topWeek: Math.max(0, Math.min(2 * Logic.WEEKS_AROUND, Math.round(at)))
    // (the month of the week at the top, once more than half of it is in view)
    readonly property var monthShown: band === "" ? { year: 2000, month: 1 } : Logic.weekMonth(Logic.weekAt(band, topWeek))
    readonly property int year: monthShown.year
    readonly property int month: monthShown.month
    readonly property bool moving: motion.running || held

    signal dayRequested(string day)            // the open one again: to close it
    signal closeRequested()
    signal calendarsRequested()

    spacing: 0

    Component.onCompleted: band = today
    // Past midnight the band is counted from another week; what is in view stays
    onTodayChanged: {
        if (band === "")
            return
        var by = Logic.weekIndex(band, today) - Logic.WEEKS_AROUND
        if (cursor === band)
            cursor = today
        band = today
        at = Math.max(0, at - by)
        goal = Math.max(0, goal - by)
    }

    // ── motion ───────────────────────────────────────────────
    // One spring without a swing for everything: it goes on from the speed it has, so notches add up and a push runs out

    FrameAnimation {
        id: motion
        readonly property real pull: 16 * 200 / Math.max(1, Kirigami.Units.longDuration)
        onTriggered: {
            var dt = Math.min(0.05, frameTime)
            var away = page.at - page.goal, change = (page.speed + pull * away) * dt, left = Math.exp(-pull * dt)
            page.speed = (page.speed - pull * change) * left
            var next = page.goal + (away + change) * left
            page.at = Math.max(0, Math.min(2 * Logic.WEEKS_AROUND, next))
            if (Math.abs(page.at - page.goal) * page.weekHeight < 0.3 && Math.abs(page.speed) * page.weekHeight < 10)
                page.stop()
        }
    }

    function stop() {
        motion.stop()
        speed = 0
        at = goal
    }

    // near: from further away most of the way is skipped
    function glideTo(week, near) {
        held = false
        goal = Math.max(0, Math.min(2 * Logic.WEEKS_AROUND, week))
        if (near && Math.abs(at - goal) > near)
            at = goal + (at > goal ? near : -near)
        if (Kirigami.Units.longDuration <= 1)
            stop()
        else if (at !== goal)
            motion.start()
    }

    // Moved by a finger or a touchpad; let go, it runs out to the start of a week
    property bool held: false
    property real heldSince: 0
    function hold(to) {
        var now = Date.now(), passed = (now - heldSince) / 1000
        to = Math.max(0, Math.min(2 * Logic.WEEKS_AROUND, to))
        motion.stop()
        speed = !held || passed > 0.1 ? 0 : passed > 0 ? (speed + (to - at) / passed) / 2 : speed
        held = true
        heldSince = now
        at = to
        goal = topWeek
    }

    function wheel(angle, pixels, phase) {
        if (angle === 0 && pixels === 0) {
            if (phase === Qt.ScrollEnd)
                letGo()
        } else if (pixels === 0 && angle % 120 === 0) {
            glideTo(goal - angle / 120)
        } else {
            hold(at - (pixels !== 0 ? pixels : angle / 120 * weekHeight) / weekHeight)
            wheelRest.interval = phase === Qt.ScrollBegin || phase === Qt.ScrollUpdate ? 1500 : 120
            wheelRest.restart()
        }
    }

    function letGo() {
        if (!held)
            return
        if (Date.now() - heldSince > 100)
            speed = 0
        glideTo(Math.round(at + speed * 0.22))
    }

    // ── going somewhere ──────────────────────────────────────

    function home() {
        cursor = today
        glideTo(Logic.WEEKS_AROUND, 6)
    }

    // To the week the month before or after begins with
    function shift(months) {
        var monday = Logic.monthJump(Logic.weekAt(band, goal), months)
        var first = Logic.weekMonth(monday)
        cursor = Logic.isoDay(new Date(first.year, first.month - 1, 1))
        glideTo(Logic.weekIndex(band, monday))
    }

    // How many weeks are in view, above an open day
    function room() {
        return (grid.height - (openDay !== "" ? coveredWhenOpen : 0)) / Math.max(1, weekHeight) + 0.01
    }

    function moveCursor(days) {
        var day = Logic.isoDay(Logic.addDays(Logic.parseDay(cursor), days))
        var week = Logic.weekIndex(band, day)
        if (Logic.weekStart(day) !== Logic.weekAt(band, week))
            return    // (the band ends here)
        cursor = day
        glideTo(Logic.weekInView(goal, week, room()))
    }

    // A day under the panel: its week comes to the top
    onOpenDayChanged: {
        if (openDay === "" || band === "")
            return
        cursor = openDay
        var week = Logic.weekIndex(band, openDay)
        if (week < goal || week >= goal + Math.max(1, Math.floor(room())))
            glideTo(week)
    }

    function focusDays() {
        grid.forceActiveFocus()
    }

    // The bars of a week, worked out once until something changes
    readonly property var known: ({ of: "", bars: {} })
    function barsOf(monday, revision, what) {
        if (known.of !== revision + what) {
            known.of = revision + what
            known.bars = {}
        }
        if (known.bars[monday] === undefined)
            known.bars[monday] = JSON.stringify(store.weekBars(monday, revision))
        return known.bars[monday]
    }

    TextMetrics {
        id: chipMetrics
        font: Kirigami.Theme.smallFont
        text: "Ág"
    }

    TextMetrics {
        id: labelMetrics
        font.family: Kirigami.Theme.smallFont.family
        font.pointSize: Kirigami.Theme.smallFont.pointSize * 0.85
        text: "Ág"
    }

    RowLayout {
        Layout.fillWidth: true
        spacing: Kirigami.Units.smallSpacing

        // Back to the current month
        Pressable {
            id: monthTitle
            objectName: "monthTitle"
            Layout.fillWidth: true
            Layout.leftMargin: -Kirigami.Units.smallSpacing
            implicitHeight: Kirigami.Units.gridUnit * 1.8
            Accessible.name: now + ", " + Logic.t(page.lang, "today")
            onClicked: {
                page.closeRequested()
                page.home()
            }

            // One name goes as the other comes
            readonly property string now: Logic.monthTitle(page.year, page.month, page.lang)
            property string before: ""
            property string last: ""
            property real come: 1
            onNowChanged: {
                before = last
                last = now
                coming.restart()
            }
            NumberAnimation {
                id: coming
                target: monthTitle
                property: "come"
                from: 0
                to: 1
                duration: Look.change(Kirigami.Units)
            }

            Repeater {
                model: 2

                Text {
                    required property int index
                    objectName: index === 0 ? "monthName" : ""
                    opacity: index === 0 ? monthTitle.come : 1 - monthTitle.come
                    visible: opacity > 0
                    anchors {
                        left: parent.left
                        leftMargin: Kirigami.Units.smallSpacing
                        right: parent.right
                        verticalCenter: parent.verticalCenter
                    }
                    text: index === 0 ? monthTitle.now : monthTitle.before
                    elide: Text.ElideRight
                    color: Kirigami.Theme.textColor
                    font.family: Kirigami.Theme.defaultFont.family
                    font.pointSize: Kirigami.Theme.defaultFont.pointSize * 1.15
                    font.weight: Font.Bold
                }
            }
        }

        IconPressable {
            objectName: "monthCalendars"
            icon: Qt.resolvedUrl("../icons/checkthat-calendar-link.svg")
            iconSize: Kirigami.Units.iconSizes.smallMedium
            name: Logic.t(page.lang, "background")
            onClicked: page.calendarsRequested()
        }

        IconPressable {
            objectName: "previousMonth"
            icon: "go-previous"
            name: Logic.monthTitle(page.month === 1 ? page.year - 1 : page.year, (page.month + 10) % 12 + 1, page.lang)
            onClicked: page.shift(-1)
        }

        IconPressable {
            objectName: "nextMonth"
            icon: "go-next"
            name: Logic.monthTitle(page.month === 12 ? page.year + 1 : page.year, page.month % 12 + 1, page.lang)
            onClicked: page.shift(1)
        }
    }

    Row {
        id: weekdays
        Layout.fillWidth: true

        Repeater {
            model: Logic.t(page.lang, "weekdays")

            Text {
                required property string modelData
                width: weekdays.width / 7
                height: Math.round(implicitHeight * 1.35)
                horizontalAlignment: Text.AlignHCenter
                verticalAlignment: Text.AlignVCenter
                text: modelData
                color: Look.fade(Kirigami.Theme.textColor, 0.6)
                font: Kirigami.Theme.smallFont
            }
        }
    }

    Item {
        id: grid
        objectName: "monthGrid"
        Layout.fillWidth: true
        Layout.fillHeight: true
        clip: true

        activeFocusOnTab: true
        Accessible.role: Accessible.Table
        Accessible.name: Logic.dayTitle(page.cursor, new Date(), page.lang)
        Accessible.focusable: true
        Keys.onLeftPressed: page.moveCursor(-1)
        Keys.onRightPressed: page.moveCursor(1)
        Keys.onUpPressed: page.moveCursor(-7)
        Keys.onDownPressed: page.moveCursor(7)
        Keys.onReturnPressed: page.dayRequested(page.cursor)
        Keys.onEnterPressed: page.dayRequested(page.cursor)
        Keys.onSpacePressed: page.dayRequested(page.cursor)
        Keys.onEscapePressed: event => {
            event.accepted = page.openDay !== ""
            if (event.accepted)
                page.closeRequested()
        }
        Keys.onPressed: event => {
            if (event.key === Qt.Key_PageUp || event.key === Qt.Key_PageDown) {
                event.accepted = true
                page.shift(event.key === Qt.Key_PageUp ? -1 : 1)
            } else if (event.key === Qt.Key_Home) {
                event.accepted = true
                page.closeRequested()
                page.home()
            }
        }

        // A notch of a mouse is a week. A touchpad (and a mouse with a fine wheel) sends less than a notch at a time
        WheelHandler {
            objectName: "weeksWheel"
            acceptedDevices: PointerDevice.Mouse | PointerDevice.TouchPad
            onWheel: event => page.wheel(event.angleDelta.y, event.pixelDelta.y, event.phase)
        }

        Timer {
            id: wheelRest                // (not every touchpad says when it was let go)
            interval: 120
            onTriggered: page.letGo()
        }

        DragHandler {
            id: finger
            property real from: 0
            target: null
            xAxis.enabled: false
            acceptedDevices: PointerDevice.TouchScreen | PointerDevice.Stylus
            onActiveChanged: {
                if (active)
                    from = page.at + activeTranslation.y / page.weekHeight
                else
                    page.letGo()
            }
            onActiveTranslationChanged: {
                if (active)
                    page.hold(from - activeTranslation.y / page.weekHeight)
            }
        }

        // Only the weeks in view and one around them: one that goes out at the top comes in at the bottom
        Repeater {
            id: rows
            readonly property int first: Math.floor(page.at) - 1
            model: page.fits.weeks + 3

            Item {
                id: week

                required property int index
                readonly property int place: rows.first + ((index - rows.first) % rows.count + rows.count) % rows.count
                readonly property string monday: page.band === "" || rows.count === 0 ? page.today : Logic.weekAt(page.band, place)
                readonly property real cell: grid.width / 7
                // (compared as text, so that nothing is drawn again when nothing changed)
                readonly property string content: page.barsOf(monday, page.store.revision, page.store.calendarRange + page.lang)
                readonly property var bars: JSON.parse(content)
                readonly property var fit: Logic.fitWeek(bars, page.fits.lanes)
                readonly property var dots: page.titles ? [] : Logic.weekDots(bars)
                readonly property var month: Logic.weekMonth(monday)
                readonly property bool startsMonth: Logic.parseDay(monday).getDate() === 1 || Logic.addDays(Logic.parseDay(monday), 6).getDate() < 7

                objectName: "week-" + monday
                visible: page.band !== "" && place >= 0 && place <= 2 * Logic.WEEKS_AROUND && y < grid.height && y + height > 0
                width: grid.width
                height: page.weekHeight
                y: Math.round((place - page.at) * page.weekHeight)

                Rectangle {
                    width: parent.width
                    height: 1
                    color: Look.fade(Kirigami.Theme.textColor, week.startsMonth ? 0.4 : 0.1)
                }

                Repeater {
                    model: 7

                    Item {
                        id: dayCell

                        required property int index
                        readonly property date date: Logic.addDays(Logic.parseDay(week.monday), index)
                        readonly property string day: Logic.isoDay(date)
                        readonly property bool isToday: day === page.today
                        readonly property bool inMonth: date.getMonth() + 1 === page.month && date.getFullYear() === page.year
                        readonly property bool current: grid.activeFocus && page.cursor === day
                        readonly property bool chosen: page.openDay === day || current

                        objectName: "day-" + day
                        x: index * week.cell
                        width: week.cell
                        height: week.height

                        HoverHandler {
                            id: hover
                            cursorShape: Qt.PointingHandCursor
                        }

                        TapHandler {
                            gesturePolicy: TapHandler.WithinBounds
                            onTapped: {
                                page.stop()
                                page.cursor = dayCell.day
                                page.dayRequested(dayCell.day)
                            }
                        }

                        Rectangle {
                            anchors.fill: parent
                            anchors.margins: 1
                            anchors.topMargin: 2
                            radius: Look.DAY
                            color: Look.fade(Kirigami.Theme.textColor, hover.hovered || dayCell.current ? 0.06 : 0)
                        }

                        Text {
                            objectName: "monthLabel"
                            visible: page.titles && text !== ""
                            anchors.horizontalCenter: parent.horizontalCenter
                            y: 2
                            text: dayCell.date.getDate() === 1 ? Logic.monthLabel(dayCell.date.getMonth() + 1, page.lang) : ""
                            color: Kirigami.Theme.highlightColor
                            font.family: labelMetrics.font.family
                            font.pointSize: labelMetrics.font.pointSize
                            font.bold: true
                        }

                        Text {
                            objectName: "weekLabel"
                            visible: page.titles && dayCell.index === 0
                            anchors.horizontalCenter: parent.horizontalCenter
                            y: page.label + page.circle + 2
                            text: dayCell.index === 0 ? Logic.weekLabel(week.monday, page.lang) : ""
                            color: Look.fade(Kirigami.Theme.textColor, 0.6)
                            font: labelMetrics.font
                        }

                        Rectangle {
                            anchors.horizontalCenter: parent.horizontalCenter
                            y: page.titles ? page.label + 2 : 3
                            width: page.circle
                            height: width
                            radius: width / 2
                            color: dayCell.isToday ? Kirigami.Theme.highlightColor : "transparent"

                            Rectangle {
                                anchors.fill: parent
                                radius: width / 2
                                color: "transparent"
                                border.width: 2
                                border.color: Kirigami.Theme.highlightColor
                                opacity: dayCell.chosen && !dayCell.isToday ? 1 : 0
                                visible: opacity > 0
                                Behavior on opacity {
                                    enabled: !page.moving
                                    NumberAnimation {
                                        duration: Look.change(Kirigami.Units)
                                    }
                                }
                            }

                            Text {
                                anchors.centerIn: parent
                                text: dayCell.date.getDate()
                                color: dayCell.isToday ? Kirigami.Theme.highlightedTextColor
                                     : Look.fade(Kirigami.Theme.textColor, strength)
                                property real strength: dayCell.inMonth ? 1 : 0.45
                                Behavior on strength {
                                    NumberAnimation {
                                        duration: Look.change(Kirigami.Units)
                                    }
                                }
                                font.family: Kirigami.Theme.defaultFont.family
                                font.pointSize: Kirigami.Theme.defaultFont.pointSize * 0.95
                                font.bold: dayCell.isToday
                            }
                        }

                        Row {
                            objectName: "dots"
                            visible: !page.titles
                            anchors.horizontalCenter: parent.horizontalCenter
                            y: Math.min(page.circle + 5, parent.height - 6)
                            spacing: 3

                            Repeater {
                                model: week.dots[dayCell.index] || []

                                Rectangle {
                                    required property string modelData
                                    width: 5
                                    height: 5
                                    radius: 2.5
                                    color: modelData !== "" ? modelData : Kirigami.Theme.highlightColor
                                }
                            }
                        }

                        // What doesn't fit; in the user's colour when some of it is theirs
                        Rectangle {
                            readonly property var more: week.fit.more[dayCell.index]
                            visible: page.titles && more.count > 0
                            x: 1
                            y: page.chipsTop + (page.fits.lanes - 1) * (page.chip + page.chipGap)
                            width: parent.width - 2
                            height: page.chip
                            radius: Look.BAR
                            color: more.own ? Kirigami.Theme.highlightColor : "transparent"

                            Text {
                                objectName: "more"
                                anchors.centerIn: parent
                                text: "+" + parent.more.count
                                color: parent.more.own ? Kirigami.Theme.highlightedTextColor : Look.fade(Kirigami.Theme.textColor, 0.7)
                                font: Kirigami.Theme.smallFont
                            }
                        }
                    }
                }

                Repeater {
                    model: page.titles ? week.fit.shown : []

                    Rectangle {
                        id: bar

                        required property var modelData

                        objectName: "bar-" + modelData.itemId
                        x: modelData.from * week.cell + (modelData.openLeft ? 0 : 1)
                        y: page.chipsTop + modelData.lane * (page.chip + page.chipGap)
                        width: (modelData.to - modelData.from + 1) * week.cell - (modelData.openLeft ? 0 : 1) - (modelData.openRight ? 0 : 1)
                        height: page.chip
                        topLeftRadius: modelData.openLeft ? 0 : Look.BAR
                        bottomLeftRadius: topLeftRadius
                        topRightRadius: modelData.openRight ? 0 : Look.BAR
                        bottomRightRadius: topRightRadius
                        color: modelData.stripe !== "" ? modelData.stripe : Kirigami.Theme.highlightColor
                        opacity: modelData.dim ? 0.4 : 1

                        Text {
                            anchors {
                                left: parent.left
                                leftMargin: 3
                                right: parent.right
                                rightMargin: 2
                                verticalCenter: parent.verticalCenter
                            }
                            clip: true
                            text: bar.modelData.title
                            textFormat: Text.PlainText
                            color: bar.modelData.stripe !== "" ? Logic.textOn(bar.modelData.stripe) : Kirigami.Theme.highlightedTextColor
                            font.family: Kirigami.Theme.smallFont.family
                            font.pointSize: Kirigami.Theme.smallFont.pointSize
                            font.strikeout: bar.modelData.done
                        }
                    }
                }
            }
        }
    }
}
