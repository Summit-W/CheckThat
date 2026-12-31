// What the top bar's menu shows, laid out as on the agreed design (variant C): a
// Tasks / Calendar / Countdowns switch, the logo (it syncs) and the settings, the add field with its calendar, the rows
// by group with check boxes, or the month. The form of a task or a countdown, a day of the
// calendar, an event's detail and the settings slide in as a page inside the menu, not as windows of their own.

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';

import {MonthView} from './calendar.js';
import {calendarPage, calendarsPage, pickCalendarFile} from './calendars.js';
import * as Logic from './logic.js';
import {LogoButton} from './logo.js';
import {countdownPage, dayPage, eventPage, repeatPage, settingsPage, taskPage, visibilityPage} from './pages.js';
import {DIM_OPACITY, Look, ScrollView, button, fileIcon, hbox, icon, iconButton, label, rowButton, spacer, vbox} from './parts.js';

const SLIDE = 180;  // ms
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
        this._main = vbox({style_class: 'checkthat-main', x_expand: true, y_expand: true});
        this.actor.add_child(this._main);
        this._sub = null;
        this._day = '';      // the day open in the calendar
        this._dayText = '';  // what is typed in its field

        this._buildHeader();
        this._buildAdd();
        this._list = vbox({style_class: 'checkthat-list-box', x_expand: true});
        this._scroll = new ScrollView({
            style_class: 'checkthat-list', x_expand: true, y_expand: true,
            hscrollbar_policy: St.PolicyType.NEVER, vscrollbar_policy: St.PolicyType.AUTOMATIC, overlay_scrollbars: true,
        });
        this._scroll.hold(this._list);
        // Over the end of the list for a few seconds: 'Dokončeno: Nákup   Vrátit zpět'
        const listArea = new St.Widget({layout_manager: new Clutter.BinLayout(), x_expand: true, y_expand: true});
        listArea.add_child(this._scroll);
        this._undo = this._undoBar();
        listArea.add_child(this._undo);
        this._main.add_child(listArea);
        this._listArea = listArea;
        this._month = new MonthView(monday => store.weekBars(monday), day => this._openDay(day),
            iconButton('', '', () => this._openCalendars(() => {
                this.back();
                this._month.focus();
            }), {child: this._calendarsIcon()}));
        this._main.add_child(this._month.actor);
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

    // ── the heading: Úkoly / Kalendář / Odpočty, the logo and the settings ──────────────────────

    _buildHeader() {
        const head = hbox({style_class: 'checkthat-head', x_expand: true});
        const pages = hbox({style_class: 'checkthat-switch', x_expand: true});
        this._tabs = {};
        for (const name of ['tasks', 'calendar', 'countdowns']) {
            const tab = new St.Button({style_class: 'checkthat-tab', x_expand: true, can_focus: true, toggle_mode: false});
            tab.connect('clicked', () => this.settings.set_string('view', name));
            pages.add_child(tab);
            this._tabs[name] = tab;
        }
        pages.connect('notify::width', () => this._refit());
        pages.connect('destroy', () => this._stopRefit());
        head.add_child(pages);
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
        if (this._refitSource)
            GLib.source_remove(this._refitSource);
        this._refitSource = 0;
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

    // 'Dokončeno: Nákup   Vrátit zpět', over the end of the list and of an open day
    _undoBar() {
        const bar = hbox({style_class: 'checkthat-undo', x_expand: true, y_expand: true, visible: false, reactive: true});
        bar.set_y_align(Clutter.ActorAlign.END);
        bar.checkthatText = label('', {x_expand: true});
        bar.add_child(bar.checkthatText);
        bar.checkthatButton = button('', () => this.store.takeBack(), {style_class: 'checkthat-link'});
        bar.add_child(bar.checkthatButton);
        return bar;
    }

    // Apart from update(): the list stays as it is, with the tick just made
    _showUndo() {
        const undo = this.store.undo;
        for (const bar of [this._undo, this._subUndo]) {
            if (!bar)
                continue;
            bar.visible = !!undo;
            bar.checkthatText.text = undo ? undo.text : '';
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
        this._main.add_child(this._taskAdd.box);
        this._hint = label('', {style_class: 'checkthat-hint checkthat-dim checkthat-small', visible: false});
        this._main.add_child(this._hint);
        this._taskAdd.entry.clutter_text.connect('text-changed', () => this._typed());

        // Countdowns: the name, then the page with the date (Enter or the calendar)
        this._countdownAdd = this._addField('add_countdown_placeholder', () => this._openCountdown('', this._countdownAdd.entry.get_text()),
            () => this._openCountdown('', this._countdownAdd.entry.get_text()));
        this._main.add_child(this._countdownAdd.box);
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
        if (this._sub) {
            this._subBack();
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
        this._openForm('', this._typedForm(), null, () => this._added(), () => this._taskAdd.entry.grab_key_focus());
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
            tab.label = Logic.t(this.lang, {tasks: 'title', calendar: 'title_calendar', countdowns: 'title_countdowns'}[name]);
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
        this._taskAdd.box.visible = tasks;
        this._countdownAdd.box.visible = this.page === 'countdowns';
        this._listArea.visible = !calendar;
        this._month.actor.visible = calendar;
        if (calendar)
            this._month.update(this.lang);
        this._month.calendars.accessible_name = Logic.t(this.lang, 'background');
        for (const add of [this._taskAdd, this._countdownAdd]) {
            add.entry.hint_text = Logic.t(this.lang, add.placeholder);
            add.box.reactive = this.store.configured;
            add.entry.reactive = this.store.configured;
            add.box.opacity = this.store.configured ? 255 : 128;
        }
        this._typed();

        const focused = this._focusedRow(this._list);
        this._list.destroy_all_children();
        if (!this.store.configured)
            this._empty(true);
        else if (tasks)
            this._fillTasks();
        else if (!calendar)
            this._fillCountdowns();
        this._focusRow(this._list, focused);

        this._showUndo();
        this._subUpdate?.();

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

    // Filling the list again keeps the keyboard where it was: on the same row, or on the one
    // that took its place
    _focusedRow(list) {
        const rows = list.get_children();
        const index = rows.findIndex(row => row.has_key_focus() || row.checkthatTick?.has_key_focus());
        return index < 0 ? null : {key: rows[index].checkthatKey, index};
    }

    _focusRow(list, was) {
        if (!was)
            return;
        const rows = list.get_children();
        const row = rows.find(r => r.checkthatKey === was.key) ?? rows[Math.min(was.index, rows.length - 1)];
        if (row?.can_focus)
            row.grab_key_focus();
    }

    _addRow(row, key, list = this._list, scroll = this._scroll) {
        row.checkthatKey = key;
        row.connect('key-focus-in', () => scroll.reveal(row));
        list.add_child(row);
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
        this._list.add_child(box);
    }

    _fillTasks() {
        const rows = this.store.rows;
        if (rows.length === 0) {
            this._empty(false);
            return;
        }
        let group = '';
        for (const row of rows) {
            if (row.group !== group) {
                group = row.group;
                this._addRow(this._groupHeader(group), group);
            }
            if (!row.placeholder)
                this._addRow(this._taskRow(row), row.taskId);
        }
    }

    // 'Prošlé 1': a click folds the group away or back
    _groupHeader(group) {
        const folded = this.store.collapsed[group] === true;
        const line = hbox({style_class: 'checkthat-group-line', x_expand: true});
        line.add_child(icon(folded ? 'pan-end-symbolic' : 'pan-down-symbolic', 12, {style_class: 'checkthat-group-arrow'}));
        const name = label(Logic.t(this.lang, `group_${group}`), {style_class: 'checkthat-group-name'});
        if (group === 'overdue') {
            name.style = `color: ${Look.overdue};`;
            name.opacity = 255;
        }
        line.add_child(name);
        line.add_child(spacer());
        const count = this.store.counts[group] || 0;
        if (count > 0)
            line.add_child(label(String(count), {style_class: 'checkthat-group-count'}));
        const header = rowButton(line, () => this.store.toggleGroup(group), 'checkthat-group');
        header.accessible_name = Logic.t(this.lang, `group_${group}`);
        return header;
    }

    // In a day of the calendar also done (the tick can be taken off), dim (done or over) and
    // canTick (of a repeating item only its next occurrence)
    _taskRow(row) {
        const event = row.stripe !== '';
        const line = hbox({style_class: 'checkthat-row-line', x_expand: true});
        let check = null;
        if (event) {
            line.add_child(new St.Widget({style_class: 'checkthat-stripe', style: `background-color: ${row.stripe};`,
                y_align: Clutter.ActorAlign.CENTER}));
        } else {
            check = new St.Button({
                style_class: 'checkthat-check', can_focus: true,
                accessible_name: `${Logic.t(this.lang, row.done ? 'undo' : 'mark_done')}: ${row.title}`, child: new St.Icon({icon_size: 12}),
            });
            check.set_y_align(Clutter.ActorAlign.CENTER);
            if (row.canTick === false) {
                check.reactive = check.can_focus = false;
                check.opacity = 100;
            }
            const tick = () => {
                check.add_style_pseudo_class('checked');
                check.style = `background-color: ${Look.accent}; border-color: ${Look.accent};`;
                check.child.icon_name = 'object-select-symbolic';
                title.add_style_class_name('checkthat-done');
            };
            check.connect('clicked', () => {
                if (row.done) {
                    this.store.reopen(row.taskId);
                } else if (!check.has_style_pseudo_class('checked')) {
                    tick();
                    b.checkthatTicked = true;
                    this.store.complete(row.taskId);
                }
            });
            line.add_child(check);
            check.checkthatShowTick = tick;
        }
        const texts = vbox({x_expand: true, y_align: Clutter.ActorAlign.CENTER});
        const title = label(row.title, {style_class: 'checkthat-row-title'});
        if (row.done)
            check.checkthatShowTick();
        if (row.dim)
            title.opacity = 115;
        texts.add_child(title);
        if (row.note)
            texts.add_child(label(row.note, {style_class: 'checkthat-row-note'}));
        line.add_child(texts);
        if (row.date) {
            const date = label(row.date, {style_class: 'checkthat-row-date'});
            if (row.tone === 'overdue')
                date.style = `color: ${Look.overdue};`;
            else if (row.tone === 'today')
                date.style = `color: ${Look.accent};`;
            if (row.tone)
                date.opacity = 255;
            line.add_child(date);
        }
        const b = rowButton(line, () => event ? this._openEvent(row.taskId) : this._openTask(row.taskId));
        b.accessible_name = [row.title, row.note, row.date].filter(text => text).join(', ');
        b.checkthatTick = check;
        return b;
    }

    _fillCountdowns() {
        const rows = this.store.countdownList;
        if (rows.length === 0) {
            this._empty(false);
            return;
        }
        for (const row of rows) {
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
            this._addRow(b, row.countdownId);
        }
    }

    // ── pages that slide in ──────────────────────────────────────

    // onBack: where Esc goes from the page (to the list when not given); side -1: from the left
    _push(built, onBack = () => this.back(), side = 1) {
        this._closeSub(false);
        this._subBack = onBack;
        const sub = built.actor;
        sub.x_expand = true;
        sub.y_expand = true;
        // At least as tall as the list it covers
        sub.style = `min-height: ${Math.max(Math.round(this._main.height), 420)}px;`;
        this.actor.add_child(sub);
        this._sub = sub;
        const width = this.actor.width || 360;
        sub.translation_x = side * width;
        sub.ease({translation_x: 0, duration: SLIDE, mode: Clutter.AnimationMode.EASE_OUT_QUAD});
        this._main.ease({
            translation_x: -width / 3, opacity: 0, duration: SLIDE, mode: Clutter.AnimationMode.EASE_OUT_QUAD,
            onComplete: () => {
                if (this._sub === sub)
                    this._main.hide();
            },
        });
        // Typing goes into the page's first field
        if (built.focus) {
            built.focus.grab_key_focus();
            built.focus.clutter_text?.set_cursor_position(-1);
        }
    }

    back() {
        this._day = '';
        this._closeSub(true);
    }

    // From a page to where it was opened from: a day of the calendar, or the list
    _return() {
        if (this._day)
            this._openDay(this._day, -1);
        else
            this.back();
    }

    _closeSub(animate) {
        const sub = this._sub;
        if (!sub)
            return;
        this._sub = null;
        this._subUpdate = null;
        this._subUndo = null;
        this._main.show();
        if (!animate) {
            this._main.remove_all_transitions();
            this._main.translation_x = 0;
            this._main.opacity = 255;
            sub.destroy();
            return;
        }
        const width = this.actor.width || 360;
        this._main.ease({translation_x: 0, opacity: 255, duration: SLIDE, mode: Clutter.AnimationMode.EASE_OUT_QUAD});
        sub.ease({
            translation_x: width, duration: SLIDE, mode: Clutter.AnimationMode.EASE_OUT_QUAD,
            onComplete: () => sub.destroy(),
        });
    }

    // Opened by the keyboard shortcut: the cursor in the add field; adding an item or Esc
    // closes the menu again (onDismissed)
    summon() {
        if (this.page !== 'tasks')
            this.settings.set_string('view', 'tasks');
        this.reset();
        this.summoned = true;
        this._taskAdd.entry.grab_key_focus();
    }

    // When the menu closes, the next opening starts at the list (not while a file is being chosen)
    reset() {
        if (this.picking)
            return;
        this.summoned = false;
        this._day = '';
        this._closeSub(false);
    }

    _openTask(id) {
        const item = this.store.cache.items[id];
        if (item)
            this._openForm(id, Logic.itemForm(item));
    }

    // id: '' for a new task; first: the form as it opened, when coming back from its repeat;
    // added(): after a new one is saved; returned(): after going back without saving
    _openForm(id, form, first = null, added = null, returned = null) {
        if (!this.store.configured)
            return;
        const back = () => {
            this._return();
            returned?.();
        };
        this._push(taskPage(this.lang, !id, form, first ?? form, {
            save: saved => {
                if (id) {
                    this.store.editItem(id, saved);
                } else {
                    added?.();
                    this._addTask(saved);
                }
                this._return();
            },
            remove: () => {
                this.store.deleteItem(id);
                this._return();
            },
            repeat: current => this._openRepeat(id, current, first ?? form, added, returned),
            back,
        }), back, first ? -1 : 1);
    }

    _openRepeat(id, form, first, added, returned) {
        const back = () => this._openForm(id, form, first, added, returned);
        this._push(repeatPage(this.lang, form.rrule, form.day,
            rrule => this._openForm(id, Logic.formWith(form, {rrule}), first, added, returned), back), back);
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
        this._subUpdate = built.update;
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
        this._subUpdate = () => built.update(Logic.calendarsShown(this.store.cache.calendars, this.lang));
        this._subUpdate();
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
        const back = () => this._return();
        this._push(eventPage(this.lang, detail, calendarId => {
            this.store.hideCalendar(calendarId);
            back();
        }, () => {
            const form = Logic.eventForm(this.store.cache.calendars, this.store.events, key, this.lang);
            if (form)
                this._openForm('', form);
        }, back), back);
    }

    // A day of the calendar; side -1: back from something opened in it
    _openDay(day, side = 1) {
        if (day !== this._day)
            this._dayText = '';
        this._day = day;
        const back = () => {
            this.back();
            this._month.focus();
        };
        const typed = () => Logic.newForm(this._dayText, day, new Date(), this.lang);
        const add = this._addField('', () => {
            if (this._dayText.trim() === '')
                return;
            const form = typed();
            add.entry.text = '';
            this._addTask(form);
        }, () => this._openForm('', typed(), null, () => {
            this._dayText = '';
        }));
        add.calendar.accessible_name = Logic.t(this.lang, 'add_task');
        add.entry.hint_text = Logic.addOnText(day, this.lang);
        add.entry.text = this._dayText;
        add.entry.clutter_text.connect('text-changed', () => {
            this._dayText = add.entry.get_text();
            this._recognize(add, day);
        });
        this._recognize(add, day);
        let shown = null;
        const undo = this._undoBar();
        const built = dayPage(this.lang, Logic.dayTitle(day, new Date(), this.lang), add, (list, scroll) => {
            const rows = this.store.dayRows(day);
            if (JSON.stringify(rows) === shown && !list.get_children().some(row => row.checkthatTicked))
                return;
            shown = JSON.stringify(rows);
            const focused = this._focusedRow(list);
            list.destroy_all_children();
            for (const row of rows)
                this._addRow(this._taskRow(row), row.taskId, list, scroll);
            if (rows.length === 0)
                list.add_child(label(Logic.t(this.lang, 'nothing_planned'), {style_class: 'checkthat-empty checkthat-dim', x_align: Clutter.ActorAlign.CENTER}));
            this._focusRow(list, focused);
        }, undo, back);
        this._push(built, back, side);
        this._subUpdate = built.update;
        this._subUndo = undo;
        this.dayAdd = add;
        this._showUndo();
    }

    _openCountdown(id, name) {
        if (!this.store.configured)
            return;
        const cd = id ? this.store.cache.countdowns[id] : null;
        const form = cd ? Logic.countdownForm(cd) : {name: name || '', day: '', birthday: true, yearKnown: true, reminders: true};
        this._push(countdownPage(this.lang, form, !!cd, state => {
            const done = cd ? this.store.editCountdown(id, state) : this.store.addCountdown(state);
            if (done) {
                if (!cd)
                    this._countdownAdd.entry.text = '';
                this.back();
            }
        }, () => {
            this.store.deleteCountdown(id);
            this.back();
        }, () => this.back()));
    }

    destroy() {
        this._stopPicking?.();
        this.store.onUndo = null;
        this.store.onSync = null;
        this.store.calendarContent = null;
        this.settings.disconnect(this._viewId);
        this.actor.destroy();
    }
}
