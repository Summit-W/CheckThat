// Managing the background calendars: their list (order, a switch for each) and the form to add
// or edit one, from an address or from an .ics file chosen in the system's window. They are kept
// on the server, so nothing here works without a connection.

import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';

import * as Logic from './logic.js';
import {page} from './pages.js';
import {
    Look, button, entry, hbox, icon, label, para, primaryButton, rowButton, spacer, switchButton, vbox,
} from './parts.js';

const COLUMNS = 8;  // colours in a row

// ── the system's window to choose a file ─────────────────────────

const PORTAL = 'org.freedesktop.portal.Desktop';

// Asks the desktop portal for an .ics file; done(name, text), done(null) when nothing was
// chosen, done(null, null, true) when it failed; returns a function that stops waiting. Everything is asynchronous: this runs inside
// the Shell, which also has to draw that window.
export function pickCalendarFile(title, done) {
    const bus = Gio.DBus.session;
    const token = `checkthat${GLib.random_int()}`;
    const path = `/org/freedesktop/portal/desktop/request/${bus.get_unique_name().slice(1).replace(/\./g, '_')}/${token}`;
    let id = 0;
    const end = (...answer) => {
        if (!id)
            return;
        bus.signal_unsubscribe(id);
        id = 0;
        done(...answer);
    };
    // (before asking, so the answer can't be missed)
    id = bus.signal_subscribe(PORTAL, 'org.freedesktop.portal.Request', 'Response', path, null, Gio.DBusSignalFlags.NONE,
        (connection, sender, object, iface, signal, params) => {
            const [response, results] = params.deep_unpack();
            const uri = response === 0 ? results.uris?.deep_unpack()[0] : null;
            if (uri)
                readFile(Gio.File.new_for_uri(uri), end);
            else
                end(null, null, response > 1);
        });
    const options = {
        handle_token: new GLib.Variant('s', token),
        filters: new GLib.Variant('a(sa(us))', [['iCalendar', [[0, '*.ics'], [0, '*.ICS']]]]),
    };
    bus.call(PORTAL, '/org/freedesktop/portal/desktop', 'org.freedesktop.portal.FileChooser', 'OpenFile',
        new GLib.Variant('(ssa{sv})', ['', title, options]), null, Gio.DBusCallFlags.NONE, -1, null, (connection, result) => {
            try {
                connection.call_finish(result);
            } catch (e) {
                console.warn(`CheckThat: ${e.message}`);
                end(null, null, true);
            }
        });
    return () => {
        if (id)
            bus.signal_unsubscribe(id);
        id = 0;
    };
}

function readFile(file, end) {
    const failed = e => {
        console.warn(`CheckThat: ${e.message}`);
        end(null, null, true);
    };
    file.query_info_async('standard::size', Gio.FileQueryInfoFlags.NONE, GLib.PRIORITY_DEFAULT, null, (f, result) => {
        try {
            const size = file.query_info_finish(result).get_size();
            // (one over the limit is refused by its size alone, unread)
            if (size > Logic.MAX_CALENDAR_SIZE) {
                end(file.get_basename(), null);
                return;
            }
        } catch (e) {
            failed(e);
            return;
        }
        file.load_contents_async(null, (f2, loaded) => {
            try {
                const [, bytes] = file.load_contents_finish(loaded);
                end(file.get_basename(), new TextDecoder().decode(bytes));
            } catch (e) {
                failed(e);
            }
        });
    });
}

// ── the list ─────────────────────────────────────────────────

