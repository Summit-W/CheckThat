import QtQuick
import QtQuick.LocalStorage

import "../code/logic.js" as Logic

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
    property bool showBackground: true

    readonly property bool configured: serverUrl !== "" && token !== ""
    property var cache: Logic.upgradeCache(null)
    property var outbox: []
    property var countdownOutbox: []
    property var events: ({})       // calendar id → {events_rev, events}
    property bool busy: false
    property bool again: false
    property bool offline: false
    property string error: ""
    property string notice: ""
    property string lastUpdate: ""
    property var counts: ({ overdue: 0, today: 0, tomorrow: 0, week: 0, later: 0, nodate: 0 })
    property var collapsed: ({})    // group → true when folded away
    property int countdownsToday: 0
    // The panel badge: overdue and today's tasks, and today's countdowns
    readonly property int dueCount: counts.overdue + counts.today + countdownsToday
    readonly property string summary: Logic.summary(counts, lang)
    readonly property string statusText: notice !== "" ? notice
        : offline ? Logic.t(lang, "offline") + (waitingCount ? " · " + Logic.t(lang, "waiting", { n: waitingCount }) : "")
        : error
    readonly property int waitingCount: outbox.length + countdownOutbox.length
    property alias model: rows
    property alias countdownModel: countdownRows
    property var countdownsShown: []
    property string countdownSignature: ""
    property var shown: []          // what the list shows, as plain data
    property string shownSignature: ""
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

    function reload() {
        cache = Logic.upgradeCache(serverUrl ? load("cache", null) : null)
        outbox = serverUrl ? load("outbox", []) : []
        countdownOutbox = serverUrl ? load("countdownOutbox", []) : []
        events = serverUrl ? load("events", {}) : {}
        collapsed = load("collapsed", {})
        offline = false
        error = ""
        shownSignature = ""
        countdownSignature = ""
        rebuild()
        refresh()
    }

    // ── the list ─────────────────────────────────────────────

    function rebuild() {
        var now = new Date()
        var countdownList = Logic.countdownRows(cache.countdowns, now, lang)
        countdownsToday = countdownList.filter(function (row) { return row.days === 0 }).length
        var countdownSig = JSON.stringify(countdownList)
        if (countdownSig !== countdownSignature) {
            countdownSignature = countdownSig
            countdownsShown = countdownList
            countdownRows.clear()
            for (var c = 0; c < countdownList.length; c++)
                countdownRows.append(countdownList[c])
        }
        var list = Logic.listRows(cache.items, cache.calendars, events, now, lang, showBackground)
        counts = Logic.groupCounts(list)
        var visible = Logic.visibleRows(list, collapsed)
        var signature = JSON.stringify(visible)
        if (signature === shownSignature)
            return
        shownSignature = signature
        shown = visible
        rows.clear()
        for (var i = 0; i < visible.length; i++)
            rows.append(visible[i])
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
        if (cache.items[id])
            putItem(Logic.editedItem(cache.items[id], form, new Date()))
    }

    function deleteItem(id) {
        if (cache.items[id])
            putItem(Logic.deletedVersion(cache.items[id], new Date()))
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
        if (cache.countdowns[id])
            putCountdown(Logic.deletedVersion(cache.countdowns[id], new Date()))
    }

    function complete(id) {
        var item = cache.items[id]
        if (!item)
            return
        outbox = Logic.applyLocal(cache, outbox, Logic.doneVersion(item, new Date()))
        save("cache", cache)
        save("outbox", outbox)
        notice = ""
        // The row goes a moment later, so the tick can be seen
        tickDelay.restart()
    }

    Timer {
        id: tickDelay
        interval: 300
        onTriggered: {
            store.rebuild()
            store.refresh()
        }
    }

    // ── talking to the server ────────────────────────────────

    function request(method, path, body, done, failed) {
        var xhr = new XMLHttpRequest()
        var entry = { xhr: xhr, started: Date.now(), finished: false }
        entry.finish = function (ok, value) {
            if (entry.finished)
                return
            entry.finished = true
            inFlight = inFlight.filter(function (other) { return other !== entry })
            if (ok)
                done(value)
            else
                failed(value)
        }
        xhr.onreadystatechange = function () {
            if (xhr.readyState !== XMLHttpRequest.DONE)
                return
            if (xhr.status === 0)
                return entry.finish(false, { status: 0, text: "" })
            if (xhr.status >= 300)
                return entry.finish(false, { status: xhr.status, text: String(xhr.responseText).trim().slice(0, 200) })
            try {
                entry.finish(true, JSON.parse(xhr.responseText))
            } catch (e) {
                entry.finish(false, { status: xhr.status, text: "invalid JSON" })
            }
        }
        xhr.open(method, serverUrl.replace(/\/+$/, "") + path)
        xhr.setRequestHeader("Authorization", "Bearer " + token)
        inFlight = inFlight.concat([entry])
        if (body === undefined) {
            xhr.send()
        } else {
            xhr.setRequestHeader("Content-Type", "application/json")
            xhr.send(JSON.stringify(body))
        }
    }

    // Gives up on a request the server doesn't answer within 15 s
    Timer {
        interval: 1000
        repeat: true
        running: store.inFlight.length > 0
        onTriggered: {
            var now = Date.now()
            store.inFlight.forEach(function (entry) {
                if (now - entry.started > 15000) {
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
        sendOutbox(pull, fail)
    }

    function pull() {
        // Once after an update that kept more than before (the countdowns): everything from 0
        var since = Logic.sinceOf(cache)
        request("GET", "/api/v1/sync?since=" + since, undefined, function (changes) {
            if (Logic.mustRestart(cache, since, changes)) {
                // Restored from a backup or an older copy: download everything again
                cache = Logic.restart(outbox, countdownOutbox)
                pull()
                return
            }
            cache = Logic.mergeChanges(cache, changes, outbox, countdownOutbox)
            save("cache", cache)
            offline = false
            error = ""
            lastUpdate = Qt.formatTime(new Date(), "H:mm")
            var kept = Logic.keptEvents(cache.calendars, events)
            if (Object.keys(kept).length !== Object.keys(events).length) {
                events = kept
                save("events", events)
            }
            fetchEvents(Logic.calendarsToFetch(cache.calendars, events), 0)
        }, fail)
    }

    // The events of the calendars that changed, one calendar after another. One that
    // fails is tried again with the next sync (its events_rev still differs).
    function fetchEvents(ids, index) {
        if (index >= ids.length)
            return finishRefresh()
        request("GET", "/api/v1/calendars/" + encodeURIComponent(ids[index]) + "/events", undefined, function (answer) {
            var next = {}
            for (var key in events)
                next[key] = events[key]
            next[ids[index]] = { events_rev: answer.events_rev, events: answer.events || [] }
            events = next
            save("events", events)
            fetchEvents(ids, index + 1)
        }, function (problem) {
            if (problem.status === 0)
                return finishRefresh()
            console.warn("CheckThat: downloading the events of a calendar failed: " + problem.status)
            fetchEvents(ids, index + 1)
        })
    }

    // ── background calendars ─────────────────────────────────

    // The read-only detail of a background event, or null when it is gone
    function eventDetail(key) {
        return Logic.eventDetail(cache.calendars, events, key, lang)
    }

    // Hidden everywhere: a setting kept on the server
    function hideCalendar(id) {
        if (!cache.calendars[id])
            return
        request("POST", "/api/v1/calendars/" + encodeURIComponent(id), { hidden: true }, function (calendar) {
            if (calendar && calendar.id === id)
                cache.calendars[id] = calendar
            else
                cache.calendars[id].hidden = true
            save("cache", cache)
            shownSignature = ""
            rebuild()
        }, function (problem) {
            notice = Logic.t(lang, "hide_failed", { error: problem.status === 0 ? Logic.t(lang, "offline")
                                                    : problem.status + (problem.text ? " " + problem.text : "") })
            noticeTimer.restart()
        })
    }

    function fail(problem) {
        if (problem.status === 0) {
            offline = true
        } else {
            offline = false
            error = Logic.t(lang, "error", { error: problem.status + (problem.text ? " " + problem.text : "") })
        }
        finishRefresh()
    }

    function finishRefresh() {
        busy = false
        rebuild()
        if (again) {
            again = false
            refresh()
        }
    }

    function sent(items, countdowns) {
        outbox = Logic.afterSent(outbox, items)
        countdownOutbox = Logic.afterSent(countdownOutbox, countdowns)
        save("outbox", outbox)
        save("countdownOutbox", countdownOutbox)
    }

    // Items and countdowns go up together, in one batch
    function sendOutbox(done, failed) {
        if (outbox.length === 0 && countdownOutbox.length === 0)
            return done()
        var items = outbox.slice()
        var countdowns = countdownOutbox.slice()
        request("POST", "/api/v1/sync", Logic.uploadBody(items, countdowns), function () {
            sent(items, countdowns)
            done()
        }, function (problem) {
            if (problem.status !== 422)
                return failed(problem)
            // One the server refuses stops the whole batch: send them one by one
            var each = items.map(function (item) { return { kind: "items", record: item } })
                .concat(countdowns.map(function (cd) { return { kind: "countdowns", record: cd } }))
            sendEach(each, 0, [], done, failed)
        })
    }

    function sendEach(list, index, refused, done, failed) {
        if (index >= list.length) {
            sent(list.filter(function (e) { return e.kind === "items" }).map(function (e) { return e.record }),
                 list.filter(function (e) { return e.kind === "countdowns" }).map(function (e) { return e.record }))
            refused.forEach(function (e) {
                // Never on the server, and never will be: take it off the list too
                var kept = cache[e.kind][e.record.id]
                if (kept && kept.rev === undefined)
                    delete cache[e.kind][e.record.id]
            })
            save("cache", cache)
            notice = Logic.t(lang, "refused", { title: refused.map(function (e) { return e.record.title || e.record.name }).join(", ") })
            noticeTimer.restart()
            return done()
        }
        var entry = list[index]
        var body = entry.kind === "items" ? Logic.uploadBody([entry.record], []) : Logic.uploadBody([], [entry.record])
        request("POST", "/api/v1/sync", body, function () {
            sendEach(list, index + 1, refused, done, failed)
        }, function (problem) {
            if (problem.status !== 422)
                return failed(problem)
            sendEach(list, index + 1, refused.concat([entry]), done, failed)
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
    onShowBackgroundChanged: rebuild()
    onLangChanged: {
        shownSignature = ""
        countdownSignature = ""
        rebuild()
    }
    Component.onCompleted: reload()
}
