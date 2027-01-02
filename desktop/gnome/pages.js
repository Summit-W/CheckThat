// What the panels from below hold (sheet.js): the form of a task with its repeat, a countdown, a day of the
// calendar, the read-only detail of a background calendar's event; and the pages of the settings. Each is built
// when it opens and gone when it closes, so they cost nothing the rest of the time.

import Clutter from 'gi://Clutter';
import St from 'gi://St';

import * as Logic from './logic.js';
import {
    FoldRow, Look, MomentRow, MonthGrid, ScrollView, button, chips, choiceRow, entry, hbox, icon, iconButton, label, numberEntry, para,
    primaryButton, reminderChooser, rowButton, switchRow, vbox,
} from './parts.js';

export function page(lang, title, onBack) {
    const actor = vbox({style_class: 'checkthat-page', x_expand: true});
    const head = hbox({style_class: 'checkthat-page-head', x_expand: true});
    head.add_child(iconButton('go-previous-symbolic', Logic.t(lang, 'back'), onBack));
    head.add_child(label(title, {style_class: 'checkthat-page-title', x_expand: true}));
    actor.add_child(head);
    const scroll = new ScrollView({
        style_class: 'checkthat-page-scroll', x_expand: true, y_expand: true,
        hscrollbar_policy: St.PolicyType.NEVER, vscrollbar_policy: St.PolicyType.AUTOMATIC, overlay_scrollbars: true,
    });
    const body = vbox({style_class: 'checkthat-page-body', x_expand: true});
    scroll.holdOwn(body);
    actor.add_child(scroll);
    const buttons = hbox({style_class: 'checkthat-page-buttons', x_expand: true});
    actor.add_child(buttons);
    return {actor, body, buttons, scroll};
}

// The content of a panel: its name and the cross, what scrolls, and the buttons
function sheet(lang, title, onClose) {
    const p = page(lang, title, onClose);
    const head = p.actor.get_first_child();
    head.destroy_all_children();
    const name = para(title, {style_class: 'checkthat-page-title', x_expand: true, y_align: Clutter.ActorAlign.CENTER});
    head.add_child(name);
    const cross = iconButton('window-close-symbolic', Logic.t(lang, 'close'), onClose);
    cross.set_y_align(Clutter.ActorAlign.START);
    head.add_child(cross);
    p.scroll.style_class = 'checkthat-sheet-scroll';
    return {...p, head, name};
}

// Closes what is unfolded in the rows; true when something was
function foldAll(rows) {
    const open = rows.filter(row => row.open);
    for (const row of open) {
        row.close();
        (row.button ?? row.dayButton).grab_key_focus();
    }
    return open.length > 0;
}

