// What the top bar's menu shows, laid out as on the agreed design (variant C): a
// Agenda / Calendar / Countdowns switch, the logo (it syncs) and the settings, the add field with its calendar, the rows
// by group with check boxes, or the month. The form of a task or a countdown, a day of the
// calendar, an event's detail and the settings slide in as a page inside the menu, not as windows of their own.

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';

import {WeeksView} from './calendar.js';
import {calendarPage, calendarsPage, pickCalendarFile} from './calendars.js';
import * as Logic from './logic.js';
import {LogoButton} from './logo.js';
import {countdownPage, dayPage, eventPage, repeatPage, settingsPage, taskPage, visibilityPage} from './pages.js';
import {
    DIM_OPACITY, Look, Motion, RowList, ScrollView, button, ease, fileIcon, foldArrow, hbox, icon, iconButton, label, rowButton, setHint, slide,
    spacer, turnArrow, vbox,
} from './parts.js';
import {Sheets} from './sheet.js';
import {StruckTitle, TickBox, Waiting} from './ticks.js';

const PAGES = ['tasks', 'calendar', 'countdowns'];  // from the left
// The settings of how far ahead each tab shows
const RANGE_KEYS = {tasks: 'task-range', background: 'background-range', calendar: 'calendar-range'};

export class View {
    // store: the Store; settings: the extension's Gio.Settings; dir: the extension's folder;
    // openPreferences(): the settings window
    constructor(store, settings, dir, openPreferences) {
        this.store = store;
        this.settings = settings;
        this.dir = dir;
        this.openPreferences = openPreferences;
        this.lang = store.lang;

        this.actor = new St.Widget({
            layout_manager: new Clutter.BinLayout(), style_class: 'checkthat', clip_to_allocation: true, x_expand: true,
        });
        this._main = vbox({style_class: 'checkthat-main checkthat-frame', x_expand: true, y_expand: true});
        this.actor.add_child(this._main);
        this._full = null;   // the page of the settings open instead of the lists
        this._sheets = new Sheets(this.actor, this._main);
        this._day = '';      // the day open in the calendar
        this._dayText = '';  // what is typed in its field

        this._buildHeader();
        // The three pages lie over each other; two are seen only while they slide
        this._area = new St.Widget({layout_manager: new Clutter.BinLayout(), x_expand: true, y_expand: true, clip_to_allocation: true});
        this._main.add_child(this._area);
        this._buildAdd();
        this._tasks = this._listPage(this._taskAdd.box, this._hint);
        this._countdowns = this._listPage(this._countdownAdd.box);
        this._list = this._tasks.list.actor;
        this._waits = new Waiting(this._tasks.list, () => Logic.listed(store.rows), keys => this._quietly(() => store.dropTicks(keys)));
        this._month = new WeeksView(monday => store.weekBars(monday), day => this._openDay(day), () => this._toToday(),
            iconButton('', '', () => this._openCalendars(() => {
                this.back();
                this._month.focus();
            }), {child: this._calendarsIcon()}));
        this._pages = {tasks: this._tasks.actor, calendar: this._month.actor, countdowns: this._countdowns.actor};
        for (const page of Object.values(this._pages)) {
            page.hide();
            this._area.add_child(page);
        }
        // Over the end of the list for a few seconds: 'Smazáno: Nákup   Vrátit zpět'
        this._undo = this._undoBar();
        this._area.add_child(this._undo);
        this._status = label('', {style_class: 'checkthat-status', visible: false});
        this._status.clutter_text.line_wrap = true;
        this._status.clutter_text.ellipsize = 0;
        this._main.add_child(this._status);

        this._readRanges();
        store.onUndo = () => this._showUndo();
        store.calendarContent = () => this.page === 'calendar'
            ? [Logic.isoDay(new Date()), this._month.content(), this._day && store.dayRows(this._day)] : null;
        this._viewId = settings.connect('changed::view', () => this.update());
        this.update();
    }

    get page() {
        const view = this.settings.get_string('view');
        return ['calendar', 'countdowns'].includes(view) ? view : 'tasks';
    }

    // An add field with the list under it
    _listPage(...above) {
        const actor = vbox({style_class: 'checkthat-main', x_expand: true, y_expand: true});
        above.forEach(part => actor.add_child(part));
        const scroll = new ScrollView({
            style_class: 'checkthat-list', x_expand: true, y_expand: true,
            hscrollbar_policy: St.PolicyType.NEVER, vscrollbar_policy: St.PolicyType.AUTOMATIC, overlay_scrollbars: true,
        });
        const list = new RowList('checkthat-list-box', scroll);
        scroll.hold(list.actor);
        actor.add_child(scroll);
        return {actor, list};
    }

