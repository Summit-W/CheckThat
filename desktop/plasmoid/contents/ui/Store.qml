import QtQuick
import QtQuick.LocalStorage

import "../code/logic.js" as Logic
import "../code/rows.js" as Rows

// The local copy of the items, kept in step with the server.
//
// Every change made here (a new item, a ticked one) shows at once and waits in
// an outbox until the server has it, so the widget works offline too. Once a
// minute the outbox goes up and the server's changes since the last sync come
// down (GET /api/v1/sync?since=<rev>). Copy and outbox live in the widget's
// own small database (QtQuick.LocalStorage), one per server address.
//
// The background calendars (docs/archiv/podklady.md) come with the sync; their events are
// downloaded per calendar whenever its events_rev changes, and kept apart from the copy.
Item {
    id: store
    objectName: "store"

    property string serverUrl
    property string token
    property string lang: "cs"
    property string zone: Logic.systemZone()
    // How far ahead the tasks, their background events and the calendar's ones show (Logic.ranges)
    property string taskRange: "all"
    property string backgroundRange: "week"
    property string calendarRange: "all"

    readonly property bool configured: serverUrl !== "" && token !== ""
    property var cache: Logic.upgradeCache(null)
    property var outbox: []
    property var countdownOutbox: []
    property var events: ({})       // calendar id → {events_rev, events}
    property bool busy: false
    property bool again: false
    property int finished: 0        // how many syncs have ended, well or not
    property string refused: ""     // what the server refused in the last one
    readonly property bool problem: offline || error !== "" || refused !== ""
    property bool offline: false
    property string error: ""
    property string notice: ""
    property var lastSync: null     // a Date
    property var undo: null         // {kind, before, after, text}: the deletion the bar offers to take back
    property var ticks: []          // what was ticked off and its row still shows it (Logic.tickOff)
    property var counts: ({ overdue: 0, today: 0, tomorrow: 0, week: 0, later: 0, nodate: 0 })
    property var collapsed: ({})    // group → true when folded away
    property int countdownsToday: 0
    // The panel badge: overdue and today's tasks, and today's countdowns
    readonly property int dueCount: counts.overdue + counts.today + countdownsToday
    readonly property string summary: Logic.summary(counts, lang)
    readonly property string statusText: notice !== "" ? notice : refused !== "" ? refused
        : offline ? Logic.t(lang, "offline") + (waitingCount ? " · " + Logic.t(lang, "waiting", { n: waitingCount }) : "")
        : error
    // The state of the sync, beside 'Synchronizovat' on the logo
    readonly property string syncText: refused !== "" && !busy ? refused : Logic.syncText({ configured: configured, busy: busy, offline: offline, error: error,
                                                        waiting: waitingCount, lastSync: lastSync }, new Date(), lang)
    readonly property int waitingCount: outbox.length + countdownOutbox.length
    property alias model: rows
    property alias countdownModel: countdownRows
    property var countdownsShown: []
    property string countdownSignature: ""
    property var shown: []          // what the list shows, as plain data
    property string shownSignature: ""
    property var rowsShown: []      // what is in the model, headings too
    property string today: Logic.isoDay(new Date())
    property int revision: 0        // counts the changes of what the calendar shows
    property var inFlight: []

    ListModel {
        id: rows
    }

    ListModel {
        id: countdownRows
    }

    // ── storage ──────────────────────────────────────────────

    function database() {
        return LocalStorage.openDatabaseSync("CheckThat", "", "CheckThat widget", 5000000)
    }

    function load(name, fallback) {
        var value = fallback
        try {
            database().transaction(function (tx) {
                tx.executeSql("CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT)")
                var result = tx.executeSql("SELECT value FROM kv WHERE key = ?", [name + " " + serverUrl])
                if (result.rows.length > 0)
                    value = JSON.parse(result.rows.item(0).value)
            })
        } catch (e) {
            console.warn("CheckThat: reading the local copy failed: " + e)
        }
        return value
    }

    function save(name, value) {
        try {
            database().transaction(function (tx) {
                tx.executeSql("CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT)")
                tx.executeSql("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)", [name + " " + serverUrl, JSON.stringify(value)])
            })
        } catch (e) {
            console.warn("CheckThat: saving the local copy failed: " + e)
        }
    }

    // Grows with each reload: answers of a sync that started before it (from the old server)
    // are dropped, so they can't reach the new server's copy
    property int round: 0

    function reload() {
        round++
        var stale = inFlight
        inFlight = []
        stale.forEach(function (entry) { entry.finished = true; entry.xhr.abort() })
        busy = false
        again = false
        cache = Logic.upgradeCache(serverUrl ? load("cache", null) : null)
        outbox = serverUrl ? load("outbox", []) : []
        countdownOutbox = serverUrl ? load("countdownOutbox", []) : []
        events = serverUrl ? load("events", {}) : {}
        collapsed = load("collapsed", {})
        offline = false
        error = ""
        refused = ""
        lastSync = null
        undo = null
        ticks = []
        tickDelay.stop()
        shownSignature = ""
        countdownSignature = ""
        rebuild()
        refresh()
    }

    // ── the list ─────────────────────────────────────────────

    function rebuild() {
        var now = new Date()
        today = Logic.isoDay(now)
        revision++
        var countdownList = Logic.countdownRows(cache.countdowns, now, lang)
        countdownsToday = countdownList.filter(function (row) { return row.days === 0 }).length
        var countdownSig = JSON.stringify(countdownList)
        if (countdownSig !== countdownSignature) {
            countdownSignature = countdownSig
            countdownsShown = Rows.fill(countdownRows, countdownsShown, countdownList, "countdownId")
        }
        var list = Logic.listRows(cache.items, cache.calendars, events, now, lang, taskRange, backgroundRange, ticks)
        counts = Logic.groupCounts(list)
        var visible = Logic.visibleRows(list, collapsed)
        var signature = JSON.stringify(visible)
        if (signature === shownSignature)
            return
        shownSignature = signature
        shown = visible
        // (every row with all the roles: a ListModel takes them from the first one)
        rowsShown = Rows.fill(rows, rowsShown, Logic.listed(visible).map(function (entry) {
            var row = entry.row || { taskId: "", title: "", date: "", tone: "", note: "", group: entry.heading, stripe: "", done: false }
            return { key: entry.key, kind: entry.row ? "task" : "heading", heading: entry.heading, taskId: row.taskId, title: row.title, date: row.date,
                     tone: row.tone, note: row.note, group: row.group, stripe: row.stripe, done: row.done }
        }), "key")
    }

    // ── the calendar ─────────────────────────────────────────

    // (revision: what the binding that calls it waits for)
    function weekBars(monday, revision) {
        return Logic.weekBars(cache.items, cache.calendars, events, monday, new Date(), lang, calendarRange)
    }

    function dayRows(day, revision) {
        return Logic.dayRows(cache.items, cache.calendars, events, day, new Date(), lang, calendarRange, ticks)
    }

    function toggleGroup(group) {
        var next = {}
        for (var key in collapsed)
            next[key] = collapsed[key]
        next[group] = !next[group]
        collapsed = next
        save("collapsed", collapsed)
        rebuild()
    }

    // ── changes made here ────────────────────────────────────

    function add(fields) {
        if (!fields.tz)
            fields.tz = zone
        var item = Logic.newItem(fields, new Date())
        outbox = Logic.applyLocal(cache, outbox, item)
        save("cache", cache)
        save("outbox", outbox)
        notice = ""
        rebuild()
        refresh()
        return item.id
    }

    // An edited or deleted item, shown at once and sent with the next upload
    function putItem(item) {
        outbox = Logic.applyLocal(cache, outbox, item)
        save("cache", cache)
        save("outbox", outbox)
        notice = ""
        rebuild()
        refresh()
    }

    function editItem(id, form) {
        if (!cache.items[id])
            return
        forgetTicks(id)
        putItem(Logic.editedItem(cache.items[id], form, new Date()))
    }

    function deleteItem(id) {
        var item = cache.items[id]
        if (!item)
            return
        forgetTicks(id)
        putItem(Logic.deletedVersion(item, new Date()))
        offerUndo("items", item)
    }

    function putCountdown(cd) {
        countdownOutbox = Logic.applyLocal(cache, countdownOutbox, cd, "countdowns")
        save("cache", cache)
        save("countdownOutbox", countdownOutbox)
        notice = ""
        rebuild()
        refresh()
    }

    // From the countdown window; false when it lacks a name or a date
    function addCountdown(form) {
        var fields = Logic.countdownFields(form, null)
        if (!fields)
            return false
        putCountdown(Logic.newCountdown(fields, new Date()))
        return true
    }

    function editCountdown(id, form) {
        var cd = cache.countdowns[id]
        var fields = cd ? Logic.countdownFields(form, cd) : null
        if (!fields)
            return false
        putCountdown(Logic.editedCountdown(cd, fields, new Date()))
        return true
    }

    function deleteCountdown(id) {
        var cd = cache.countdowns[id]
        if (!cd)
            return
        putCountdown(Logic.deletedVersion(cd, new Date()))
        offerUndo("countdowns", cd)
    }

    // Ticked off. The row stays, ticked, until dropTicks(). later: what is shown changes only once the
    // tick is drawn (an open day puts it among the finished ones). False when there is nothing to tick
    function complete(id, later) {
        var item = cache.items[id]
        if (!item || item.done_at)
            return false
        var done = Logic.doneVersion(item, new Date())
        ticks = Logic.tickOff(ticks, item, done)
        outbox = Logic.applyLocal(cache, outbox, done)
        save("cache", cache)
        save("outbox", outbox)
        notice = ""
        if (later) {
            tickDelay.restart()
        } else {
            rebuild()
            refresh()
        }
        return true
    }

    // The tick of a row taken off: the item as it was before it, unless something else changed it since;
    // one that is ticked off for longer (in the calendar) is open again. Gives the rows it was true for
    function untick(key, id) {
        var back = Logic.tickBack(ticks, key)
        var current = cache.items[id]
        tickDelay.stop()
        ticks = back.ticks
        if (back.before && Logic.canUndo(current, back.after))
            putItem(Logic.undoneVersion(back.before, back.after, new Date()))
        else if (current && current.done_at)
            putItem(Logic.reopenedVersion(current, new Date()))
        else {
            rebuild()
            refresh()
        }
        return back.keys
    }

    // The ticked rows with these keys have left, or all of them
    function dropTicks(keys) {
        if (ticks.length === 0)
            return
        ticks = keys ? ticks.filter(tick => keys.indexOf(tick.key) < 0) : []
        rebuild()
    }

    function forgetTicks(id) {
        ticks = ticks.filter(tick => tick.before.id !== id)
    }

    Timer {
        id: tickDelay
        interval: Logic.TICK_LENGTH
        onTriggered: {
            store.rebuild()
            store.refresh()
        }
    }

    // ── taking a change back ─────────────────────────────────

    // A deletion, for six seconds or until the next one
    function offerUndo(kind, before) {
        var after = cache[kind][before.id]
        undo = { kind: kind, before: before, after: after, text: Logic.undoLabel(before, lang) }
        undoTimer.restart()
    }

    // The record as it was before; not when something else changed it since
    function takeBack() {
        var was = undo
        undo = null
        if (!was)
            return
        var current = cache[was.kind][was.before.id]
        if (!Logic.canUndo(current, was.after))
            return
        var back = Logic.undoneVersion(was.before, was.after, new Date())
        if (was.kind === "items")
            putItem(back)
        else
            putCountdown(back)
    }

    Timer {
        id: undoTimer
        interval: 6000
        onTriggered: store.undo = null
    }

    // ── talking to the server ────────────────────────────────

    // options: {type, timeout} for a file, and for what the server downloads itself
    function request(method, path, body, done, failed, options) {
        var xhr = new XMLHttpRequest()
        var entry = { xhr: xhr, started: Date.now(), timeout: options && options.timeout || 15000, finished: false }
        var mine = round
        entry.finish = function (ok, value) {
            if (entry.finished || mine !== round)
                return
            entry.finished = true
            inFlight = inFlight.filter(function (other) { return other !== entry })
            if (!ok)
                return failed(value)
            // An answer the rules choke on ends the sync as an error, not with it stuck busy
            try {
                done(value)
            } catch (e) {
                console.warn("CheckThat: " + e)
                failed({ status: xhr.status, text: String(e).slice(0, 200) })
            }
        }
        xhr.onreadystatechange = function () {
            if (xhr.readyState !== XMLHttpRequest.DONE)
                return
            if (xhr.status === 0)
                return entry.finish(false, { status: 0, text: "" })
            if (xhr.status >= 300)
                return entry.finish(false, { status: xhr.status, text: String(xhr.responseText).trim().slice(0, 200),
                                             code: Logic.problemCode(xhr.responseText) })
            var value
            try {
                value = JSON.parse(xhr.responseText)
            } catch (e) {
                return entry.finish(false, { status: xhr.status, text: "invalid JSON" })
            }
            entry.finish(true, value)
        }
        xhr.open(method, serverUrl.replace(/\/+$/, "") + path)
        xhr.setRequestHeader("Authorization", "Bearer " + token)
        inFlight = inFlight.concat([entry])
        if (body === undefined) {
            xhr.send()
        } else {
            xhr.setRequestHeader("Content-Type", options && options.type || "application/json")
            xhr.send(options && options.type ? body : JSON.stringify(body))
        }
    }

    // Gives up on a request the server doesn't answer in time
    Timer {
        interval: 1000
        repeat: true
        running: store.inFlight.length > 0
        onTriggered: {
            var now = Date.now()
            store.inFlight.forEach(function (entry) {
                if (now - entry.started > entry.timeout) {
                    entry.xhr.abort()
                    entry.finish(false, { status: 0, text: "" })
                }
            })
        }
    }

    function refresh() {
        // (not 'configured': inside a change handler that binding may still hold the old value)
        if (serverUrl === "" || token === "")
            return
        if (busy) {
            again = true
            return
        }
        busy = true
        refused = ""
        Logic.syncWith(store)
    }

    // What Logic.syncWith needs from the store besides request()
    function persist(parts) {
        parts.forEach(function (name) { save(name, store[name]) })
    }

    function notify(text) {
        notice = text
        noticeTimer.restart()
    }

    function synced(problem) {
        if (!problem) {
            offline = false
            error = ""
            lastSync = new Date()
        } else if (problem.status === 0) {
            offline = true
        } else {
            offline = false
            error = Logic.t(lang, "error", { error: problem.status + (problem.text ? " " + problem.text : "") })
        }
        rebuild()
        if (again && serverUrl !== "" && token !== "") {
            again = false
            Logic.syncWith(store)
            return
        }
        again = false
        finished++
        busy = false
    }

    // ── background calendars ─────────────────────────────────

    // The read-only detail of a background event, or null when it is gone
    function eventDetail(key) {
        return Logic.eventDetail(cache.calendars, events, key, lang)
    }

    // Hidden everywhere, from an event's detail: the same as its switch turned off
    function hideCalendar(id) {
        setCalendarShown(id, false, function (problem) {
            if (problem)
                notify(Logic.t(lang, "hide_failed", { error: Logic.calendarProblem(problem, lang).text }))
        })
    }

    // Changes on the server; done(problem) with null when it went well
    function sendCalendar(method, path, body, done, options) {
        request(method, "/api/v1/calendars" + path, body, function (answer) {
            (answer.calendars || [answer]).forEach(function (calendar) {
                if (calendar.deleted_at)
                    delete cache.calendars[calendar.id]
                else
                    cache.calendars[calendar.id] = calendar
            })
            calendarsChanged()
            done(null)
            refresh()  // (its events)
        }, function (problem) {
            done(problem)
            if (problem.status === 0)
                refresh()  // (the server may have taken it all the same)
        }, options || { timeout: 45000 })
    }

    function calendarsChanged() {
        save("cache", cache)
        shownSignature = ""
        rebuild()
    }

    readonly property var icsFile: ({ type: "text/calendar; charset=utf-8", timeout: 45000 })

    function addCalendar(form, file, done) {
        var fields = Logic.newCalendarFields(form)
        if (!form.fromFile)
            return sendCalendar("POST", "", fields, done)
        sendCalendar("POST", "?" + Object.keys(fields).map(key => key + "=" + encodeURIComponent(fields[key])).join("&"), file, done, icsFile)
    }

    function changeCalendar(id, changes, done) {
        sendCalendar("POST", "/" + encodeURIComponent(id), changes, done)
    }

    function setCalendarShown(id, shown, done) {
        changeCalendar(id, { hidden: !shown }, done)
    }

    function uploadCalendar(id, file, done) {
        sendCalendar("PUT", "/" + encodeURIComponent(id) + "/file", file, done, icsFile)
    }

    function refreshCalendar(id, done) {
        sendCalendar("POST", "/" + encodeURIComponent(id) + "/refresh", {}, done)
    }

    function deleteCalendar(id, done) {
        sendCalendar("DELETE", "/" + encodeURIComponent(id), undefined, done)
    }

    // Shown at once; back in the old order when the server doesn't take it
    function orderCalendars(ids, done) {
        var before = Logic.managedCalendars(cache.calendars).map(calendar => calendar.id)
        cache.calendars = Logic.withOrder(cache.calendars, ids)
        calendarsChanged()
        sendCalendar("PUT", "/order", { ids: ids }, function (problem) {
            // Not over a newer order
            if (problem && Logic.managedCalendars(cache.calendars).map(calendar => calendar.id).join() === ids.join()) {
                cache.calendars = Logic.withOrder(cache.calendars, before)
                calendarsChanged()
            }
            done(problem)
        })
    }

    Timer {
        id: noticeTimer
        interval: 10000
        onTriggered: store.notice = ""
    }

    // Once a minute: send, fetch and refresh the date labels
    Timer {
        interval: 60000
        repeat: true
        running: true
        onTriggered: store.configured ? store.refresh() : store.rebuild()
    }

    onServerUrlChanged: reload()
    onTokenChanged: refresh()
    onTaskRangeChanged: rebuild()
    onBackgroundRangeChanged: rebuild()
    onCalendarRangeChanged: rebuild()
    onLangChanged: {
        shownSignature = ""
        countdownSignature = ""
        rebuild()
    }
    Component.onCompleted: reload()
}
