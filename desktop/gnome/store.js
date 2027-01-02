// The local copy of the items, kept in step with the server: the same rules as the
// Plasma widget's Store.qml, around the same logic.js.
//
// Every change made here (a new item, a ticked one) shows at once and waits in an
// outbox until the server has it, so the extension works offline too. Once a minute
// the outbox goes up and the server's changes since the last sync come down
// (GET /api/v1/sync?since=<rev>). Copy and outbox live in one JSON file per server
// address in ~/.local/share/checkthat/data/, written atomically (a temporary file,
// then renamed).
//
// Nothing here needs GNOME Shell (only GLib, Gio and Soup), so the tests run it under
// plain gjs against a real server.

import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Soup from 'gi://Soup?version=3.0';

import * as Logic from './logic.js';

const TIMEOUT = 15;          // seconds before a request counts as unanswered
const SLOW_TIMEOUT = 45;     // the same where the server itself downloads a calendar
const INTERVAL = 60;         // seconds between syncs
const NOTICE_TIME = 10;      // seconds a notice stays
const UNDO_TIME = 6000;      // ms a deleted item can be taken back

export function defaultDataDir() {
    return GLib.build_filenamev([GLib.get_user_data_dir(), 'checkthat', 'data']);
}

export class Store {
    // dataDir: where the local copies live; now: a clock (the tests pass their own)
    constructor({dataDir = defaultDataDir(), lang = 'en', zone = Logic.systemZone()} = {}) {
        this.dataDir = dataDir;
        this.lang = lang;
        // How far ahead the tasks, their background events and the calendar's ones show (Logic.ranges)
        this.ranges = {tasks: 'all', background: 'week', calendar: 'all'};
        this.zone = zone;
        this.serverUrl = '';
        this.token = '';

        this.cache = Logic.upgradeCache(null);
        this.outbox = [];
        this.countdownOutbox = [];
        this.events = {};          // calendar id → {events_rev, events}
        this.collapsed = {};       // group → true when folded away
        this.busy = false;
        this.again = false;
        this.finished = 0;         // how many syncs have ended, well or not
        this.refused = '';         // what the server refused in the last one
        this.onSync = null;        // the view's, called when a sync starts or ends
        this.offline = false;
        this.error = '';
        this.notice = '';
        this.lastSync = null;      // a Date
        this.undo = null;          // {kind, before, after, text}: the deletion the bar offers to take back
        this.ticks = [];           // what was ticked off and its row still shows it (Logic.tickOff)
        this.onUndo = null;        // the view's, called when that changes
        this.counts = {overdue: 0, today: 0, tomorrow: 0, week: 0, later: 0, nodate: 0};
        this.countdownsToday = 0;
        this.rows = [];            // what the task list shows (Logic.visibleRows)
        this.countdownList = [];   // Logic.countdownRows

        this._listeners = [];
        this._sources = new Set();
        this._cancellables = new Set();
        this._round = 0;  // see reload()
        this._destroyed = false;
        this._session = new Soup.Session({timeout: TIMEOUT});
        this._every(INTERVAL, () => this.configured ? this.refresh() : this.rebuild());
    }

    // ── what the view reads ─────────────────────────────────────

    get configured() {
        return this.serverUrl !== '' && this.token !== '';
    }

    get waitingCount() {
        return this.outbox.length + this.countdownOutbox.length;
    }

    // The panel badge: overdue and today's tasks, and today's countdowns
    get dueCount() {
        return this.counts.overdue + this.counts.today + this.countdownsToday;
    }

    get summary() {
        return Logic.summary(this.counts, this.lang);
    }

    get statusText() {
        if (this.notice)
            return this.notice;
        if (this.refused)
            return this.refused;
        if (this.offline)
            return Logic.t(this.lang, 'offline') + (this.waitingCount ? ` · ${Logic.t(this.lang, 'waiting', {n: this.waitingCount})}` : '');
        return this.error;
    }

    // The last sync didn't go well: the logo is crossed out
    get problem() {
        return this.offline || this.error !== '' || this.refused !== '';
    }

    // The state of the sync, beside 'Synchronizovat' on the logo
    get syncText() {
        if (this.refused && !this.busy)
            return this.refused;
        return Logic.syncText({configured: this.configured, busy: this.busy, offline: this.offline, error: this.error,
            waiting: this.waitingCount, lastSync: this.lastSync}, new Date(), this.lang);
    }

