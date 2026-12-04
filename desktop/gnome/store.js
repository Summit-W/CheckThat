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
const INTERVAL = 60;         // seconds between syncs
const TICK_DELAY = 300;      // ms a ticked row stays, so the tick can be seen
const NOTICE_TIME = 10;      // seconds a notice stays

export function defaultDataDir() {
    return GLib.build_filenamev([GLib.get_user_data_dir(), 'checkthat', 'data']);
}

export class Store {
    // dataDir: where the local copies live; now: a clock (the tests pass their own)
    constructor({dataDir = defaultDataDir(), lang = 'en', showBackground = true, zone = Logic.systemZone()} = {}) {
        this.dataDir = dataDir;
        this.lang = lang;
        this.showBackground = showBackground;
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
        this.offline = false;
        this.error = '';
        this.notice = '';
        this.lastUpdate = '';
        this.counts = {overdue: 0, today: 0, tomorrow: 0, week: 0, later: 0, nodate: 0};
        this.countdownsToday = 0;
        this.rows = [];            // what the task list shows (Logic.visibleRows)
        this.countdownList = [];   // Logic.countdownRows

        this._listeners = [];
        this._sources = new Set();
        this._cancellables = new Set();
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
        if (this.offline)
            return Logic.t(this.lang, 'offline') + (this.waitingCount ? ` · ${Logic.t(this.lang, 'waiting', {n: this.waitingCount})}` : '');
        return this.error;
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

    setShowBackground(show) {
        if (show === this.showBackground)
            return;
        this.showBackground = show;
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
        const saved = this._load();
        this.cache = Logic.upgradeCache(saved.cache || null);
        this.outbox = saved.outbox || [];
        this.countdownOutbox = saved.countdownOutbox || [];
        this.events = saved.events || {};
        this.collapsed = saved.collapsed || {};
        this.offline = false;
        this.error = '';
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
        const list = Logic.listRows(this.cache.items, this.cache.calendars, this.events, now, this.lang, this.showBackground);
        this.counts = Logic.groupCounts(list);
        const rows = Logic.visibleRows(list, this.collapsed);
        const signature = JSON.stringify([rows, countdownList, this.counts, this.statusText, this.lastUpdate, this.configured]);
        if (!force && signature === this._signature)
            return;
        this._signature = signature;
        this.rows = rows;
        this.countdownList = countdownList;
        this._changed();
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
        this._put(Logic.editedItem(this.cache.items[id], form, new Date()));
        this.rebuild();
        this.refresh();
    }

    deleteItem(id) {
        if (!this.cache.items[id])
            return;
        this._put(Logic.deletedVersion(this.cache.items[id], new Date()));
        this.rebuild();
        this.refresh();
    }

    complete(id) {
        const item = this.cache.items[id];
        if (!item)
            return;
        this._put(Logic.doneVersion(item, new Date()));
        // The row goes a moment later, so the tick can be seen
        this._later(TICK_DELAY, () => {
            this.rebuild();
            this.refresh();
        });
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
        if (!this.cache.countdowns[id])
            return;
        this._put(Logic.deletedVersion(this.cache.countdowns[id], new Date()), 'countdowns');
        this.rebuild();
        this.refresh();
    }

    // ── background calendars ────────────────────────────────────

    // The read-only detail of a background event, or null when it is gone
    eventDetail(key) {
        return Logic.eventDetail(this.cache.calendars, this.events, key, this.lang);
    }

    // Hidden everywhere: a setting kept on the server
    hideCalendar(id) {
        if (!this.cache.calendars[id])
            return;
        this._request('POST', `/api/v1/calendars/${encodeURIComponent(id)}`, {hidden: true}, calendar => {
            if (calendar && calendar.id === id)
                this.cache.calendars[id] = calendar;
            else
                this.cache.calendars[id].hidden = true;
            this.save();
            this.rebuild(true);
        }, problem => {
            this._notify(Logic.t(this.lang, 'hide_failed', {
                error: problem.status === 0 ? Logic.t(this.lang, 'offline') : problem.status + (problem.text ? ` ${problem.text}` : ''),
            }));
        });
    }

    // ── talking to the server ───────────────────────────────────

    _request(method, path, body, done, failed) {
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
            const bytes = new TextEncoder().encode(JSON.stringify(body));
            message.set_request_body_from_bytes('application/json', new GLib.Bytes(bytes));
        }
        const cancellable = new Gio.Cancellable();
        this._cancellables.add(cancellable);
        this._session.send_and_read_async(message, GLib.PRIORITY_DEFAULT, cancellable, (session, result) => {
            this._cancellables.delete(cancellable);
            if (this._destroyed)
                return;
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
                failed({status, text: text.trim().slice(0, 200)});
                return;
            }
            let value;
            try {
                value = JSON.parse(text);
            } catch (e) {
                failed({status, text: 'invalid JSON'});
                return;
            }
            done(value);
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
        this._sendOutbox(() => this._pull(), problem => this._fail(problem));
    }

    _pull() {
        // Once after an update that kept more than before: everything from 0
        const since = Logic.sinceOf(this.cache);
        this._request('GET', `/api/v1/sync?since=${since}`, undefined, changes => {
            if (Logic.mustRestart(this.cache, since, changes)) {
                // Restored from a backup or an older copy: download everything again
                this.cache = Logic.restart(this.outbox, this.countdownOutbox);
                this._pull();
                return;
            }
            this.cache = Logic.mergeChanges(this.cache, changes, this.outbox, this.countdownOutbox);
            this.offline = false;
            this.error = '';
            this.lastUpdate = Logic.clockOf(new Date());
            const kept = Logic.keptEvents(this.cache.calendars, this.events);
            if (Object.keys(kept).length !== Object.keys(this.events).length)
                this.events = kept;
            this.save();
            this._fetchEvents(Logic.calendarsToFetch(this.cache.calendars, this.events), 0);
        }, problem => this._fail(problem));
    }

    // The events of the calendars that changed, one calendar after another. One that
    // fails is tried again with the next sync (its events_rev still differs).
    _fetchEvents(ids, index) {
        if (index >= ids.length) {
            this._finish();
            return;
        }
        const id = ids[index];
        this._request('GET', `/api/v1/calendars/${encodeURIComponent(id)}/events`, undefined, answer => {
            this.events = Object.assign({}, this.events, {[id]: {events_rev: answer.events_rev, events: answer.events || []}});
            this.save();
            this._fetchEvents(ids, index + 1);
        }, problem => {
            if (problem.status === 0) {
                this._finish();
                return;
            }
            console.warn(`CheckThat: downloading the events of a calendar failed: ${problem.status}`);
            this._fetchEvents(ids, index + 1);
        });
    }

    _fail(problem) {
        if (problem.status === 0) {
            this.offline = true;
        } else {
            this.offline = false;
            this.error = Logic.t(this.lang, 'error', {error: problem.status + (problem.text ? ` ${problem.text}` : '')});
        }
        this._finish();
    }

    _finish() {
        this.busy = false;
        this.rebuild();
        if (this.again) {
            this.again = false;
            this.refresh();
        }
        if (!this.busy && this._idle) {
            const idle = this._idle;
            this._idle = null;
            idle();
        }
    }

    // For the tests: fn() once nothing is on its way
    whenIdle(fn) {
        if (!this.busy)
            fn();
        else
            this._idle = fn;
    }

    _sent(items, countdowns) {
        this.outbox = Logic.afterSent(this.outbox, items);
        this.countdownOutbox = Logic.afterSent(this.countdownOutbox, countdowns);
        this.save();
    }

    // Items and countdowns go up together, in one batch
    _sendOutbox(done, failed) {
        if (this.outbox.length === 0 && this.countdownOutbox.length === 0) {
            done();
            return;
        }
        const items = this.outbox.slice();
        const countdowns = this.countdownOutbox.slice();
        this._request('POST', '/api/v1/sync', Logic.uploadBody(items, countdowns), () => {
            this._sent(items, countdowns);
            done();
        }, problem => {
            if (problem.status !== 422) {
                failed(problem);
                return;
            }
            // One the server refuses stops the whole batch: send them one by one
            const each = items.map(record => ({kind: 'items', record}))
                .concat(countdowns.map(record => ({kind: 'countdowns', record})));
            this._sendEach(each, 0, [], done, failed);
        });
    }

    _sendEach(list, index, refused, done, failed) {
        if (index >= list.length) {
            this._sent(list.filter(e => e.kind === 'items').map(e => e.record),
                list.filter(e => e.kind === 'countdowns').map(e => e.record));
            for (const e of refused) {
                // Never on the server, and never will be: take it off the list too
                const kept = this.cache[e.kind][e.record.id];
                if (kept && kept.rev === undefined)
                    delete this.cache[e.kind][e.record.id];
            }
            this.save();
            this._notify(Logic.t(this.lang, 'refused', {title: refused.map(e => e.record.title || e.record.name).join(', ')}));
            done();
            return;
        }
        const entry = list[index];
        const body = entry.kind === 'items' ? Logic.uploadBody([entry.record], []) : Logic.uploadBody([], [entry.record]);
        this._request('POST', '/api/v1/sync', body, () => {
            this._sendEach(list, index + 1, refused, done, failed);
        }, problem => {
            if (problem.status !== 422) {
                failed(problem);
                return;
            }
            this._sendEach(list, index + 1, refused.concat([entry]), done, failed);
        });
    }

    _notify(text) {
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
        this._listeners = [];
    }
}
