import QtQuick
import org.kde.kirigami as Kirigami

import "../code/logic.js" as Logic

// The ticked rows of the list that wait to be taken back, and those that leave (logic.js: waitTicked,
// leavingPlaces). Runs only while there are some.
Item {
    id: waits
    visible: false

    property var rows: []                // what the list shows, with the headings (Logic.listed)
    property bool scrolling: false
    property var waiting: Logic.noWaiting()
    property var leaving: null           // {keys, places, start, length}
    property var held: ({})              // the waiting rows under the mouse or with the keyboard: key → true
    property real clock: 0
    readonly property bool still: Kirigami.Units.longDuration <= 1
    readonly property bool busy: scrolling || Object.keys(held).length > 0

    // These have left: they are to go from the list
    signal gone(var keys)

    function ticked(key) {
        clock = Date.now()
        waiting = Logic.waitTicked(waiting, key, clock, still)
    }

    function back(keys) {
        waiting = Logic.waitBack(waiting, keys)
    }

    // The list was left: nothing waits any more
    function clear() {
        waiting = Logic.noWaiting()
        leaving = null
        held = {}
    }

    function hold(key, on) {
        if (on === (held[key] === true))
            return
        var now = Object.assign({}, held)
        if (on)
            now[key] = true
        else
            delete now[key]
        held = now
    }

    function has(key) {
        return waiting.rows[key] !== undefined
    }

    function rest(key) {
        return still ? Logic.waitLeftBySeconds(waiting, key, clock) : Logic.waitLeft(waiting, key, clock)
    }

    function beat() {
        return still ? 0 : Logic.waitBeat(waiting, clock)
    }

    function goes(key) {
        return leaving !== null && leaving.places[key] !== undefined
    }

    function away(key) {
        return goes(key) ? Logic.rowAway(clock - leaving.start, leaving.places[key]) : 0
    }

    function shut(key) {
        return goes(key) ? Logic.gapShut(clock - leaving.start, leaving.places[key]) : 0
    }

    function step() {
        clock = Date.now()
        if (leaving) {
            if (clock - leaving.start < leaving.length)
                return
            gone(leaving.keys)
            leaving = null
        }
        // (one group after another, and never under the mouse)
        if (!Logic.isWaiting(waiting) || clock < waiting.due || busy)
            return
        var keys = Object.keys(waiting.rows)
        waiting = Logic.noWaiting()
        if (still)
            return gone(keys)
        var places = Logic.leavingPlaces(rows, keys)
        leaving = { keys: keys, places: places, start: clock,
                    length: Logic.leavingLength(keys.filter(key => places[key] !== undefined).length) }
    }

    onBusyChanged: {
        if (!busy)
            Qt.callLater(step)
    }

    FrameAnimation {
        running: !waits.still && (waits.leaving !== null || Logic.isWaiting(waits.waiting) && waits.clock < waits.waiting.due)
        onTriggered: waits.step()
    }

    // (also when no frames come: the time doesn't depend on them)
    Timer {
        running: Logic.isWaiting(waits.waiting) && waits.clock < waits.waiting.due
        interval: running ? Math.max(1, waits.still ? Logic.waitNextSecond(waits.waiting, waits.clock) : waits.waiting.due - waits.clock) + 5 : 1
        repeat: true
        onTriggered: waits.step()
    }
}