    // fn() after anything shown changed; returns an id for disconnect()
    connect(fn) {
        this._listeners.push(fn);
        return this._listeners.length;
    }

    disconnect(id) {
        this._listeners[id - 1] = null;
    }

    _changed() {
        for (const fn of this._listeners) {
            if (fn)
                fn();
        }
    }

    // ── settings ────────────────────────────────────────────────

    configure(serverUrl, token) {
        serverUrl = String(serverUrl || '').trim();
        token = String(token || '').trim();
        const moved = serverUrl !== this.serverUrl;
        this.serverUrl = serverUrl;
        this.token = token;
        if (moved)
            this.reload();
        else
            this.refresh();
    }

    setLang(lang) {
        if (lang === this.lang)
            return;
        this.lang = lang;
        this.rebuild(true);
    }

    setRanges(ranges) {
        this.ranges = ranges;
        this.rebuild(true);
    }

    // ── storage ────────────────────────────────────────────────

    _file() {
        const name = GLib.compute_checksum_for_string(GLib.ChecksumType.SHA256, this.serverUrl, -1).slice(0, 16);
        return GLib.build_filenamev([this.dataDir, `${name}.json`]);
    }

    _load() {
        if (!this.serverUrl)
            return {};
        try {
            const [ok, bytes] = GLib.file_get_contents(this._file());
            const saved = ok ? JSON.parse(new TextDecoder().decode(bytes)) : {};
            return saved && saved.server === this.serverUrl ? saved : {};
        } catch (e) {
            if (!(e instanceof GLib.Error && e.matches(GLib.FileError, GLib.FileError.NOENT)))
                console.warn(`CheckThat: reading the local copy failed: ${e.message}`);
            return {};
        }
    }

    save() {
        if (!this.serverUrl || this._destroyed)
            return;
        const data = JSON.stringify({
            server: this.serverUrl, cache: this.cache, outbox: this.outbox,
            countdownOutbox: this.countdownOutbox, events: this.events, collapsed: this.collapsed,
        });
        try {
            GLib.mkdir_with_parents(this.dataDir, 0o700);
            // A temporary file next to it, then renamed: never half written
            GLib.file_set_contents_full(this._file(), data, GLib.FileSetContentsFlags.CONSISTENT, 0o600);
        } catch (e) {
            console.warn(`CheckThat: saving the local copy failed: ${e.message}`);
        }
    }

    reload() {
        // A sync still running talks to the old server: its answers are dropped (_round) and
        // its requests cancelled, so they can't reach the new server's copy
        this._round++;
        for (const cancellable of this._cancellables)
            cancellable.cancel();
        this._cancellables.clear();
        this.busy = false;
        this.again = false;
        const saved = this._load();
        this.cache = Logic.upgradeCache(saved.cache || null);
        this.outbox = saved.outbox || [];
        this.countdownOutbox = saved.countdownOutbox || [];
        this.events = saved.events || {};
        this.collapsed = saved.collapsed || {};
        this.offline = false;
        this.error = '';
        this.refused = '';
        this.lastSync = null;
        this.ticks = [];
        this._stopTickDelay();
        this._dropUndo();
        this.rebuild(true);
        this.refresh();
    }

    // ── the lists ───────────────────────────────────────────────

    rebuild(force = false) {
        if (this._destroyed)
            return;
        const now = new Date();
        const countdownList = Logic.countdownRows(this.cache.countdowns, now, this.lang);
        this.countdownsToday = countdownList.filter(row => row.days === 0).length;
        const list = Logic.listRows(this.cache.items, this.cache.calendars, this.events, now, this.lang, this.ranges.tasks, this.ranges.background,
            this.ticks);
        this.counts = Logic.groupCounts(list);
        const rows = Logic.visibleRows(list, this.collapsed);
        const signature = JSON.stringify([rows, countdownList, this.counts, this.statusText, this.syncText, this.configured,
            this.calendarContent?.()]);
        if (!force && signature === this._signature)
            return;
        this._signature = signature;
        this.rows = rows;
        this.countdownList = countdownList;
        this._changed();
    }

