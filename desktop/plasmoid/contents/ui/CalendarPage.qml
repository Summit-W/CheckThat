import QtQuick
import QtQuick.Layouts
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic
import "../code/look.js" as Look

// The month: the days with the titles of what is on them, longer items as bars across days;
// where titles don't fit, up to three dots under the number. The rules are weekBars and fitWeek
// in logic.js, the same as in the app. The wheel, the arrows and Page Up / Page Down change the
// month, the arrow keys walk the days and Enter opens one.
ColumnLayout {
    id: page
    objectName: "calendarPage"

    property var store
    property string lang: "cs"
    property int year: Logic.parseDay(today).getFullYear()
    property int month: Logic.parseDay(today).getMonth() + 1
    readonly property string today: store.today
    property string cursor: today               // the day the keyboard is on
    readonly property var weeks: Logic.monthWeeks(year, month)

    // How much fits decides between titles and dots, not a size chosen beforehand
    readonly property real chip: Math.ceil(chipMetrics.height)
    readonly property real chipGap: 2
    readonly property real circle: Math.round(Kirigami.Units.gridUnit * 1.35)
    readonly property real chipsTop: circle + 6
    readonly property real weekHeight: weeks.length > 0 ? grid.height / weeks.length : 0
    readonly property int lanes: Math.max(0, Math.floor((weekHeight - chipsTop) / (chip + chipGap)))
    readonly property bool titles: lanes >= 2 && grid.width / 7 >= Kirigami.Units.gridUnit * 2.2

    signal dayRequested(string day)
    signal calendarsRequested()

    spacing: 0

    function shift(months) {
        var index = year * 12 + month - 1 + months
        go(Math.floor(index / 12), index % 12 + 1)
    }

    function show(day) {
        cursor = day
        go(Logic.parseDay(day).getFullYear(), Logic.parseDay(day).getMonth() + 1)
    }

    // The month before goes out as the other one comes in, from the side where it lies in time
    property var leaving: null
    property real way: 0                 // how far the month still is from its place, in widths
    property int side: 1
    function go(toYear, toMonth) {
        var by = (toYear - year) * 12 + toMonth - month
        if (by === 0)
            return
        leaving = { weeks: weeks, month: month }
        side = by > 0 ? 1 : -1
        year = toYear
        month = toMonth
        arriving.restart()
    }

    NumberAnimation {
        id: arriving
        target: page
        property: "way"
        from: 1
        to: 0
        duration: Look.appear(Kirigami.Units)
        easing.type: Easing.OutCubic
        onFinished: page.leaving = null
    }

    function moveCursor(days) {
        show(Logic.isoDay(Logic.addDays(Logic.parseDay(cursor), days)))
    }

    // The same day in another month, or its last one
    function moveMonth(months) {
        var from = Logic.parseDay(cursor)
        var last = new Date(from.getFullYear(), from.getMonth() + months + 1, 0)
        show(Logic.isoDay(new Date(last.getFullYear(), last.getMonth(), Math.min(from.getDate(), last.getDate()))))
    }

    function focusDays() {
        grid.forceActiveFocus()
    }

    TextMetrics {
        id: chipMetrics
        font: Kirigami.Theme.smallFont
        text: "Ág"
    }

    RowLayout {
        Layout.fillWidth: true
        spacing: Kirigami.Units.smallSpacing

        // Back to the current month
        Pressable {
            objectName: "monthTitle"
            Layout.fillWidth: true
            Layout.leftMargin: -Kirigami.Units.smallSpacing
            implicitHeight: Kirigami.Units.gridUnit * 1.8
            Accessible.name: monthName.text + ", " + Logic.t(page.lang, "today")
            onClicked: page.show(page.today)

            Text {
                id: monthName
                anchors {
                    left: parent.left
                    leftMargin: Kirigami.Units.smallSpacing
                    right: parent.right
                    verticalCenter: parent.verticalCenter
                }
                text: Logic.monthTitle(page.year, page.month, page.lang)
                elide: Text.ElideRight
                color: Kirigami.Theme.textColor
                font.family: Kirigami.Theme.defaultFont.family
                font.pointSize: Kirigami.Theme.defaultFont.pointSize * 1.15
                font.weight: Font.Bold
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
        Keys.onPressed: event => {
            if (event.key === Qt.Key_PageUp || event.key === Qt.Key_PageDown) {
                event.accepted = true
                page.moveMonth(event.key === Qt.Key_PageUp ? -1 : 1)
            } else if (event.key === Qt.Key_Home) {
                event.accepted = true
                page.show(page.today)
            }
        }

        // A notch of the wheel is a month (a touchpad adds up to one)
        WheelHandler {
            property real turned: 0
            acceptedDevices: PointerDevice.Mouse | PointerDevice.TouchPad
            onWheel: event => {
                turned += event.angleDelta.y
                if (Math.abs(turned) >= 120) {
                    page.shift(turned > 0 ? -1 : 1)
                    turned = 0
                }
            }
        }

        Weeks {
            objectName: "weeks"
            x: Math.round(page.side * page.way * grid.width)
            weeks: page.weeks
            month: page.month
        }

        Loader {
            active: page.leaving !== null
            x: Math.round(page.side * (page.way - 1) * grid.width)
            sourceComponent: Weeks {
                weeks: page.leaving ? page.leaving.weeks : []
                month: page.leaving ? page.leaving.month : 0
                enabled: false
            }
        }
    }

    // The days of one month
    component Weeks: Item {
        id: shownMonth

        property var weeks
        property int month
        readonly property real rowHeight: weeks.length > 0 ? grid.height / weeks.length : 0

        width: grid.width
        height: grid.height

        Repeater {
            model: shownMonth.weeks

            Item {
                id: week

                required property string modelData
                required property int index
                readonly property real cell: grid.width / 7
                // (compared as text, so that nothing is drawn again when nothing changed)
                readonly property string content: JSON.stringify(page.store.weekBars(modelData, page.store.revision))
                readonly property var bars: JSON.parse(content)
                readonly property var fit: Logic.fitWeek(bars, page.titles ? page.lanes : 0)
                readonly property var dots: Logic.weekDots(bars)

                width: grid.width
                height: shownMonth.rowHeight
                y: index * shownMonth.rowHeight

                Rectangle {
                    width: parent.width
                    height: 1
                    color: Look.fade(Kirigami.Theme.textColor, 0.1)
                }

                Repeater {
                    model: 7

                    Item {
                        id: dayCell

                        required property int index
                        readonly property date date: Logic.addDays(Logic.parseDay(week.modelData), index)
                        readonly property string day: Logic.isoDay(date)
                        readonly property bool isToday: day === page.today
                        readonly property bool inMonth: date.getMonth() + 1 === shownMonth.month
                        readonly property bool current: grid.activeFocus && page.cursor === day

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
                                page.cursor = dayCell.day
                                page.dayRequested(dayCell.day)
                            }
                        }

                        Rectangle {
                            anchors.fill: parent
                            anchors.margins: 1
                            anchors.topMargin: 2
                            radius: Kirigami.Units.smallSpacing
                            color: Look.fade(Kirigami.Theme.textColor, hover.hovered ? 0.05 : 0)
                            border.width: dayCell.current ? 1.5 : 0
                            border.color: Kirigami.Theme.highlightColor
                        }

                        Rectangle {
                            anchors.horizontalCenter: parent.horizontalCenter
                            y: 3
                            width: page.circle
                            height: width
                            radius: width / 2
                            color: dayCell.isToday ? Kirigami.Theme.highlightColor : "transparent"

                            Text {
                                anchors.centerIn: parent
                                text: dayCell.date.getDate()
                                color: dayCell.isToday ? Kirigami.Theme.highlightedTextColor
                                     : Look.fade(Kirigami.Theme.textColor, dayCell.inMonth ? 1 : 0.45)
                                font.family: Kirigami.Theme.defaultFont.family
                                font.pointSize: Kirigami.Theme.defaultFont.pointSize * 0.95
                                font.bold: dayCell.isToday
                            }
                        }

                        Row {
                            objectName: "dots"
                            visible: !page.titles
                            anchors.horizontalCenter: parent.horizontalCenter
                            y: Math.min(page.chipsTop, parent.height - 6)
                            spacing: 3

                            Repeater {
                                model: week.dots[dayCell.index]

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
                            y: page.chipsTop + (page.lanes - 1) * (page.chip + page.chipGap)
                            width: parent.width - 2
                            height: page.chip
                            radius: 3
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
                        topLeftRadius: modelData.openLeft ? 0 : 3
                        bottomLeftRadius: topLeftRadius
                        topRightRadius: modelData.openRight ? 0 : 3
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