// store; onOpen(id): a calendar, or '' for a new one
export function calendarsPage(lang, store, onOpen, onBack) {
    const p = page(lang, Logic.t(lang, 'background'), onBack);
    const sub = label('', {style_class: 'checkthat-dim checkthat-small checkthat-hint'});
    p.body.add_child(sub);
    const problem = para('', {style_class: 'checkthat-error checkthat-small checkthat-hint', visible: false});
    p.body.add_child(problem);
    const list = vbox({x_expand: true, style_class: 'checkthat-day-list'});
    p.body.add_child(list);
    const hint = para('', {style_class: 'checkthat-dim checkthat-small checkthat-hint'});
    p.body.add_child(hint);
    const add = button(Logic.t(lang, 'add_calendar'), () => onOpen(''), {style_class: 'button checkthat-button', x_expand: true});
    p.buttons.add_child(add);

    let shown = null;
    let dragged = null;
    let gone = false;
    p.actor.connect('destroy', () => {
        gone = true;
    });

    const failed = refused => {
        if (gone)
            return;
        problem.text = refused ? Logic.calendarProblem(refused, lang).text : '';
        problem.visible = !!refused;
    };
    const move = (id, to) => {
        const ids = Logic.movedCalendar(store.cache.calendars, id, to);
        if (ids)
            store.orderCalendars(ids, failed);
    };

    function calendarRow(row, index) {
        const line = hbox({style_class: 'checkthat-row-line', x_expand: true});
        const handle = new St.Bin({
            style_class: 'checkthat-handle', reactive: true, can_focus: true, track_hover: true, y_align: Clutter.ActorAlign.CENTER,
            child: icon('list-drag-handle-symbolic', 16, {fallback_icon_name: 'open-menu-symbolic'}),
            accessible_name: `${row.name}: ${Logic.t(lang, 'move_up')} (↑), ${Logic.t(lang, 'move_down')} (↓)`,
        });
        line.add_child(handle);
        line.add_child(new St.Widget({style_class: 'checkthat-dot', style: `background-color: ${row.color};`,
            y_align: Clutter.ActorAlign.CENTER, opacity: row.shown ? 255 : 115}));
        const texts = vbox({x_expand: true, y_align: Clutter.ActorAlign.CENTER});
        texts.add_child(label(row.name, {style_class: 'checkthat-row-title', opacity: row.shown ? 255 : 150}));
        if (row.state)
            texts.add_child(para(row.state, {style_class: row.failed ? 'checkthat-error checkthat-small' : 'checkthat-row-note'}));
        line.add_child(texts);
        const toggle = switchButton(row.shown, Logic.t(lang, 'show_calendar', {name: row.name}), on => {
            store.setCalendarShown(row.calendarId, on, refused => {
                failed(refused);
                if (refused && !gone)
                    fill(true);  // (the switch back as it was)
            });
        });
        line.add_child(toggle);
        const b = rowButton(line, () => onOpen(row.calendarId));
        b.accessible_name = `${row.name}, ${row.state}`;
        Object.assign(b, {checkthatKey: row.calendarId, checkthatHandle: handle, checkthatSwitch: toggle});

        handle.connect('key-press-event', (actor, event) => {
            const step = {[Clutter.KEY_Up]: -1, [Clutter.KEY_Down]: 1}[event.get_key_symbol()];
            if (!step)
                return Clutter.EVENT_PROPAGATE;
            move(row.calendarId, index + step);
            return Clutter.EVENT_STOP;
        });
        drag(handle, b, row.calendarId);
        return b;
    }

    // Dragged by the handle, the row takes the place under the pointer; the order is sent on release
    function drag(handle, row, id) {
        let grab = null;
        const finish = drop => {
            if (dragged !== row)
                return;
            dragged = null;
            if (grab)
                grab.dismiss();
            else
                Clutter.ungrab_pointer();
            grab = null;
            row.opacity = 255;
            if (drop)
                move(id, list.get_children().indexOf(row));
            if (!gone)
                fill();
        };
        handle.connect('button-press-event', (actor, event) => {
            if (event.get_button() !== Clutter.BUTTON_PRIMARY)
                return Clutter.EVENT_PROPAGATE;
            dragged = row;
            row.opacity = 180;
            // (Cinnamon has the older way)
            if (global.stage.grab)
                grab = global.stage.grab(handle);
            else
                Clutter.grab_pointer(handle);
            return Clutter.EVENT_STOP;
        });
        handle.connect('motion-event', (actor, event) => {
            if (dragged !== row)
                return Clutter.EVENT_PROPAGATE;
            const [ok, , y] = list.transform_stage_point(...event.get_coords());
            const rows = list.get_children();
            const to = rows.findIndex(r => y < r.get_allocation_box().y2);
            const place = !ok ? -1 : to < 0 ? rows.length - 1 : to;
            if (place >= 0 && rows[place] !== row)
                list.set_child_at_index(row, place);
            return Clutter.EVENT_STOP;
        });
        handle.connect('button-release-event', () => {
            if (dragged !== row)
                return Clutter.EVENT_PROPAGATE;
            finish(true);
            return Clutter.EVENT_STOP;
        });
        handle.connect('destroy', () => finish(false));
    }

    // Filling it again keeps the keyboard on the same part of the same row
    function fill(force = false) {
        const rows = Logic.calendarRows(store.cache.calendars, new Date(), lang);
        if (dragged || !force && JSON.stringify(rows) === shown)
            return;
        shown = JSON.stringify(rows);
        const parts = ['checkthatHandle', 'checkthatSwitch'];
        const was = list.get_children().map(r => ({
            key: r.checkthatKey, part: r.has_key_focus() ? '' : parts.find(name => r[name]?.has_key_focus()),
        })).find(r => r.part !== undefined);
        list.destroy_all_children();
        rows.forEach((row, index) => {
            const b = calendarRow(row, index);
            for (const actor of [b, b.checkthatHandle, b.checkthatSwitch])
                actor.connect('key-focus-in', () => p.scroll.reveal(b, list));
            list.add_child(b);
        });
        const now = was && list.get_children().find(r => r.checkthatKey === was.key);
        if (now)
            (was.part ? now[was.part] : now).grab_key_focus();
        if (rows.length === 0) {
            list.add_child(para(Logic.t(lang, 'connect_calendar'), {style_class: 'checkthat-field-title'}));
            hint.text = Logic.t(lang, 'background_intro');
        } else {
            hint.text = Logic.t(lang, 'calendars_hint');
        }
        sub.text = Logic.calendarsShown(store.cache.calendars, lang);
        sub.visible = rows.length > 0;
    }

    fill();
    return {actor: p.actor, focus: add, update: () => fill()};
}