    // The page of the chosen tab comes from the side where its tab is; the list left behind is
    // emptied, so only one costs memory
    _showPage(name) {
        const last = this._shownPage;
        if (last === name)
            return;
        this._shownPage = name;
        this._closeDay();
        this._forgetTicks();
        if (!last) {
            this._pages[name].show();
            return;
        }
        const leave = page => {
            this._pages[page].hide();
            this._pages[page].translation_x = 0;
            if (page === 'calendar')
                this._month.stop();
            (page === 'tasks' ? this._tasks : page === 'countdowns' ? this._countdowns : null)?.list.clear();
        };
        for (const other of PAGES) {
            if (other !== name && other !== last && this._pages[other].visible) {
                this._pages[other].remove_all_transitions();
                leave(other);
            }
        }
        slide(this._area, this._pages[last], this._pages[name], Math.sign(PAGES.indexOf(name) - PAGES.indexOf(last)), () => leave(last));
    }

    // ── the heading: Agenda / Kalendář / Odpočty, the logo and the settings ──────────────────────

    _buildHeader() {
        const head = hbox({style_class: 'checkthat-head', x_expand: true});
        const pages = hbox({style_class: 'checkthat-switch', x_expand: true});
        this._tabs = {};
        for (const name of PAGES) {
            const tab = new St.Button({style_class: 'checkthat-tab', x_expand: true, can_focus: true, toggle_mode: false});
            tab.connect('clicked', () => {
                // (the calendar open already: back to today)
                if (name === 'calendar' && this._shownPage === name)
                    this._toToday();
                else
                    this.settings.set_string('view', name);
            });
            pages.add_child(tab);
            this._tabs[name] = tab;
            tab.connect('notify::allocation', () => this._placePill());
        }
        // The highlight of the chosen one, under them
        // (without x_expand the layout ignores where it should start and centres it)
        this._pill = new St.Widget({style_class: 'checkthat-pill', width: 0, x_expand: true,
            x_align: Clutter.ActorAlign.START, y_align: Clutter.ActorAlign.CENTER});
        const holder = new St.Widget({layout_manager: new Clutter.BinLayout(), x_expand: true});
        holder.add_child(this._pill);
        holder.add_child(pages);
        pages.connect('notify::width', () => this._refit());
        pages.connect('destroy', () => this._stopRefit());
        head.add_child(holder);
        this._logo = new LogoButton(this.store, () => this._showStatus());
        this.store.onSync = () => this._logo.step();
        head.add_child(this._logo.actor);
        this._gear = iconButton('', '', () => this._openSettings(), {
            style_class: 'checkthat-icon-button checkthat-more', child: fileIcon(this.dir, 'checkthat-settings-symbolic'),
        });
        head.add_child(this._gear);
        this._main.add_child(head);
    }

    _refit() {
        this._refitSource ||= GLib.idle_add(GLib.PRIORITY_DEFAULT, () => {
            this._refitSource = 0;
            this._fitTabs();
            return GLib.SOURCE_REMOVE;
        });
    }

    _stopRefit() {
        for (const source of [this._refitSource, this._pillSource]) {
            if (source)
                GLib.source_remove(source);
        }
        this._refitSource = this._pillSource = 0;
    }

    // The highlight goes to the chosen tab with the page (after the layout, which it follows)
    _placePill() {
        this._pillSource ||= GLib.idle_add(GLib.PRIORITY_DEFAULT, () => {
            this._pillSource = 0;
            const box = this._tabs[this.page].get_allocation_box();
            const width = box.x2 - box.x1;
            if (width > 0) {
                const moving = (this._pillPage && this._pillPage !== this.page) || this._pill.get_transition('translation-x');
                this._pillPage = this.page;
                ease(this._pill, {translation_x: box.x1, width}, moving && this._pill.mapped ? Motion.appear : 0);
            }
            return GLib.SOURCE_REMOVE;
        });
    }