    // The calendar: a week's bars and a day's rows (calendarContent(), from the view, says what
    // of it is shown, so that rebuild() knows when it changed)
    weekBars(monday) {
        return Logic.weekBars(this.cache.items, this.cache.calendars, this.events, monday, new Date(), this.lang, this.ranges.calendar);
    }

    dayRows(day) {
        return Logic.dayRows(this.cache.items, this.cache.calendars, this.events, day, new Date(), this.lang, this.ranges.calendar, this.ticks);
    }

    toggleGroup(group) {
        this.collapsed = Object.assign({}, this.collapsed, {[group]: !this.collapsed[group]});
        this.save();
        this.rebuild();
    }

    // ── changes made here ────────────────────────────────────────

    _put(item, kind) {
        if (kind === 'countdowns')
            this.countdownOutbox = Logic.applyLocal(this.cache, this.countdownOutbox, item, 'countdowns');
        else
            this.outbox = Logic.applyLocal(this.cache, this.outbox, item);
        this.save();
        this.notice = '';
    }

    add(fields) {
        if (!fields.tz)
            fields.tz = this.zone;
        const item = Logic.newItem(fields, new Date());
        this._put(item);
        this.rebuild();
        this.refresh();
        return item.id;
    }

    editItem(id, form) {
        if (!this.cache.items[id])
            return;
        this._forgetTicks(id);
        this._put(Logic.editedItem(this.cache.items[id], form, new Date()));
        this.rebuild();
        this.refresh();
    }

    deleteItem(id) {
        const item = this.cache.items[id];
        if (!item)
            return;
        this._forgetTicks(id);
        this._put(Logic.deletedVersion(item, new Date()));
        this._offerUndo('items', item);
        this.rebuild();
        this.refresh();
    }

    // Ticked off. The row stays, ticked, until dropTicks(). later: what is shown changes only once the
    // tick is drawn (an open day puts it among the finished ones). False when there is nothing to tick
    complete(id, later = false) {
        const item = this.cache.items[id];
        if (!item || item.done_at)
            return false;
        const done = Logic.doneVersion(item, new Date());
        this.ticks = Logic.tickOff(this.ticks, item, done);
        this._put(done);
        this._stopTickDelay();
        const show = () => {
            this._tickSource = null;
            this.rebuild();
            this.refresh();
        };
        if (later)
            this._tickSource = this._later(Logic.TICK_LENGTH, show);
        else
            show();
        return true;
    }

    // The tick of a row taken off: the item as it was before it, unless something else changed it since;
    // one that is ticked off for longer (in the calendar) is open again. Gives the rows it was true for
    untick(key, id) {
        const back = Logic.tickBack(this.ticks, key);
        const current = this.cache.items[id];
        this._stopTickDelay();
        this.ticks = back.ticks;
        if (back.before && Logic.canUndo(current, back.after))
            this._put(Logic.undoneVersion(back.before, back.after, new Date()));
        else if (current?.done_at)
            this._put(Logic.reopenedVersion(current, new Date()));
        this.rebuild();
        this.refresh();
        return back.keys;
    }

    // The ticked rows with these keys have left, or all of them
    dropTicks(keys = null) {
        if (this.ticks.length === 0)
            return;
        this.ticks = keys ? this.ticks.filter(tick => !keys.includes(tick.key)) : [];
        this.rebuild();
    }

    _forgetTicks(id) {
        this.ticks = this.ticks.filter(tick => tick.before.id !== id);
    }

    _stopTickDelay() {
        if (this._tickSource)
            this._remove(this._tickSource);
        this._tickSource = null;
    }

    // From the countdown page; false when it lacks a name or a date
    addCountdown(form) {
        const fields = Logic.countdownFields(form, null);
        if (!fields)
            return false;
        this._put(Logic.newCountdown(fields, new Date()), 'countdowns');
        this.rebuild();
        this.refresh();
        return true;
    }

    editCountdown(id, form) {
        const cd = this.cache.countdowns[id];
        const fields = cd ? Logic.countdownFields(form, cd) : null;
        if (!fields)
            return false;
        this._put(Logic.editedCountdown(cd, fields, new Date()), 'countdowns');
        this.rebuild();
        this.refresh();
        return true;
    }

    deleteCountdown(id) {
        const cd = this.cache.countdowns[id];
        if (!cd)
            return;
        this._put(Logic.deletedVersion(cd, new Date()), 'countdowns');
        this._offerUndo('countdowns', cd);
        this.rebuild();
        this.refresh();
    }