// ── the form ─────────────────────────────────────────────────

// id: '' for a new calendar; pick(done): the system's window (View hides the menu for it);
// back() says whether Esc was used up by a question
export function calendarPage(lang, store, id, pick, onClose) {
    const calendar = id ? store.cache.calendars[id] : null;
    let form = Logic.calendarForm(store.cache.calendars, id);
    let file = '';
    let busy = false;
    let asking = false;
    let gone = false;
    const back = () => {
        if (asking)
            ask(null);
        else
            onClose();
    };
    const p = page(lang, Logic.t(lang, id ? 'edit_calendar' : 'add_calendar'), back);
    p.actor.connect('destroy', () => {
        gone = true;
    });
    const fieldTitle = key => {
        const l = label(Logic.t(lang, key), {style_class: 'checkthat-field-title'});
        p.body.add_child(l);
        return l;
    };
    // Under a field: a hint, or what the server refused about it
    const note = () => {
        const l = para('', {style_class: 'checkthat-small checkthat-hint'});
        p.body.add_child(l);
        l.checkthatShow = (text, wrong) => {
            l.text = text;
            l.visible = text !== '';
            l.opacity = wrong ? 255 : 170;
            l[wrong ? 'add_style_class_name' : 'remove_style_class_name']('checkthat-error');
        };
        return l;
    };

    // From an address, or from a file
    const sources = hbox({style_class: 'checkthat-switch', x_expand: true, visible: !id});
    const tabs = [false, true].map(fromFile => {
        const tab = new St.Button({
            style_class: 'checkthat-tab', x_expand: true, can_focus: true, label: Logic.t(lang, fromFile ? 'from_file' : 'from_address'),
        });
        tab.connect('clicked', () => {
            change({fromFile});
            said(null);
        });
        sources.add_child(tab);
        return tab;
    });
    p.body.add_child(sources);
    const urlTitle = fieldTitle('calendar_url');
    const url = entry('https://…/calendar.ics', form.url, () => save(), {accessible_name: Logic.t(lang, 'calendar_url')});
    url.clutter_text.connect('text-changed', () => change({url: url.get_text()}));
    p.body.add_child(url);
    const choose = button(Logic.t(lang, 'pick_file'), () => pickFile(), {style_class: 'button checkthat-button', x_expand: true});
    p.body.add_child(choose);
    const sourceNote = note();
    fieldTitle('name');
    const name = entry(id ? '' : Logic.t(lang, 'name_from_calendar'), form.name, () => save(), {accessible_name: Logic.t(lang, 'name')});
    name.clutter_text.max_length = 100;
    name.clutter_text.connect('text-changed', () => change({name: name.get_text()}));
    p.body.add_child(name);
    const nameNote = note();

    fieldTitle('color');
    const colors = vbox({x_expand: true, style_class: 'checkthat-colors'});
    const choices = Logic.calendarColors(calendar, lang);
    const dots = choices.map((choice, i) => {
        if (i % COLUMNS === 0)
            colors.add_child(hbox({x_expand: true, style_class: 'checkthat-color-row'}));
        const dot = new St.Button({
            style_class: 'checkthat-color', can_focus: true, accessible_name: choice.name,
            child: new St.Widget({style_class: 'checkthat-color-dot', style: `background-color: ${choice.color};`}),
        });
        dot.connect('clicked', () => change({color: choice.color, palette: choice.palette}));
        colors.get_last_child().add_child(dot);
        return dot;
    });
    p.body.add_child(colors);
    const colorNote = note();
    // How its events will look
    const sample = hbox({x_expand: true, style_class: 'checkthat-row checkthat-sample checkthat-row-line'});
    const stripe = new St.Widget({style_class: 'checkthat-stripe', y_align: Clutter.ActorAlign.CENTER});
    sample.add_child(stripe);
    sample.add_child(label(Logic.t(lang, 'sample_event'), {x_expand: true, style_class: 'checkthat-row-title'}));
    sample.add_child(label('9:15–10:45', {style_class: 'checkthat-row-date'}));
    p.body.add_child(sample);

    // Editing: refresh, a newer file, delete; or the question about one of them
    const actions = vbox({x_expand: true, style_class: 'checkthat-fold-body', visible: !!id});
    p.body.add_child(actions);
    const generalNote = note();

    p.buttons.add_child(spacer());
    p.buttons.add_child(button(Logic.t(lang, 'cancel'), back));
    const ok = primaryButton(Logic.t(lang, id ? 'save' : 'add'), () => save());
    p.buttons.add_child(ok);

    function change(changes) {
        form = Logic.formWith(form, changes);
        show();
    }

    function show() {
        tabs.forEach((tab, i) => tab[form.fromFile === (i === 1) ? 'add_style_pseudo_class' : 'remove_style_pseudo_class']('checked'));
        urlTitle.visible = url.visible = !form.fromFile;
        choose.visible = !id && form.fromFile;
        choose.label = form.fileName || Logic.t(lang, 'pick_file');
        dots.forEach((dot, i) => {
            const on = Logic.sameColor(choices[i], form);
            dot.style = on ? `border-color: ${Look.accent};` : null;
            dot.accessible_name = choices[i].name + (on ? ' ✓' : '');
        });
        stripe.style = `background-color: ${form.color};`;
        ok.reactive = !busy && Logic.calendarFormReady(form);
        ok.opacity = ok.reactive ? 255 : 128;
        choose.reactive = !busy;
        actions.reactive = !busy;
        actions.opacity = busy ? 128 : 255;
    }

    // What was refused, at the field it is about; null clears it
    function said(problem) {
        const at = field => problem?.field === field ? problem.text : '';
        const hint = form.fromFile ? (id ? '' : Logic.t(lang, 'file_hint')) : Logic.t(lang, 'calendar_url_hint');
        sourceNote.checkthatShow(at('source') || hint, !!at('source'));
        nameNote.checkthatShow(at('name'), true);
        colorNote.checkthatShow(at('color'), true);
        generalNote.checkthatShow(at(''), true);
        const wrong = {source: sourceNote, name: nameNote, color: colorNote, '': generalNote}[problem?.field];
        if (wrong)
            p.scroll.reveal(wrong);
    }

    // call(done) asks the server; the form stays as it is unless it went well
    function send(call, after) {
        if (busy)
            return;
        busy = true;
        said(null);
        show();
        call(refused => {
            if (gone)
                return;
            busy = false;
            show();
            if (refused)
                said(Logic.calendarProblem(refused, lang));
            else
                after();
        });
    }

    function save() {
        if (busy || !Logic.calendarFormReady(form))
            return;
        if (!id) {
            send(done => store.addCalendar(form, file, done), onClose);
            return;
        }
        const now = store.cache.calendars[id];
        const changes = now ? Logic.calendarChanges(form, now) : {};
        if (Object.keys(changes).length === 0)
            onClose();
        else
            send(done => store.changeCalendar(id, changes, done), onClose);
    }

    function pickFile() {
        if (busy)
            return;
        pick((fileName, text, failed) => {
            if (gone)
                return;
            if (failed) {
                said({field: 'source', text: Logic.calendarError('other', lang)});
            } else if (fileName !== null && (text === null || Logic.byteLength(text) > Logic.MAX_CALENDAR_SIZE)) {
                said(Logic.calendarProblem({status: 413, code: 'too_large'}, lang));
            } else if (fileName !== null && id) {
                const replace = () => send(done => store.uploadCalendar(id, text, done), () => {
                    change({fromFile: true});
                    said(null);
                    buildActions();
                });
                // The downloads from its address end with that: not without asking
                if (form.fromFile)
                    replace();
                else
                    ask({text: Logic.t(lang, 'replace_address'), yes: Logic.t(lang, 'upload_newer'), run: replace});
            } else if (fileName !== null) {
                file = text;
                said(null);
                change({fileName});
                if (name.get_text().trim() === '')
                    name.text = Logic.calendarNameOf(text, fileName);
            }
        });
    }

    const wide = (text, onClick, style = '') => button(text, () => !busy && onClick(), {style_class: `button checkthat-button ${style}`, x_expand: true});

    function buildActions() {
        actions.destroy_all_children();
        if (!form.fromFile) {
            actions.add_child(wide(Logic.t(lang, 'refresh_now'), () => send(done => store.refreshCalendar(id, done), () => {})));
        }
        actions.add_child(wide(Logic.t(lang, 'upload_newer'), pickFile));
        actions.add_child(wide(Logic.t(lang, 'delete'), () => ask({
            text: `${Logic.t(lang, 'delete_calendars', {n: 1})} ${Logic.t(lang, 'delete_calendars_hint')}`,
            yes: Logic.t(lang, 'delete'),
            run: () => send(done => store.deleteCalendar(id, done), onClose),
        }), 'checkthat-destructive'));
        for (const child of actions.get_children())
            child.connect('key-focus-in', () => p.scroll.reveal(child, actions));
    }

    // question: {text, yes, run}; null: back to the buttons
    function ask(question) {
        asking = !!question;
        p.buttons.visible = !asking;
        if (!question) {
            buildActions();
            actions.get_first_child().grab_key_focus();
            return;
        }
        actions.destroy_all_children();
        actions.add_child(para(question.text, {style_class: 'checkthat-hint'}));
        actions.add_child(wide(question.yes, () => {
            ask(null);
            question.run();
        }, 'checkthat-destructive'));
        const no = wide(Logic.t(lang, 'cancel'), () => ask(null));
        actions.add_child(no);
        no.connect('key-focus-in', () => p.scroll.reveal(no, actions));
        no.grab_key_focus();
    }

    for (const field of [url, name])
        field.clutter_text.connect('key-focus-in', () => p.scroll.reveal(field));
    for (const dot of dots)
        dot.connect('key-focus-in', () => p.scroll.reveal(colors));
    if (id)
        buildActions();
    said(null);
    show();
    return {actor: p.actor, focus: id ? name : url, back};
}