    // Smaller gaps, then smaller letters where the names of the pages would not fit; with
    // letters enlarged in the system even more, the whole widget grows by what is missing
    _fitTabs() {
        const pages = this._tabs.tasks.get_parent();
        // (what it really got: 'width' of something still to be laid out is what it would like)
        const got = actor => {
            const box = actor.get_allocation_box();
            return box.x2 - box.x1;
        };
        if (!pages.get_stage() || !(got(pages) > 0))
            return;
        const room = got(pages), whole = got(this.actor);
        let missing = 0;
        for (const look of ['', 'checkthat-switch-tight', 'checkthat-switch-tight checkthat-switch-small']) {
            pages.style_class = `checkthat-switch ${look}`.trim();
            for (const actor of [pages, ...Object.values(this._tabs), ...Object.values(this._tabs).flatMap(tab => tab.get_children())])
                actor.ensure_style?.();
            missing = pages.get_preferred_width(-1)[1] - room;
            if (missing <= 0)
                return;
        }
        const scale = St.ThemeContext.get_for_stage(global.stage).scale_factor;
        this.actor.style = `width: ${Math.ceil((whole + missing) / scale)}px;`;
    }

    // 'Smazáno: Nákup   Vrátit zpět', over the end of the list and of an open day
    _undoBar() {
        const bar = hbox({style_class: 'checkthat-undo', x_expand: true, y_expand: true, visible: false, reactive: true});
        bar.set_y_align(Clutter.ActorAlign.END);
        bar.checkthatText = label('', {x_expand: true});
        bar.add_child(bar.checkthatText);
        bar.checkthatButton = button('', () => this.store.takeBack(), {style_class: 'checkthat-link'});
        bar.add_child(bar.checkthatButton);
        return bar;
    }

    _showUndo() {
        const undo = this.store.undo;
        for (const bar of [this._undo, this._dayUndo]) {
            if (!bar)
                continue;
            // (the month has no room for it; a day of it has its own)
            const shown = !!undo && (bar !== this._undo || this._shownPage !== 'calendar');
            if (shown !== bar.checkthatShown) {
                bar.checkthatShown = shown;
                if (shown && !bar.visible) {
                    bar.opacity = 0;
                    bar.translation_y = 20;
                    bar.show();
                }
                bar.checkthatButton.reactive = shown;
                ease(bar, {opacity: shown ? 255 : 0, translation_y: shown ? 0 : 20}, shown ? Motion.appear : Motion.vanish,
                    () => bar.visible = shown);
            }
            if (!undo)
                continue;
            bar.checkthatText.text = undo.text;
            bar.checkthatButton.label = Logic.t(this.lang, 'undo');
            bar.checkthatButton.style = `color: ${Look.accent};`;
        }
    }

    // ── the add fields ──────────────────────────────────────────

    _buildAdd() {
        // Tasks: a title with a day and time in it (what was recognized shows beside it), Enter
        // adds; the calendar opens the whole form with the text typed so far
        this._taskAdd = this._addField('add_placeholder', () => this._submitTask(),
            () => this._openTyped());
        this._recognized = this._taskAdd.recognized;
        this._hint = label('', {style_class: 'checkthat-hint checkthat-dim checkthat-small', visible: false});
        this._taskAdd.entry.clutter_text.connect('text-changed', () => this._typed());

        // Countdowns: the name, then the page with the date (Enter or the calendar)
        this._countdownAdd = this._addField('add_countdown_placeholder', () => this._openCountdown('', this._countdownAdd.entry.get_text()),
            () => this._openCountdown('', this._countdownAdd.entry.get_text()));
    }

    _addField(placeholder, onEnter, onCalendar) {
        const fieldBox = hbox({style_class: 'checkthat-add', x_expand: true, reactive: true});
        const field = new St.Entry({style_class: 'checkthat-add-entry', x_expand: true, can_focus: true});
        field.clutter_text.connect('activate', () => onEnter());
        // The focused field gets a frame in the accent colour
        field.clutter_text.connect('key-focus-in', () => {
            fieldBox.add_style_pseudo_class('focus');
            fieldBox.style = `border-color: ${Look.accent};`;
        });
        field.clutter_text.connect('key-focus-out', () => {
            fieldBox.remove_style_pseudo_class('focus');
            fieldBox.style = null;
        });
        fieldBox.add_child(field);
        const recognized = label('', {style_class: 'checkthat-picked', visible: false});
        fieldBox.add_child(recognized);
        const calendar = iconButton('x-office-calendar-symbolic', Logic.t(this.lang, 'date'), onCalendar);
        fieldBox.add_child(calendar);
        return {box: fieldBox, entry: field, placeholder, calendar, recognized};
    }

    // Esc (the menu hands it over before closing): a page goes back, typing is thrown
    // away; true when used, otherwise the menu closes as usual
    escape() {
        if (this._sheets.escape())
            return true;
        if (this._full) {
            this._fullBack();
            return true;
        }
        const add = this.page === 'countdowns' ? this._countdownAdd : this._taskAdd;
        if (this.page !== 'calendar' && add.entry.get_text() !== '') {
            add.entry.text = '';
            return true;
        }
        return false;
    }