    // ── taking a change back ─────────────────────────────────────

    // A deletion, for six seconds or until the next one
    _offerUndo(kind, before) {
        const after = this.cache[kind][before.id];
        this._dropUndo();
        this.undo = {kind, before, after, text: Logic.undoLabel(before, this.lang)};
        this._undoSource = this._later(UNDO_TIME, () => {
            this._undoSource = null;
            this._dropUndo();
        });
        this.onUndo?.();
    }

    _dropUndo() {
        this.undo = null;
        if (this._undoSource)
            this._remove(this._undoSource);
        this._undoSource = null;
        this.onUndo?.();
    }

    // The record as it was before; not when something else changed it since
    takeBack() {
        const undo = this.undo;
        if (!undo)
            return;
        this._dropUndo();
        const current = this.cache[undo.kind][undo.before.id];
        if (Logic.canUndo(current, undo.after))
            this._put(Logic.undoneVersion(undo.before, undo.after, new Date()), undo.kind);
        this.rebuild(true);
        this.refresh();
    }

    // ── background calendars ────────────────────────────────────

    // The read-only detail of a background event, or null when it is gone
    eventDetail(key) {
        return Logic.eventDetail(this.cache.calendars, this.events, key, this.lang);
    }

    // Hidden everywhere, from an event's detail: the same as its switch turned off
    hideCalendar(id) {
        this.setCalendarShown(id, false, problem => {
            if (problem)
                this.notify(Logic.t(this.lang, 'hide_failed', {error: Logic.calendarProblem(problem, this.lang).text}));
        });
    }

    // Changes on the server; done(problem) with null when it went well
    _sendCalendar(method, path, body, done, type) {
        this.request(method, `/api/v1/calendars${path}`, body, answer => {
            for (const calendar of answer.calendars ?? [answer]) {
                if (calendar.deleted_at)
                    delete this.cache.calendars[calendar.id];
                else
                    this.cache.calendars[calendar.id] = calendar;
            }
            this.save();
            this.rebuild(true);
            done(null);
            this.refresh();  // (its events)
        }, problem => {
            done(problem);
            if (problem.status === 0)
                this.refresh();  // (the server may have taken it all the same)
        }, {type, slow: true});
    }

    addCalendar(form, file, done) {
        const fields = Logic.newCalendarFields(form);
        if (form.fromFile) {
            const query = Object.entries(fields).map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join('&');
            this._sendCalendar('POST', `?${query}`, file, done, 'text/calendar; charset=utf-8');
        } else {
            this._sendCalendar('POST', '', fields, done);
        }
    }

    changeCalendar(id, changes, done) {
        this._sendCalendar('POST', `/${encodeURIComponent(id)}`, changes, done);
    }

    setCalendarShown(id, shown, done) {
        this.changeCalendar(id, {hidden: !shown}, done);
    }

    uploadCalendar(id, file, done) {
        this._sendCalendar('PUT', `/${encodeURIComponent(id)}/file`, file, done, 'text/calendar; charset=utf-8');
    }

    refreshCalendar(id, done) {
        this._sendCalendar('POST', `/${encodeURIComponent(id)}/refresh`, {}, done);
    }

    deleteCalendar(id, done) {
        this._sendCalendar('DELETE', `/${encodeURIComponent(id)}`, undefined, done);
    }

    // Shown at once; back in the old order when the server doesn't take it
    orderCalendars(ids, done) {
        const before = Logic.managedCalendars(this.cache.calendars).map(calendar => calendar.id);
        const order = to => {
            this.cache.calendars = Logic.withOrder(this.cache.calendars, to);
            this.save();
            this.rebuild(true);
        };
        order(ids);
        this._sendCalendar('PUT', '/order', {ids}, problem => {
            // Not over a newer order
            if (problem && Logic.managedCalendars(this.cache.calendars).map(calendar => calendar.id).join() === ids.join())
                order(before);
            done(problem);
        });
    }

    // ── talking to the server ───────────────────────────────────

