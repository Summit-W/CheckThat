// The pages that slide in over the list: the date for a new task, editing a task,
// a countdown, and the read-only detail of a background calendar's event. Each is
// built when it opens and gone when it closes, so they cost nothing the rest of the time.

import Clutter from 'gi://Clutter';
import St from 'gi://St';

import * as Logic from './logic.js';
import {
    FoldRow, Look, MonthGrid, When, button, chips, entry, hbox, iconButton, label, para, primaryButton,
    reminderChooser, ScrollView, spacer, switchRow, timeChooser, vbox,
} from './parts.js';

function page(title, onBack) {
    const actor = vbox({style_class: 'checkthat-page', x_expand: true});
    const head = hbox({style_class: 'checkthat-page-head', x_expand: true});
    head.add_child(iconButton('go-previous-symbolic', title, onBack));
    head.add_child(label(title, {style_class: 'checkthat-page-title', x_expand: true}));
    actor.add_child(head);
    const scroll = new ScrollView({
        style_class: 'checkthat-page-scroll', x_expand: true, y_expand: true,
        hscrollbar_policy: St.PolicyType.NEVER, vscrollbar_policy: St.PolicyType.AUTOMATIC, overlay_scrollbars: true,
    });
    const body = vbox({style_class: 'checkthat-page-body', x_expand: true});
    scroll.hold(body);
    actor.add_child(scroll);
    const buttons = hbox({style_class: 'checkthat-page-buttons', x_expand: true});
    actor.add_child(buttons);
    return {actor, body, buttons};
}

// The day, time and reminder of the task being typed in the add field.
// onApply(when) with the choice (Clear gives none), onBack() without a change.
export function datePage(lang, current, onApply, onBack) {
    const when = new When(current.day, current.minutes, current.reminder);
    const p = page(Logic.t(lang, 'date'), onBack);
    const quick = vbox({x_expand: true});
    const grid = vbox({x_expand: true});
    p.body.add_child(quick);
    p.body.add_child(grid);
    const time = new FoldRow('preferences-system-time-symbolic', Logic.t(lang, 'time'),
        () => timeChooser(lang, when, changed));
    const reminder = new FoldRow('alarm-symbolic', Logic.t(lang, 'reminder'),
        () => reminderChooser(lang, when, () => {
            reminder.close();
            changed();
        }));
    p.body.add_child(time.actor);
    p.body.add_child(reminder.actor);

    function changed() {
        quick.destroy_all_children();
        quick.add_child(chips(Logic.quickDays(new Date()).map(q => ({
            value: q.day, label: Logic.t(lang, q.key), selected: q.day === when.day,
        })), day => {
            when.setDay(day);
            changed();
        }));
        grid.destroy_all_children();
        grid.add_child(new MonthGrid(lang, when.day, day => {
            when.setDay(day);
            changed();
        }).actor);
        time.setValue(when.minutes >= 0 ? Logic.clockText(when.minutes) : Logic.t(lang, 'no_time'));
        if (time.open)
            time.close();
        reminder.setValue(when.day !== '' ? Logic.reminderLabel(when.reminder, lang) : Logic.t(lang, 'needs_date'), when.day !== '');
        reminder.update();
    }
    changed();

    p.buttons.add_child(button(Logic.t(lang, 'clear'), () => onApply(new When())));
    p.buttons.add_child(spacer());
    p.buttons.add_child(primaryButton(Logic.t(lang, 'ok'), () => onApply(when)));
    return {actor: p.actor};
}