    // The form of a new task with the text typed so far
    _typedForm() {
        return Logic.newForm(this._taskAdd.entry.get_text(), '', new Date(), this.lang);
    }

    _submitTask() {
        if (this._taskAdd.entry.get_text().trim() === '')
            return;
        const form = this._typedForm();
        this._added();
        this._addTask(form);
    }

    _openTyped() {
        this._formFrom(this._taskAdd, this._typedForm(), () => this._added());
    }

    // What was typed in the add field became an item
    _added() {
        this._taskAdd.entry.text = '';
        if (this.summoned)
            this.onDismissed?.();
    }

    _addTask(form) {
        this.store.add(Logic.newFields(form, this.store.zone, new Date(), this.lang));
    }

    // What was recognized in the text ('Zítra 14:00') and the hint under the field
    _typed() {
        const text = this._taskAdd.entry.get_text();
        this._recognize(this._taskAdd, '');
        this._hint.text = Logic.t(this.lang, 'add_hint');
        this._hint.visible = this.page === 'tasks' && text !== '';
    }

    _recognize(add, day) {
        const found = Logic.recognizedLabel(add.entry.get_text(), new Date(), this.lang, day);
        add.recognized.text = found;
        add.recognized.visible = found !== '';
        add.recognized.style = `color: ${Look.accent};`;
        add.calendar.child.style = found ? `color: ${Look.accent};` : null;
    }

    // ── the list ────────────────────────────────────────────────

    update() {
        this.lang = this.store.lang;
        const tasks = this.page === 'tasks', calendar = this.page === 'calendar' && this.store.configured;
        for (const [name, tab] of Object.entries(this._tabs)) {
            tab.label = Logic.t(this.lang, {tasks: 'agenda', calendar: 'title_calendar', countdowns: 'title_countdowns'}[name]);
            if (name === this.page)
                tab.add_style_pseudo_class('checked');
            else
                tab.remove_style_pseudo_class('checked');
            tab.accessible_name = tab.label;
        }
        if (this._fitted !== this.lang) {
            this._fitted = this.lang;
            this.actor.style = null;
            this._refit();
        }
        this._logo.step();
        this._gear.accessible_name = Logic.t(this.lang, 'settings');
        this._taskAdd.calendar.accessible_name = Logic.t(this.lang, 'add_task');
        // (colours and hovering move by the stylesheet)
        if (Look.still())
            this.actor.remove_style_class_name('checkthat-moving');
        else
            this.actor.add_style_class_name('checkthat-moving');
        const countdowns = this.page === 'countdowns';
        this._taskAdd.box.visible = tasks || this.store.configured;
        if (calendar)
            this._month.update(this.lang);
        this._month.calendars.accessible_name = Logic.t(this.lang, 'background');
        for (const add of [this._taskAdd, this._countdownAdd]) {
            setHint(add.entry, Logic.t(this.lang, add.placeholder));
            add.box.reactive = this.store.configured;
            add.entry.reactive = this.store.configured;
            add.box.opacity = this.store.configured ? 255 : 128;
        }
        this._typed();

        // (before the page slides in, so its height is known)
        if (!calendar) {
            const items = !this.store.configured ? [] : tasks ? this._taskItems() : this._countdownItems();
            (countdowns ? this._countdowns : this._tasks).list.fill(items.length > 0 ? items : [{
                key: 'empty', data: [this.lang, this.store.configured], build: () => this._empty(!this.store.configured),
            }], this._quiet);
        }
        this._placePill();
        this._showPage(calendar ? 'calendar' : countdowns ? 'countdowns' : 'tasks');

        this._showUndo();
        this._fullUpdate?.();
        this._sheets.update();

        this._showStatus();
    }

    // (what is wrong shows only once the logo stands crossed out)
    _showStatus() {
        if (!this._status)
            return;
        const status = this._logo.tells ? this.store.statusText : '';
        this._status.text = status;
        this._status.visible = status !== '';
        const error = this.store.error && !this.store.offline && !this.store.notice;
        if (error)
            this._status.add_style_class_name('checkthat-error');
        else
            this._status.remove_style_class_name('checkthat-error');
        this._status.opacity = error ? 255 : DIM_OPACITY;
    }