    // type: the body is a file's text of that type; slow: the server may take longer
    request(method, path, body, done, failed, {type = '', slow = false} = {}) {
        let message = null;
        try {
            GLib.Uri.parse(this.serverUrl, GLib.UriFlags.NONE);
            message = Soup.Message.new(method, this.serverUrl.replace(/\/+$/, '') + path);
        } catch (e) {
            message = null;
        }
        if (!message) {
            failed({status: 0, text: ''});
            return;
        }
        message.request_headers.append('Authorization', `Bearer ${this.token}`);
        if (body !== undefined) {
            const bytes = new TextEncoder().encode(type ? body : JSON.stringify(body));
            message.set_request_body_from_bytes(type || 'application/json', new GLib.Bytes(bytes));
        }
        const cancellable = new Gio.Cancellable();
        this._cancellables.add(cancellable);
        const round = this._round;
        if (slow)
            this._slowSession ??= new Soup.Session({timeout: SLOW_TIMEOUT});
        (slow ? this._slowSession : this._session).send_and_read_async(message, GLib.PRIORITY_DEFAULT, cancellable, (session, result) => {
            this._cancellables.delete(cancellable);
            if (this._destroyed)
                return;
            if (round !== this._round) {
                if (slow)
                    failed({status: 0, text: ''});  // (a form waits for it)
                return;
            }
            let bytes;
            try {
                bytes = session.send_and_read_finish(result);
            } catch (e) {
                failed({status: 0, text: ''});
                return;
            }
            const status = message.get_status();
            const data = bytes.get_data();
            const text = data ? new TextDecoder().decode(data) : '';
            if (status >= 300) {
                failed({status, text: text.trim().slice(0, 200), code: Logic.problemCode(text)});
                return;
            }
            let value;
            try {
                value = JSON.parse(text);
            } catch (e) {
                failed({status, text: 'invalid JSON'});
                return;
            }
            // An answer the rules choke on ends the sync as an error, not with it stuck busy
            try {
                done(value);
            } catch (e) {
                console.warn(`CheckThat: ${e}`);
                failed({status, text: String(e).slice(0, 200)});
            }
        });
    }

    refresh() {
        if (!this.configured || this._destroyed)
            return;
        if (this.busy) {
            this.again = true;
            return;
        }
        this.busy = true;
        this.refused = '';
        this.onSync?.();
        Logic.syncWith(this);
    }

    // What Logic.syncWith needs from the store besides request()
    persist() {
        this.save();
    }

    synced(problem) {
        if (!problem) {
            this.offline = false;
            this.error = '';
            this.lastSync = new Date();
        } else if (problem.status === 0) {
            this.offline = true;
        } else {
            this.offline = false;
            this.error = Logic.t(this.lang, 'error', {error: problem.status + (problem.text ? ` ${problem.text}` : '')});
        }
        if (this.again && this.configured) {
            this.again = false;
            this.rebuild();
            Logic.syncWith(this);
            return;
        }
        this.again = false;
        this.finished++;
        this.busy = false;
        this.rebuild();
        this.onSync?.();
        if (this._idle) {
            const idle = this._idle;
            this._idle = null;
            idle();
        }
    }

    // fn() once nothing is on its way
    whenIdle(fn) {
        if (!this.busy)
            fn();
        else
            this._idle = fn;
    }

    notify(text) {
        this.notice = text;
        this.rebuild(true);
        if (this._noticeSource)
            this._remove(this._noticeSource);
        this._noticeSource = this._later(NOTICE_TIME * 1000, () => {
            this._noticeSource = null;
            this.notice = '';
            this.rebuild(true);
        });
    }

    // ── timers ──────────────────────────────────────────────────

    _later(ms, fn) {
        const id = GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
            this._sources.delete(id);
            fn();
            return GLib.SOURCE_REMOVE;
        });
        this._sources.add(id);
        return id;
    }

    _every(seconds, fn) {
        const id = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, seconds, () => {
            fn();
            return GLib.SOURCE_CONTINUE;
        });
        this._sources.add(id);
    }

    _remove(id) {
        if (this._sources.delete(id))
            GLib.source_remove(id);
    }

    destroy() {
        this._destroyed = true;
        for (const id of this._sources)
            GLib.source_remove(id);
        this._sources.clear();
        for (const cancellable of this._cancellables)
            cancellable.cancel();
        this._cancellables.clear();
        this._session.abort();
        this._slowSession?.abort();
        this._listeners = [];
    }
}