// The whole form of a task, the same for a new one and for editing: title, all day, start,
// end, repeat, reminder, note. A new task's dates follow the text of its title until one is
// picked here (as in the app).
// form: from Logic.newForm or Logic.itemForm; first: the form as it opened
// on: {save(form), remove() (editing only), repeat(form), back()}
export function taskPage(lang, isNew, form, first, on) {
    const p = sheet(lang, Logic.t(lang, isNew ? 'add_task' : 'edit_task'), on.back);
    const title = entry(Logic.t(lang, 'name'), form.title, () => save(), {style_class: 'checkthat-entry checkthat-title-entry'});
    p.body.add_child(title);
    const recognized = label('', {style_class: 'checkthat-dim checkthat-small checkthat-recognized'});
    p.body.add_child(recognized);

    // A change of the dates by hand; from then on the title no longer moves them
    const change = next => {
        form = Logic.formWith(next, {manual: true});
        changed();
    };

    const allDayBox = vbox({x_expand: true});
    p.body.add_child(allDayBox);
    const start = new MomentRow(lang, Logic.t(lang, 'start'), {
        noDate: true,
        onDay: day => change(Logic.formWithStart(form, day, form.minutes)),
        onMinutes: minutes => change(Logic.formWithStart(form, form.day, minutes)),
    });
    p.body.add_child(start.actor);
    const addEnd = new FoldRow('x-office-calendar-symbolic', Logic.t(lang, 'end'), null, () => {
        change(Logic.formWithEnd(form, true));
        end.dayButton.grab_key_focus();
    });
    p.body.add_child(addEnd.actor);
    const end = new MomentRow(lang, Logic.t(lang, 'end'), {
        onDay: day => change(Logic.formWith(form, {endDay: day})),
        onMinutes: minutes => change(Logic.formWith(form, {endMinutes: minutes})),
        onRemove: () => {
            end.close();
            change(Logic.formWithEnd(form, false));
            addEnd.button.grab_key_focus();
        },
    });
    p.body.add_child(end.actor);
    const problem = label(Logic.t(lang, 'end_before_start'), {style_class: 'checkthat-error checkthat-small checkthat-recognized'});
    p.body.add_child(problem);

    const repeat = new FoldRow('media-playlist-repeat-symbolic', Logic.t(lang, 'repeat'), null, () => on.repeat(form));
    p.body.add_child(repeat.actor);
    const reminder = new FoldRow('alarm-symbolic', Logic.t(lang, 'reminder'),
        () => reminderChooser(lang, Logic.reminderChoices(form, first), form.reminder, key => {
            form = Logic.formWith(form, {reminder: key});
            reminder.close();
            reminder.button.grab_key_focus();
            changed();
        }));
    p.body.add_child(reminder.actor);

    const notes = entry(Logic.t(lang, 'note'), form.notes, null, {style_class: 'checkthat-entry checkthat-notes'});
    notes.accessible_name = Logic.t(lang, 'note');
    notes.clutter_text.single_line_mode = false;
    notes.clutter_text.line_wrap = true;
    notes.clutter_text.activatable = false;
    notes.clutter_text.min_height = 52;  // about three lines, growing with the text
    p.body.add_child(notes);

    if (!isNew)
        p.buttons.add_child(button(Logic.t(lang, 'delete'), () => on.remove(), {style_class: 'button checkthat-button checkthat-destructive'}));
    if (isNew)
        p.buttons.add_child(button(Logic.t(lang, 'cancel'), on.back));
    const ok = primaryButton(Logic.t(lang, 'save'), () => save());
    p.buttons.add_child(ok);

    let allDayShown = null;
    function changed() {
        const dated = form.day !== '';
        const allDay = form.minutes < 0;
        if (allDay !== allDayShown) {
            const focused = allDayBox.get_first_child()?.has_key_focus();
            allDayShown = allDay;
            allDayBox.destroy_all_children();
            const row = switchRow(Logic.capitalized(Logic.t(lang, 'all_day')), allDay,
                turnedOn => change(Logic.formWithAllDay(form, turnedOn, new Date())));
            allDayBox.add_child(row.actor);
            if (focused)
                row.actor.grab_key_focus();
        }
        const found = isNew ? Logic.formRecognized(form, new Date(), lang) : '';
        recognized.text = `${Logic.t(lang, 'recognized')} ${found}`;
        recognized.visible = found !== '';
        start.setValue(form.day, form.minutes);
        end.setValue(form.endDay, form.endMinutes);
        end.actor.visible = form.endDay !== '';
        addEnd.actor.visible = form.endDay === '';
        const needsDate = Logic.t(lang, 'needs_date');
        addEnd.setValue(dated ? Logic.t(lang, 'add') : needsDate, dated);
        repeat.setValue(dated ? Logic.repeatText(form.rrule, lang) : needsDate, dated);
        reminder.setValue(dated ? Logic.reminderLabel(form.reminder, lang) : needsDate, dated);
        reminder.update();
        const wrong = Logic.formProblem(form);
        problem.visible = wrong === 'end';
        ok.reactive = wrong === '';
        ok.opacity = ok.reactive ? 255 : 128;
    }

    function save() {
        if (Logic.formProblem(form) === '')
            on.save(form);
    }

    title.clutter_text.connect('text-changed', () => {
        const text = title.get_text();
        form = isNew ? Logic.formWithText(form, text, new Date(), lang) : Logic.formWith(form, {title: text});
        changed();
    });
    notes.clutter_text.connect('text-changed', () => {
        form = Logic.formWith(form, {notes: notes.get_text()});
    });
    changed();
    return {
        ...p, focus: title,
        fold: () => foldAll([start, end, reminder]),
        unsaved: () => JSON.stringify(form) !== JSON.stringify(first),
        setRepeat: rrule => {
            form = Logic.formWith(form, {rrule});
            changed();
        },
        repeat: repeat.button,
    };
}