    _empty(notConfigured) {
        const box = vbox({style_class: 'checkthat-empty', x_expand: true});
        box.add_child(label(Logic.t(this.lang, notConfigured ? 'not_configured'
            : this.page === 'tasks' ? 'empty' : 'countdowns_empty'), {style_class: 'checkthat-empty-title', x_align: Clutter.ActorAlign.CENTER}));
        if (notConfigured) {
            const help = label(Logic.t(this.lang, 'not_configured_help'), {style_class: 'checkthat-dim checkthat-small', x_align: Clutter.ActorAlign.CENTER});
            help.clutter_text.line_wrap = true;
            help.clutter_text.ellipsize = 0;
            box.add_child(help);
            const configure = button(Logic.t(this.lang, 'configure'), () => this.openPreferences());
            configure.set_x_align(Clutter.ActorAlign.CENTER);
            box.add_child(configure);
        }
        return box;
    }

    // The rows for RowList
    _taskItems() {
        return Logic.listed(this.store.rows).map(({key, heading, row}) => row ? this._taskItem(row, this._waits) : {
            key, data: [this.lang, this.store.collapsed[heading] === true, this.store.counts[heading] || 0],
            build: () => this._groupHeader(heading), update: header => header.checkthatUpdate(),
        });
    }

    // waits: in the list, where ticked rows leave after a while; in a day of the calendar they stay
    _taskItem(row, waits = null) {
        return {key: row.key, data: [row, this.lang, Look.accent], build: () => this._taskRow(row, waits), update: b => b.checkthatUpdate(row)};
    }

    // Rows that can't be seen any more go without a motion
    _quietly(change) {
        this._quiet = true;
        try {
            change();
        } finally {
            this._quiet = false;
        }
    }

    // The ticked rows wait only while they are seen: then, and when a day of the calendar closes, they go
    _forgetTicks() {
        this._waits.clear();
        this._quietly(() => this.store.dropTicks());
    }

    // 'Prošlé 1': a click folds the group away or back
    _groupHeader(group) {
        const folded = () => this.store.collapsed[group] === true;
        const line = hbox({style_class: 'checkthat-group-line', x_expand: true});
        const arrow = foldArrow(!folded(), {style_class: 'checkthat-group-arrow'});
        line.add_child(arrow);
        const name = label('', {style_class: 'checkthat-group-name'});
        if (group === 'overdue') {
            name.style = `color: ${Look.overdue};`;
            name.opacity = 255;
        }
        line.add_child(name);
        line.add_child(spacer());
        const count = label('', {style_class: 'checkthat-group-count'});
        line.add_child(count);
        const header = rowButton(line, () => this.store.toggleGroup(group), 'checkthat-group');
        const write = () => {
            name.text = header.accessible_name = Logic.t(this.lang, `group_${group}`);
            count.text = String(this.store.counts[group] || 0);
            count.visible = count.text !== '0';
        };
        write();
        header.checkthatUpdate = () => {
            write();
            turnArrow(arrow, !folded());
        };
        return header;
    }

    // In a day of the calendar also dim (done or over) and canTick (of a repeating item only its next
    // occurrence). The row changes in place, so its box goes on with its motion
    _taskRow(row, waits) {
        const event = row.stripe !== '';
        const line = hbox({style_class: 'checkthat-row-line', x_expand: true});
        const title = label('', {style_class: 'checkthat-row-title'});
        const struck = new StruckTitle(title);
        let stripe = null, tick = null;
        if (event) {
            stripe = new St.Widget({style_class: 'checkthat-stripe', y_align: Clutter.ActorAlign.CENTER});
            line.add_child(stripe);
        } else {
            tick = new TickBox(row.key, row.done, waits, done => {
                name();
                if (!done)
                    waits ? waits.back(this.store.untick(row.key, row.taskId)) : this.store.untick(row.key, row.taskId);
                else if (this.store.complete(row.taskId, !waits))
                    waits?.ticked(row.key);
                else
                    tick.follow(row.done);  // (there was nothing to tick any more)
            }, frame => struck.draw(frame.strike, row.dim && !row.done ? 115 : Math.round(255 * (1 - 0.55 * frame.grey))));
            line.add_child(tick.actor);
        }
        const texts = vbox({x_expand: true, y_align: Clutter.ActorAlign.CENTER});
        texts.add_child(struck.actor);
        const note = label('', {style_class: 'checkthat-row-note'});
        texts.add_child(note);
        line.add_child(texts);
        const date = label('', {style_class: 'checkthat-row-date'});
        line.add_child(date);
        const b = rowButton(line, () => event ? this._openEvent(row.taskId) : this._openTask(row.taskId));
        const name = () => tick.actor.accessible_name = `${Logic.t(this.lang, tick.done ? 'undo' : 'mark_done')}: ${row.title}`;
        b.checkthatUpdate = next => {
            row = next;
            title.text = row.title;
            note.text = row.note;
            note.visible = row.note !== '';
            date.text = row.date;
            date.visible = row.date !== '';
            date.style = row.tone === 'overdue' ? `color: ${Look.overdue};` : row.tone === 'today' ? `color: ${Look.accent};` : null;
            date.opacity = row.tone ? 255 : DIM_OPACITY;
            b.accessible_name = [row.title, row.note, row.date, row.done ? Logic.t(this.lang, 'completed') : ''].filter(text => text).join(', ');
            if (event) {
                stripe.style = `background-color: ${row.stripe};`;
                title.opacity = row.dim ? 115 : 255;
                return;
            }
            const can = row.canTick !== false;
            tick.actor.reactive = tick.actor.can_focus = can;
            tick.actor.opacity = can ? 255 : 100;
            tick.follow(row.done);
            name();
        };
        b.checkthatUpdate(row);
        if (!event) {
            b.checkthatBox = tick;
            b.checkthatTick = tick.actor;
            if (waits) {
                const hold = () => waits.hold(row.key, b.hover || b.has_key_focus() || tick.actor.has_key_focus());
                b.connect('notify::hover', hold);
                for (const part of [b, tick.actor]) {
                    part.connect('key-focus-in', hold);
                    part.connect('key-focus-out', hold);
                }
                b.connect('destroy', () => waits.hold(row.key, false));
            }
        }
        return b;
    }