// Editing a task: title, date, time, reminder, repeat (shown only), notes; Delete
export function taskPage(lang, form, onSave, onDelete, onBack) {
    const when = new When(form.day, form.minutes, form.reminder);
    const p = page(Logic.t(lang, 'edit_task'), onBack);
    const title = entry(Logic.t(lang, 'name'), form.title, () => save(), {style_class: 'checkthat-entry checkthat-title-entry'});
    p.body.add_child(title);

    const date = new FoldRow('x-office-calendar-symbolic', Logic.t(lang, 'date'), () => {
        const body = vbox({x_expand: true, style_class: 'checkthat-fold-body'});
        body.add_child(new MonthGrid(lang, when.day, day => {
            when.setDay(day);
            date.close();
            changed();
        }).actor);
        body.add_child(chips([{value: '', label: Logic.t(lang, 'no_date'), selected: when.day === ''}], () => {
            when.setDay('');
            date.close();
            changed();
        }));
        return body;
    });
    const time = new FoldRow('preferences-system-time-symbolic', Logic.t(lang, 'time'), () => timeChooser(lang, when, () => {
        time.close();
        changed();
    }));
    const reminder = new FoldRow('alarm-symbolic', Logic.t(lang, 'reminder'), () => reminderChooser(lang, when, () => {
        reminder.close();
        changed();
    }));
    for (const row of [date, time, reminder])
        p.body.add_child(row.actor);

    // Repeat: kept as it came from TickTick or the phone, not changed here
    const repeat = hbox({style_class: 'checkthat-setting-line checkthat-static', x_expand: true});
    repeat.add_child(new St.Icon({icon_name: 'media-playlist-repeat-symbolic', icon_size: 16, style_class: 'checkthat-setting-icon'}));
    repeat.add_child(label(Logic.t(lang, 'repeat'), {style_class: 'checkthat-setting-title'}));
    repeat.add_child(spacer());
    repeat.add_child(label(form.repeat, {style_class: 'checkthat-setting-value'}));
    p.body.add_child(repeat);

    p.body.add_child(label(Logic.t(lang, 'notes'), {style_class: 'checkthat-field-title'}));
    const notes = entry('', form.notes, null, {style_class: 'checkthat-entry checkthat-notes'});
    notes.clutter_text.single_line_mode = false;
    notes.clutter_text.line_wrap = true;
    notes.clutter_text.activatable = false;
    notes.clutter_text.min_height = 52;  // about three lines, growing with the text
    p.body.add_child(notes);

    function changed() {
        date.setValue(when.day !== '' ? Logic.dayLabel(when.day, new Date(), lang) : Logic.t(lang, 'no_date'));
        time.setValue(when.minutes >= 0 ? Logic.clockText(when.minutes) : Logic.t(lang, 'no_time'));
        reminder.setValue(when.day !== '' ? Logic.reminderLabel(when.reminder, lang) : Logic.t(lang, 'needs_date'), when.day !== '');
    }
    changed();

    function save() {
        if (title.get_text().trim() === '')
            return;
        onSave({title: title.get_text(), day: when.day, minutes: when.minutes, reminder: when.reminder, notes: notes.get_text()});
    }

    const del = button(Logic.t(lang, 'delete'), () => onDelete(), {style_class: 'button checkthat-button checkthat-destructive'});
    p.buttons.add_child(del);
    p.buttons.add_child(spacer());
    p.buttons.add_child(button(Logic.t(lang, 'cancel'), onBack));
    const ok = primaryButton(Logic.t(lang, 'save'), save);
    p.buttons.add_child(ok);
    const check = () => {
        ok.reactive = title.get_text().trim() !== '';
        ok.opacity = ok.reactive ? 255 : 128;
    };
    title.clutter_text.connect('text-changed', check);
    check();
    return {actor: p.actor, focus: title};
}