// How a task that starts on `day` repeats and until when; onApply(rrule) with OK
export function repeatPage(lang, rrule, day, onApply, onBack) {
    let panel = Logic.repeatPanel(rrule || null, day);
    const p = sheet(lang, Logic.t(lang, 'repeat'), onBack);
    const change = changes => {
        panel = Logic.panelWith(panel, changes);
        render();
    };
    const choices = vbox({x_expand: true});
    const details = vbox({x_expand: true, style_class: 'checkthat-fold-body'});
    p.body.add_child(choices);
    p.body.add_child(details);

    function setEnd(kind) {
        change({until: kind === 'until' ? panel.until || day : '', count: kind === 'count' ? panel.count || 10 : 0});
    }

    // Every choice as a row of its own, ticked when chosen
    function renderChoices() {
        choices.destroy_all_children();
        for (const key of ['never', 'DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY', 'custom']) {
            rows[key] = choiceRow(Logic.t(lang, `repeat_${key}`), panel.choice === key, () => {
                change({choice: key});
                rows[key].grab_key_focus();
            });
            choices.add_child(rows[key]);
        }
    }
    const rows = {};

    function render() {
        renderChoices();
        details.destroy_all_children();
        if (panel.choice === 'never')
            return;
        const own = panel.choice === 'custom';
        if (own) {
            // 'Každý 2. týden'
            const every = hbox({x_expand: true, style_class: 'checkthat-other-time'});
            const before = label('');
            const units = vbox({x_expand: true});
            const showUnits = () => {
                before.text = Logic.t(lang, `every_${panel.freq}`, null, panel.interval);
                units.destroy_all_children();
                units.add_child(chips(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].map(freq => ({
                    value: freq, selected: freq === panel.freq, label: Logic.t(lang, `unit_${freq}`, null, panel.interval),
                })), freq => change({freq})));
            };
            every.add_child(before);
            every.add_child(numberEntry(panel.interval, Logic.t(lang, 'repeat_custom'), interval => {
                panel = Logic.panelWith(panel, {interval});
                showUnits();
            }));
            const after = Logic.t(lang, 'after_interval');
            if (after)
                every.add_child(label(after));
            showUnits();
            details.add_child(every);
            details.add_child(units);
        }
        if (panel.choice === 'WEEKLY' || (own && panel.kept === '' && panel.freq === 'WEEKLY')) {
            const week = hbox({style_class: 'checkthat-week'});
            Logic.t(lang, 'weekdays').forEach((name, i) => {
                const on = panel.weekdays.includes(i);
                const b = new St.Button({label: name, style_class: 'checkthat-day checkthat-weekday-pick', can_focus: true,
                    accessible_name: Logic.t(lang, 'weekdays_long')[i]});
                if (on) {
                    b.add_style_pseudo_class('checked');
                    b.style = `background-color: ${Look.accent}; color: #ffffff;`;
                }
                b.connect('clicked', () => {
                    panel = Logic.panelWithWeekday(panel, i);
                    render();
                });
                week.add_child(b);
            });
            details.add_child(week);
        }
        details.add_child(label(Logic.t(lang, 'repeat_end'), {style_class: 'checkthat-field-title'}));
        const kind = panel.count > 0 ? 'count' : panel.until !== '' ? 'until' : 'never';
        details.add_child(chips(['never', 'until', 'count'].map(key => ({
            value: key, selected: key === kind, label: Logic.t(lang, `repeat_${key}`),
        })), setEnd));
        if (kind === 'until')
            details.add_child(new MonthGrid(lang, panel.until, until => change({until: until < day ? day : until, count: 0})).actor);
        else if (kind === 'count')
            details.add_child(numberEntry(panel.count, Logic.t(lang, 'repeat_count'), count => {
                panel = Logic.panelWith(panel, {count});
            }));
    }
    render();

    p.buttons.add_child(button(Logic.t(lang, 'cancel'), onBack));
    p.buttons.add_child(primaryButton(Logic.t(lang, 'ok'), () => onApply(Logic.panelRule(panel, day))));
    return {...p, focus: rows[panel.choice], unsaved: () => true};
}

// How far ahead the tasks and the background calendars show in each tab, on this computer;
// ranges {tasks, background, calendar}, onPick(key, range)
export function visibilityPage(lang, ranges, onPick, onBack) {
    const p = page(lang, Logic.t(lang, 'visibility'), onBack);
    const row = (key, title) => {
        const fold = new FoldRow(null, Logic.t(lang, title), () => {
            const body = vbox({x_expand: true});
            for (const range of Logic.ranges(title === 'background')) {
                body.add_child(choiceRow(Logic.rangeText(range, lang), range === ranges[key], () => {
                    ranges = {...ranges, [key]: range};
                    onPick(key, range);
                    fold.close();
                    fold.button.grab_key_focus();
                    fold.setValue(Logic.rangeText(range, lang));
                }));
            }
            return body;
        }, null, true);
        fold.setValue(Logic.rangeText(ranges[key], lang));
        p.body.add_child(fold.actor);
        return fold;
    };
    const tab = title => p.body.add_child(label(Logic.t(lang, 'tab_named', {name: Logic.t(lang, title)}), {style_class: 'checkthat-field-title'}));
    tab('agenda');
    const first = row('tasks', 'title');
    row('background', 'background');
    tab('title_calendar');
    row('calendar', 'background');
    return {actor: p.actor, focus: first.button};
}