    _countdownItems() {
        return this.store.countdownList.map(row => ({key: row.countdownId, data: [row, Look.accent], build: () => {
            const line = hbox({style_class: 'checkthat-row-line', x_expand: true});
            line.add_child(row.birthday ? fileIcon(this.dir, 'checkthat-birthday-symbolic', 16, {style_class: 'checkthat-countdown-icon'})
                : icon('starred-symbolic', 16, {style_class: 'checkthat-countdown-icon'}));
            const texts = vbox({x_expand: true, y_align: Clutter.ActorAlign.CENTER});
            texts.add_child(label(row.name, {style_class: 'checkthat-row-title'}));
            texts.add_child(label(row.sub, {style_class: 'checkthat-row-note'}));
            line.add_child(texts);
            const days = vbox({style_class: 'checkthat-days', y_align: Clutter.ActorAlign.CENTER});
            const number = label(String(row.days), {style_class: 'checkthat-days-number', x_align: Clutter.ActorAlign.CENTER});
            if (row.days <= 3)
                number.style = `color: ${Look.accent};`;
            days.add_child(number);
            days.add_child(label(row.word, {style_class: 'checkthat-days-word', x_align: Clutter.ActorAlign.CENTER}));
            line.add_child(days);
            const b = rowButton(line, () => this._openCountdown(row.countdownId, ''));
            b.accessible_name = `${row.name}, ${row.days} ${row.word}`;
            return b;
        }}));
    }

    // ── the pages of the settings, which slide in from the side, and the panels from below ──────

    // What is open over the lists: the content of the uppermost panel, or the page
    get _sub() {
        return this._sheets.top?.shown.actor ?? this._full;
    }

    // onBack: where Esc goes from the page (to the list when not given); side -1: from the left
    _push(built, onBack = () => this.back(), side = 1) {
        this._sheets.clear();
        this._closeFull(false);
        this._forgetTicks();
        this._fullBack = onBack;
        const full = built.actor;
        full.add_style_class_name('checkthat-frame');
        full.x_expand = true;
        full.y_expand = true;
        // At least as tall as the list it covers
        full.style = `min-height: ${Math.max(Math.round(this._main.height), 420)}px;`;
        this.actor.add_child(full);
        this._full = full;
        const width = this.actor.width || 360;
        full.translation_x = side * width;
        ease(full, {translation_x: 0}, Motion.appear);
        ease(this._main, {translation_x: -width / 3, opacity: 0}, Motion.appear, () => {
            if (this._full === full)
                this._main.hide();
        });
        // Typing goes into the page's first field
        if (built.focus) {
            built.focus.grab_key_focus();
            built.focus.clutter_text?.set_cursor_position(-1);
        }
    }

    // Closes the uppermost panel, or the page
    back() {
        const top = this._sheets.top;
        if (top)
            this._sheets.close(top);
        else
            this._closeFull(true);
    }

    _closeFull(animate) {
        const full = this._full;
        if (!full)
            return;
        this._full = null;
        this._fullUpdate = null;
        this._main.show();
        if (!animate) {
            this._main.remove_all_transitions();
            this._main.translation_x = 0;
            this._main.opacity = 255;
            full.destroy();
            return;
        }
        const width = this.actor.width || 360;
        ease(this._main, {translation_x: 0, opacity: 255}, Motion.vanish);
        ease(full, {translation_x: width}, Motion.vanish, () => full.destroy());
    }

