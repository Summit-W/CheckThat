// What the top bar's menu shows, laid out as on the agreed design (variant C): a
// Tasks / Countdowns switch and the settings, the add field with its calendar, the rows by
// group with check boxes. The form of a task or a countdown, an event's detail and the
// settings slide in as a page inside the menu, not as windows of their own.

import Clutter from 'gi://Clutter';
import St from 'gi://St';

import * as Logic from './logic.js';
import {countdownPage, eventPage, repeatPage, settingsPage, taskPage} from './pages.js';
import {DIM_OPACITY, Look, ScrollView, button, fileIcon, hbox, icon, iconButton, label, rowButton, spacer, vbox} from './parts.js';

const SLIDE = 180;  // ms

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
        this._buildUndo();
        listArea.add_child(this._undo);
        this._main.add_child(listArea);
        this._status = label('', {style_class: 'checkthat-status', visible: false});
        this._status.clutter_text.line_wrap = true;
        this._status.clutter_text.ellipsize = 0;
        this._main.add_child(this._status);

        store.onUndo = () => this._showUndo();
        this._viewId = settings.connect('changed::view', () => this.update());
        this.update();
    }

    get page() {
        return this.settings.get_string('view') === 'countdowns' ? 'countdowns' : 'tasks';
    }

    // ── the heading: Úkoly / Odpočty and the settings ──────────────────────

    _buildHeader() {
        const head = hbox({style_class: 'checkthat-head', x_expand: true});
        const pages = hbox({style_class: 'checkthat-switch', x_expand: true});
        this._tabs = {};
        for (const name of ['tasks', 'countdowns']) {
            const tab = new St.Button({style_class: 'checkthat-tab', x_expand: true, can_focus: true, toggle_mode: false});
            tab.connect('clicked', () => this.settings.set_string('view', name));
            pages.add_child(tab);
            this._tabs[name] = tab;
        }
        head.add_child(pages);
        this._gear = iconButton('', '', () => this._openSettings(), {
            style_class: 'checkthat-icon-button checkthat-more', child: fileIcon(this.dir, 'checkthat-settings-symbolic'),
        });
        head.add_child(this._gear);
        this._main.add_child(head);
    }

    _buildUndo() {
        this._undo = hbox({style_class: 'checkthat-undo', x_expand: true, y_expand: true, visible: false, reactive: true});
        this._undo.set_y_align(Clutter.ActorAlign.END);
        this._undoText = label('', {x_expand: true});
        this._undo.add_child(this._undoText);
        this._undoButton = button('', () => this.store.takeBack(), {style_class: 'checkthat-link'});
        this._undo.add_child(this._undoButton);
    }

    // Apart from update(): the list stays as it is, with the tick just made
    _showUndo() {
        const undo = this.store.undo;
        this._undo.visible = !!undo;
        this._undoText.text = undo ? undo.text : '';
        this._undoButton.label = Logic.t(this.lang, 'undo');
        this._undoButton.style = `color: ${Look.accent};`;
    }

    // ── the add fields ──────────────────────────────────────────

    _buildAdd() {
        // Tasks: a title with a day and time in it (what was recognized shows beside it), Enter
        // adds; the calendar opens the whole form with the text typed so far
        this._taskAdd = this._addField('add_placeholder', () => this._submitTask(),
            () => this._openForm('', this._typedForm()));
        this._recognized = label('', {style_class: 'checkthat-picked'});
        this._taskAdd.box.insert_child_at_index(this._recognized, 1);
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
        const calendar = iconButton('x-office-calendar-symbolic', Logic.t(this.lang, 'date'), onCalendar);
        fieldBox.add_child(calendar);
        return {box: fieldBox, entry: field, placeholder, calendar};
    }

    // Esc (the menu hands it over before closing): a page goes back, typing is thrown
    // away; true when used, otherwise the menu closes as usual
    escape() {
        if (this._sub) {
            this._subBack();
            return true;
        }
        const add = this.page === 'tasks' ? this._taskAdd : this._countdownAdd;
        if (add.entry.get_text() !== '') {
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
        if (this._taskAdd.entry.get_text().trim() !== '')
            this._addTask(this._typedForm());
    }

    _addTask(form) {
        this._taskAdd.entry.text = '';
        this.store.add(Logic.newFields(form, this.store.zone, new Date(), this.lang));
        if (this.summoned)
            this.onDismissed?.();
    }

    // What was recognized in the text ('Zítra 14:00') and the hint under the field
    _typed() {
        const text = this._taskAdd.entry.get_text();
        const found = Logic.recognizedLabel(text, new Date(), this.lang);
        this._recognized.text = found;
        this._recognized.visible = found !== '';
        this._recognized.style = `color: ${Look.accent};`;
        this._taskAdd.calendar.child.style = found ? `color: ${Look.accent};` : null;
        this._hint.text = Logic.t(this.lang, 'add_hint');
        this._hint.visible = this.page === 'tasks' && text !== '';
    }

    // ── the list ────────────────────────────────────────────────

    update() {
        this.lang = this.store.lang;
        const tasks = this.page === 'tasks';
        for (const [name, tab] of Object.entries(this._tabs)) {
            tab.label = Logic.t(this.lang, name === 'tasks' ? 'title' : 'title_countdowns');
            if (name === this.page)
                tab.add_style_pseudo_class('checked');
            else
                tab.remove_style_pseudo_class('checked');
            tab.accessible_name = tab.label;
        }
        this._gear.accessible_name = Logic.t(this.lang, 'settings');
        this._taskAdd.calendar.accessible_name = Logic.t(this.lang, 'add_task');
        this._taskAdd.box.visible = tasks;
        this._countdownAdd.box.visible = !tasks;
        for (const add of [this._taskAdd, this._countdownAdd]) {
            add.entry.hint_text = Logic.t(this.lang, add.placeholder);
            add.box.reactive = this.store.configured;
            add.entry.reactive = this.store.configured;
            add.box.opacity = this.store.configured ? 255 : 128;
        }
        this._typed();

        const focused = this._focusedRow();
        this._list.destroy_all_children();
        if (!this.store.configured)
            this._empty(true);
        else if (tasks)
            this._fillTasks();
        else
            this._fillCountdowns();
        this._focusRow(focused);

        this._showUndo();
        this._subUpdate?.();

        const status = this.store.statusText;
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
    _focusedRow() {
        const rows = this._list.get_children();
        const index = rows.findIndex(row => row.has_key_focus() || row.checkthatTick?.has_key_focus());
        return index < 0 ? null : {key: rows[index].checkthatKey, index};
    }

    _focusRow(was) {
        if (!was)
            return;
        const rows = this._list.get_children();
        const row = rows.find(r => r.checkthatKey === was.key) ?? rows[Math.min(was.index, rows.length - 1)];
        if (row?.can_focus)
            row.grab_key_focus();
    }

    _addRow(row, key) {
        row.checkthatKey = key;
        row.connect('key-focus-in', () => this._scroll.reveal(row));
        this._list.add_child(row);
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
                accessible_name: `${Logic.t(this.lang, 'mark_done')}: ${row.title}`, child: new St.Icon({icon_size: 12}),
            });
            check.set_y_align(Clutter.ActorAlign.CENTER);
            check.connect('clicked', () => {
                if (check.has_style_pseudo_class('checked'))
                    return;
                check.add_style_pseudo_class('checked');
                check.style = `background-color: ${Look.accent}; border-color: ${Look.accent};`;
                check.child.icon_name = 'object-select-symbolic';
                title.add_style_class_name('checkthat-done');
                this.store.complete(row.taskId);
            });
            line.add_child(check);
        }
        const texts = vbox({x_expand: true, y_align: Clutter.ActorAlign.CENTER});
        const title = label(row.title, {style_class: 'checkthat-row-title'});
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
        this._closeSub(true);
    }

    _closeSub(animate) {
        const sub = this._sub;
        if (!sub)
            return;
        this._sub = null;
        this._subUpdate = null;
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

    // When the menu closes, the next opening starts at the list
    reset() {
        this.summoned = false;
        this._closeSub(false);
    }

    _openTask(id) {
        const item = this.store.cache.items[id];
        if (item)
            this._openForm(id, Logic.itemForm(item));
    }

    // id: '' for a new task; first: the form as it opened, when coming back from its repeat
    _openForm(id, form, first = null) {
        if (!this.store.configured)
            return;
        const back = () => {
            this.back();
            if (!id)
                this._taskAdd.entry.grab_key_focus();
        };
        this._push(taskPage(this.lang, !id, form, first ?? form, {
            save: saved => {
                this.back();
                if (id)
                    this.store.editItem(id, saved);
                else
                    this._addTask(saved);
            },
            remove: () => {
                this.back();
                this.store.deleteItem(id);
            },
            repeat: current => this._openRepeat(id, current, first ?? form),
            back,
        }), back, first ? -1 : 1);
    }

    _openRepeat(id, form, first) {
        const back = () => this._openForm(id, form, first);
        this._push(repeatPage(this.lang, form.rrule, form.day,
            rrule => this._openForm(id, Logic.formWith(form, {rrule}), first), back), back);
    }

    _openSettings() {
        const back = () => {
            this.back();
            this._gear.grab_key_focus();
        };
        const built = settingsPage(this.lang, this.store.configured, () => {
            this.store.refresh();
            this._subUpdate?.();
            this.store.whenIdle(() => this._subUpdate?.());
        }, () => {
            this.back();
            this.openPreferences();
        }, back);
        this._push(built, back);
        this._subUpdate = () => built.update(this.store.syncText);
        this._subUpdate();
    }

    _openEvent(key) {
        const detail = this.store.eventDetail(key);
        if (!detail)
            return;
        this._push(eventPage(this.lang, detail, calendarId => {
            this.store.hideCalendar(calendarId);
            this.back();
        }, () => this.back()));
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
        this.store.onUndo = null;
        this.settings.disconnect(this._viewId);
        this.actor.destroy();
    }
}