// The settings: visibility, the background calendars, syncing, and the way to the system's own window with the
// server, language and look. update(text, calendars) shows how the last sync went and how many
// calendars are shown.
export function settingsPage(lang, configured, {eye, calendars: calendarsIcon}, onVisibility, onCalendars, onMore, onBack) {
    const p = page(lang, Logic.t(lang, 'settings'), onBack);
    const settingRow = (picture, title, sub, onClick) => {
        const line = hbox({style_class: 'checkthat-setting-line', x_expand: true});
        line.add_child(typeof picture === 'string' ? icon(picture, 16, {style_class: 'checkthat-setting-icon'}) : picture);
        const texts = vbox({x_expand: true, y_align: Clutter.ActorAlign.CENTER});
        texts.add_child(label(title, {style_class: 'checkthat-setting-title'}));
        const under = para(sub, {style_class: 'checkthat-dim checkthat-small'});
        texts.add_child(under);
        line.add_child(texts);
        line.add_child(icon('pan-end-symbolic', 12, {style_class: 'checkthat-setting-icon'}));
        const row = rowButton(line, onClick, 'checkthat-row checkthat-setting');
        row.accessible_name = title;
        p.body.add_child(row);
        return {row, under};
    };
    const visibility = settingRow(eye, Logic.t(lang, 'visibility'), ['agenda', 'title_calendar'].map(key => Logic.t(lang, key)).join(' · '), onVisibility);
    const calendars = settingRow(calendarsIcon, Logic.t(lang, 'background'), '', onCalendars);
    calendars.row.reactive = configured;
    calendars.row.opacity = configured ? 255 : 128;
    settingRow('emblem-system-symbolic', Logic.t(lang, 'more_settings'),
        ['server', 'language', 'look'].map(key => Logic.t(lang, key)).join(' · '), onMore);
    const update = shown => {
        calendars.under.text = shown;
        calendars.row.accessible_name = `${Logic.t(lang, 'background')}: ${shown}`;
    };
    return {actor: p.actor, focus: visibility.row, update};
}

// Adding or editing a countdown: name, date, birthday, known year, reminders; Delete
export function countdownPage(lang, form, editing, onSave, onDelete, onBack) {
    const state = Object.assign({}, form);
    const p = sheet(lang, Logic.t(lang, editing ? 'edit_countdown' : 'add_countdown'), onBack);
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
    else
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
    const first = JSON.stringify([state, name.get_text()]);
    return {
        ...p, focus: name,
        fold: () => !!state.day && foldAll([date]),
        unsaved: () => JSON.stringify([state, name.get_text()]) !== first,
    };
}

// A background calendar's event, read-only: when, where, how it repeats, its description; below,
// hiding its whole calendar and a new task with its title and time
export function eventPage(lang, detail, onHide, onTask, onBack) {
    const p = sheet(lang, detail.title, onBack);
    const from = hbox({x_expand: true, style_class: 'checkthat-event-line'});
    from.add_child(new St.Widget({style_class: 'checkthat-dot', style: `background-color: ${detail.color};`, y_align: Clutter.ActorAlign.CENTER}));
    from.add_child(label(detail.label, {x_expand: true, style_class: 'checkthat-dim'}));
    p.body.add_child(from);
    const line = (name, text) => {
        if (!text)
            return;
        const row = hbox({x_expand: true, style_class: 'checkthat-event-line'});
        row.add_child(label(Logic.t(lang, name), {style_class: 'checkthat-event-label checkthat-dim', y_align: Clutter.ActorAlign.START}));
        row.add_child(para(text, {x_expand: true}));
        p.body.add_child(row);
    };
    line('time', detail.when);
    line('place', detail.location);
    line('repeat', detail.repeat);
    line('note', detail.notes);
    p.buttons.add_child(button(Logic.t(lang, 'hide_calendar'), () => onHide(detail.calendarId)));
    p.buttons.add_child(primaryButton(Logic.t(lang, 'create_task'), onTask));
    return p;
}

// An open day of the calendar: its name, the field that adds to it, and what is on it
// list: its rows; undo: the bar to take a change back. The calendar above stays in reach, so it has always the same height
export function dayPage(lang, title, field, list, undo, onBack) {
    const p = sheet(lang, title, onBack);
    p.actor.insert_child_at_index(field.box, 1);
    const area = new St.Widget({layout_manager: new Clutter.BinLayout(), x_expand: true, y_expand: true});
    const scroll = p.scroll;
    p.body.add_child(list.actor);
    list.scroll = scroll;
    p.actor.remove_child(scroll);
    area.add_child(scroll);
    area.add_child(undo);
    p.actor.insert_child_at_index(area, 2);
    return {...p, focus: field.entry, aside: true};
}