    // Opened by the keyboard shortcut: the cursor in the add field; adding an item or Esc
    // closes the menu again (onDismissed)
    summon() {
        if (this.page !== 'tasks')
            this.settings.set_string('view', 'tasks');
        this._home();
        this.summoned = true;
        this._taskAdd.entry.grab_key_focus();
    }

    // When the menu closes, the next opening starts at the list (not while a file is being chosen)
    reset() {
        if (!this.picking)
            this._forgetTicks();
        this._home();
    }

    _home() {
        if (this.picking)
            return;
        this.summoned = false;
        this._sheets.clear();
        this._closeFull(false);
        this._month.home();
    }

    _openTask(id) {
        const item = this.store.cache.items[id];
        if (item)
            this._openForm(id, Logic.itemForm(item));
    }

    // The form of a new task from what is typed in an add field; the cursor goes back there
    _formFrom(add, form, added) {
        add.entry.grab_key_focus();
        this._openForm('', form, added);
    }

    // id: '' for a new task; added(): after a new one is saved
    _openForm(id, form, added = null) {
        if (!this.store.configured)
            return;
        const back = () => this._sheets.close(panel);
        const built = taskPage(this.lang, !id, form, form, {
            save: saved => {
                if (id) {
                    this.store.editItem(id, saved);
                } else {
                    added?.();
                    this._addTask(saved);
                }
                back();
            },
            remove: () => {
                this.store.deleteItem(id);
                back();
            },
            // (in the same panel; the form stays as it is meanwhile)
            repeat: current => {
                const again = () => {
                    this._sheets.show(panel, built, back);
                    built.repeat.grab_key_focus();
                    page.actor.destroy();
                };
                const page = repeatPage(this.lang, current.rrule, current.day, rrule => {
                    built.setRepeat(rrule);
                    again();
                }, again);
                this._sheets.show(panel, page, again);
            },
            back,
        });
        const panel = this._sheets.open(built, back);
    }

    _calendarsIcon() {
        return fileIcon(this.dir, 'checkthat-calendar-link-symbolic', 16, {style_class: 'checkthat-setting-icon'});
    }

    // The background calendars; back(): to the settings, or to the month
    _openCalendars(back, side = 1) {
        const again = () => this._openCalendars(back, -1);
        const built = calendarsPage(this.lang, this.store, () => fileIcon(this.dir, 'checkthat-drag-symbolic'), id => {
            const form = calendarPage(this.lang, this.store, id, done => this._pickFile(done), again);
            this._push(form, form.back);
        }, back);
        this._push(built, back, side);
        this._fullUpdate = built.update;
    }

    // The system's window for an .ics file: whoever holds this view (the menu, the desklet) lets
    // the screen and the keyboard go meanwhile, with the page left as it is
    _pickFile(done) {
        this._stopPicking?.();  // (a window that never answered)
        this.picking = true;
        this.onPicking?.(true);
        this._stopPicking = pickCalendarFile(Logic.t(this.lang, 'pick_file'), (...answer) => {
            this.picking = false;
            this._stopPicking = null;
            this.onPicking?.(false);
            done(...answer);
        });
    }

    _openSettings(side = 1) {
        const back = () => {
            this.back();
            this._gear.grab_key_focus();
        };
        const icons = {eye: fileIcon(this.dir, 'checkthat-eye-symbolic'), calendars: this._calendarsIcon()};
        const built = settingsPage(this.lang, this.store.configured, icons, () => this._openVisibility(),
            () => this._openCalendars(() => this._openSettings(-1)), () => {
                this.back();
                this.openPreferences();
            }, back);
        this._push(built, back, side);
        this._fullUpdate = () => built.update(Logic.calendarsShown(this.store.cache.calendars, this.lang));
        this._fullUpdate();
    }

    _openVisibility() {
        const back = () => this._openSettings(-1);
        this._push(visibilityPage(this.lang, this.store.ranges, (key, range) => {
            this.settings.set_string(RANGE_KEYS[key], range);
            this._readRanges();
        }, back), back);
    }

    // What each tab shows, from the settings
    _readRanges() {
        this.store.setRanges(Object.fromEntries(Object.entries(RANGE_KEYS).map(([key, name]) => [key, this.settings.get_string(name)])));
    }