// Adding or editing a countdown: name, date, birthday, known year, reminders; Delete
export function countdownPage(lang, form, editing, onSave, onDelete, onBack) {
    const state = Object.assign({}, form);
    const p = page(Logic.t(lang, editing ? 'edit_countdown' : 'add_countdown'), onBack);
    const name = entry(Logic.t(lang, 'name'), state.name, () => save(), {style_class: 'checkthat-entry checkthat-title-entry'});
    p.body.add_child(name);

    const date = new FoldRow('x-office-calendar-symbolic', Logic.t(lang, 'date'), () => {
        const body = vbox({x_expand: true, style_class: 'checkthat-fold-body'});
        body.add_child(new MonthGrid(lang, state.day, day => {
            state.day = day;
            date.close();
            changed();
        }, true).actor);
        return body;
    });
    p.body.add_child(date.actor);
    const birthday = switchRow(Logic.t(lang, 'birthday'), state.birthday, on => {
        state.birthday = on;
        changed();
    });
    p.body.add_child(birthday.actor);
    const yearBox = vbox({x_expand: true});
    p.body.add_child(yearBox);
    const reminders = switchRow(Logic.t(lang, 'reminders'), state.reminders, on => {
        state.reminders = on;
    }, Logic.t(lang, 'countdown_reminders'));
    p.body.add_child(reminders.actor);
    p.body.add_child(label(Logic.t(lang, 'countdown_hint'), {style_class: 'checkthat-dim checkthat-small checkthat-hint'}));

    function changed() {
        date.setValue(Logic.countdownDayLabel(state.day, state.yearKnown, lang));
        // 'Známý rok' for a birthday, 'Uvést rok' for anything else
        yearBox.destroy_all_children();
        yearBox.add_child(switchRow(Logic.t(lang, state.birthday ? 'year_known' : 'give_year'), state.yearKnown, on => {
            state.yearKnown = on;
            date.setValue(Logic.countdownDayLabel(state.day, state.yearKnown, lang));
        }).actor);
        check();
    }

    function save() {
        state.name = name.get_text();
        if (state.name.trim() === '' || !state.day)
            return;
        onSave(state);
    }

    if (editing)
        p.buttons.add_child(button(Logic.t(lang, 'delete'), () => onDelete(), {style_class: 'button checkthat-button checkthat-destructive'}));
    p.buttons.add_child(spacer());
    p.buttons.add_child(button(Logic.t(lang, 'cancel'), onBack));
    const ok = primaryButton(Logic.t(lang, 'save'), save);
    p.buttons.add_child(ok);
    function check() {
        ok.reactive = name.get_text().trim() !== '' && !!state.day;
        ok.opacity = ok.reactive ? 255 : 128;
    }
    name.clutter_text.connect('text-changed', check);
    changed();
    if (!state.day)
        date.show();
    return {actor: p.actor, focus: name};
}

// A background calendar's event: read-only, with a link that hides its whole calendar
export function eventPage(lang, detail, onHide, onBack) {
    const p = page(detail.label, onBack);
    const head = hbox({x_expand: true, style_class: 'checkthat-event-head'});
    head.add_child(new St.Widget({style_class: 'checkthat-stripe-big', style: `background-color: ${detail.color};`}));
    head.add_child(para(detail.title, {style_class: 'checkthat-event-title', x_expand: true}));
    p.body.add_child(head);
    const line = (iconName, text, dim = false) => {
        if (!text)
            return;
        const row = hbox({x_expand: true, style_class: 'checkthat-event-line'});
        row.add_child(new St.Icon({icon_name: iconName, icon_size: 16, style_class: 'checkthat-setting-icon', y_align: Clutter.ActorAlign.START}));
        row.add_child(para(text, {x_expand: true, style_class: dim ? 'checkthat-dim' : ''}));
        p.body.add_child(row);
    };
    line('x-office-calendar-symbolic', detail.when);
    line('mark-location-symbolic', detail.location);
    line('media-playlist-repeat-symbolic', detail.repeat);
    line('document-edit-symbolic', detail.notes, true);

    const hide = new St.Button({
        label: Logic.t(lang, 'hide_calendar', {name: detail.calendarName}), style_class: 'checkthat-link', can_focus: true,
    });
    hide.set_x_align(Clutter.ActorAlign.START);
    hide.style = `color: ${Look.accent};`;
    hide.connect('clicked', () => onHide(detail.calendarId));
    p.buttons.add_child(hide);
    p.buttons.add_child(spacer());
    p.buttons.add_child(button(Logic.t(lang, 'close'), onBack));
    return {actor: p.actor};
}