    _openEvent(key) {
        const detail = this.store.eventDetail(key);
        if (!detail)
            return;
        const back = () => this._sheets.close(panel);
        const panel = this._sheets.open(eventPage(this.lang, detail, calendarId => {
            this.store.hideCalendar(calendarId);
            back();
        }, () => {
            const form = Logic.eventForm(this.store.cache.calendars, this.store.events, key, this.lang);
            back();
            if (form)
                this._openForm('', form);
        }, back), back);
    }

    // The calendar back to this week, without an open day
    _toToday() {
        this._closeDay();
        this._month.home();
    }

    _closeDay() {
        if (this._daySheet)
            this._daySheet.back();
    }

    // A day of the calendar, in a panel under it; what opens from it lies over it. The calendar stays in reach: another
    // day only changes what is in the panel (what is typed stays and goes with it), the same one again closes it
    _openDay(day) {
        if (this._daySheet) {
            if (day === this._day)
                return this._closeDay();
            this._day = day;
            this._showDay(true);
            this._daySheet.shown.focus.grab_key_focus();
            return;
        }
        this._dayText = '';
        this._day = day;
        const back = () => {
            this._daySheet = null;
            this._day = '';
            this._month.setOpen('');
            this._sheets.close(panel);
            if (this._shownPage === 'calendar')
                this._month.focus();
            this._forgetTicks();
        };
        const typed = () => Logic.newForm(this._dayText, this._day, new Date(), this.lang);
        const add = this._addField('', () => {
            if (this._dayText.trim() === '')
                return;
            const form = typed();
            add.entry.text = '';
            this._addTask(form);
        }, () => this._formFrom(add, typed(), () => {
            add.entry.text = '';
        }));
        add.calendar.accessible_name = Logic.t(this.lang, 'add_task');
        add.entry.clutter_text.connect('text-changed', () => {
            this._dayText = add.entry.get_text();
            this._recognize(add, this._day);
        });
        const undo = this._undoBar();
        const list = new RowList('checkthat-day-list', null);
        const built = dayPage(this.lang, '', add, list, undo, back);
        this._dayUndo = undo;
        this.dayAdd = add;
        this._showDay = other => {
            built.name.text = Logic.dayTitle(this._day, new Date(), this.lang);
            setHint(add.entry, Logic.addOnText(this._day, this.lang));
            this._recognize(add, this._day);
            fill(other);
            if (other) {
                (built.scroll.vadjustment ?? built.scroll.vscroll.adjustment).value = 0;
                list.actor.opacity = 0;
                ease(list.actor, {opacity: 255}, Motion.change);
            }
            this._month.setOpen(this._day, this._covered());
        };
        const fill = quiet => {
            const rows = this.store.dayRows(this._day);
            list.fill(rows.length > 0 ? rows.map(row => this._taskItem(row)) : [{
                key: 'empty', data: this.lang,
                build: () => label(Logic.t(this.lang, 'nothing_planned'), {style_class: 'checkthat-empty checkthat-dim', x_align: Clutter.ActorAlign.CENTER}),
            }], quiet);
        };
        fill(true);
        const panel = this._sheets.open({...built, body: list.actor, update: () => this._day && fill(false)}, back, () => {
            if (this._dayUndo === undo)
                this._dayUndo = null;
            // (also when everything was closed at once)
            if (this._daySheet === panel) {
                this._daySheet = null;
                this._day = '';
                this._month.setOpen('');
            }
        });
        this._daySheet = panel;
        this._showDay(false);
        this._showUndo();
    }

    // How much of the weeks the panel of the open day hides, px
    _covered() {
        const area = this._month.area, top = this.actor.get_transformed_position()[1];
        const bottom = area.get_transformed_position()[1] - top + area.height;
        return Math.max(0, this._daySheet.target - (this.actor.height - bottom));
    }

    _openCountdown(id, name) {
        if (!this.store.configured)
            return;
        const cd = id ? this.store.cache.countdowns[id] : null;
        const form = cd ? Logic.countdownForm(cd) : {name: name || '', day: '', birthday: true, yearKnown: true, reminders: true};
        const back = () => this._sheets.close(panel);
        const panel = this._sheets.open(countdownPage(this.lang, form, !!cd, state => {
            const done = cd ? this.store.editCountdown(id, state) : this.store.addCountdown(state);
            if (done) {
                if (!cd)
                    this._countdownAdd.entry.text = '';
                back();
            }
        }, () => {
            this.store.deleteCountdown(id);
            back();
        }, back), back);
    }

    destroy() {
        this._stopPicking?.();
        this.store.onUndo = null;
        this.store.onSync = null;
        this.store.calendarContent = null;
        this._waits.destroy();
        this._sheets.destroy();
        this.settings.disconnect(this._viewId);
        this.actor.destroy();
    }
}
