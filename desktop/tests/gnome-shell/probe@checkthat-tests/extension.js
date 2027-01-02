// Only for the tests (test_gnome.py → run.sh): inside a headless GNOME Shell, drives
// the CheckThat extension the way a user would, takes screenshots of the menu, and
// writes what it saw to the log as 'PROBE RESULT {json}', then 'PROBE DONE'.
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Shell from 'gi://Shell';
import St from 'gi://St';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {fakePortal} from './portal.js';

const SHOTS = GLib.getenv('CHECKTHAT_SHOTS') || '';
const wait = ms => new Promise(resolve => GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
    resolve();
    return GLib.SOURCE_REMOVE;
}));

async function shot(name, indicator) {
    if (!SHOTS)
        return;
    const [x, y] = indicator.menu.actor.get_transformed_position();
    const [w, h] = indicator.menu.actor.get_transformed_size();
    const file = Gio.File.new_for_path(`${SHOTS}/${name}.png`);
    const stream = file.replace(null, false, Gio.FileCreateFlags.NONE, null);
    const shooter = new Shell.Screenshot();
    await new Promise((resolve, reject) => shooter.screenshot_area(Math.max(0, x - 8), 0, w + 16, y + h + 8, stream, (o, res) => {
        try {
            shooter.screenshot_area_finish(res);
            resolve();
        } catch (e) {
            reject(e);
        }
    }));
    stream.close(null);
}

function press(keyval) {
    const keyboard = Clutter.get_default_backend().get_default_seat().create_virtual_device(Clutter.InputDeviceType.KEYBOARD_DEVICE);
    keyboard.notify_keyval(GLib.get_monotonic_time(), keyval, Clutter.KeyState.PRESSED);
    keyboard.notify_keyval(GLib.get_monotonic_time(), keyval, Clutter.KeyState.RELEASED);
}

// Keys held down (modifiers), one pressed, all let go
function combo(held, keyval) {
    const keyboard = Clutter.get_default_backend().get_default_seat().create_virtual_device(Clutter.InputDeviceType.KEYBOARD_DEVICE);
    for (const key of held)
        keyboard.notify_keyval(GLib.get_monotonic_time(), key, Clutter.KeyState.PRESSED);
    keyboard.notify_keyval(GLib.get_monotonic_time(), keyval, Clutter.KeyState.PRESSED);
    keyboard.notify_keyval(GLib.get_monotonic_time(), keyval, Clutter.KeyState.RELEASED);
    for (const key of held.reverse())
        keyboard.notify_keyval(GLib.get_monotonic_time(), key, Clutter.KeyState.RELEASED);
}

// A real click of the mouse in the middle of an actor
async function click(actor) {
    const [x, y] = actor.get_transformed_position();
    const [w, h] = actor.get_transformed_size();
    const pointer = Clutter.get_default_backend().get_default_seat().create_virtual_device(Clutter.InputDeviceType.POINTER_DEVICE);
    pointer.notify_absolute_motion(GLib.get_monotonic_time(), x + w / 2, y + h / 2);
    await wait(100);
    pointer.notify_button(GLib.get_monotonic_time(), Clutter.BUTTON_PRIMARY, Clutter.ButtonState.PRESSED);
    await wait(50);
    pointer.notify_button(GLib.get_monotonic_time(), Clutter.BUTTON_PRIMARY, Clutter.ButtonState.RELEASED);
    await wait(100);
}

// The mouse off the list, so that the ticked rows may leave
async function away() {
    Clutter.get_default_backend().get_default_seat().create_virtual_device(Clutter.InputDeviceType.POINTER_DEVICE)
        .notify_absolute_motion(GLib.get_monotonic_time(), 5, global.stage.height - 5);
    await wait(100);
}

// The wheel turned `notches` weeks down over an actor, at once; or a touchpad: `steps` of `dy` px, then let go
async function wheel(actor, notches, steps = 0, dy = 0, held = null) {
    const [x, y] = actor.get_transformed_position();
    const [w, h] = actor.get_transformed_size();
    const pointer = Clutter.get_default_backend().get_default_seat().create_virtual_device(Clutter.InputDeviceType.POINTER_DEVICE);
    const now = () => GLib.get_monotonic_time();
    pointer.notify_absolute_motion(now(), x + w / 2, y + h / 4);
    await wait(100);
    for (let i = 0; i < Math.abs(notches); i++)
        pointer.notify_discrete_scroll(now(), notches > 0 ? Clutter.ScrollDirection.DOWN : Clutter.ScrollDirection.UP, Clutter.ScrollSource.WHEEL);
    for (let i = 0; i < steps; i++) {
        pointer.notify_scroll_continuous(now(), 0, dy, Clutter.ScrollSource.FINGER, Clutter.ScrollFinishFlags.NONE);
        await wait(30);
    }
    if (steps) {
        held?.();
        await wait(150);  // (held still: it isn't a push)
        pointer.notify_scroll_continuous(now(), 0, 0, Clutter.ScrollSource.FINGER, Clutter.ScrollFinishFlags.VERTICAL);
    }
}

// Until it is true, at most `ms`; how long it took
async function until(ms, done) {
    const start = GLib.get_monotonic_time() / 1000;
    while (!done() && GLib.get_monotonic_time() / 1000 - start < ms)
        await wait(50);
    return GLib.get_monotonic_time() / 1000 - start;
}

// Pressed in the middle of an actor, moved down by dy in small steps, let go
async function drag(actor, dy) {
    const [x, y] = actor.get_transformed_position();
    const [w, h] = actor.get_transformed_size();
    const pointer = Clutter.get_default_backend().get_default_seat().create_virtual_device(Clutter.InputDeviceType.POINTER_DEVICE);
    const now = () => GLib.get_monotonic_time();
    pointer.notify_absolute_motion(now(), x + w / 2, y + h / 2);
    await wait(100);
    pointer.notify_button(now(), Clutter.BUTTON_PRIMARY, Clutter.ButtonState.PRESSED);
    for (let i = 1; i <= 8; i++) {
        await wait(40);
        pointer.notify_absolute_motion(now(), x + w / 2, y + h / 2 + dy * i / 8);
    }
    await wait(100);
    pointer.notify_button(now(), Clutter.BUTTON_PRIMARY, Clutter.ButtonState.RELEASED);
    await wait(100);
}

// Everything under an actor, itself included
const within = actor => [actor, ...actor.get_children().flatMap(within)];
// The button (or row) of a page by what a screen reader says or by its label
const named = (view, text) => within(view._sub).find(a => a.can_focus && ((a.accessible_name ?? '').startsWith(text) || a.label === text));

const titles = indicator => indicator.store.rows.filter(r => !r.placeholder).map(r => r.title);

async function run() {
    let indicator = null;
    for (let i = 0; i < 60 && !indicator; i++) {
        await wait(500);
        indicator = Main.panel.statusArea['checkthat@summit-w'] ?? null;
    }
    if (!indicator)
        throw new Error('no CheckThat icon in the top bar');
    for (let i = 0; i < 40 && !indicator.store.lastSync; i++)
        await wait(250);
    const view = indicator.view;
    const seen = {
        badge: indicator._count.visible ? indicator._count.text : '',
        rows: titles(indicator),
        groups: indicator.store.rows.map(r => r.group),
    };

    indicator.menu.open();
    await wait(1200);
    await shot('1-list', indicator);

    // A new task from the add field, with Enter
    view._taskAdd.entry.text = 'From GNOME Shell';
    view._taskAdd.entry.clutter_text.emit('activate');
    await wait(1500);
    seen.afterAdd = titles(indicator);
    seen.outboxAfterAdd = indicator.store.outbox.length;

    // Ticking the first one off, with the mouse (the row itself must not open)
    const firstRow = view._list.get_children().find(c => c.has_style_class_name('checkthat-row'));
    const check = firstRow.child.get_children()[0];
    seen.ticked = indicator.store.rows.find(r => !r.placeholder && !r.stripe)?.title;
    await click(check);
    seen.pageAfterTick = !!view._sub;
    await wait(1500);
    seen.whileWaiting = titles(indicator);
    seen.badgeAfterTick = indicator._count.visible ? indicator._count.text : '';
    await shot('2-waiting', indicator);
    await wait(5000);
    seen.underTheMouse = titles(indicator).includes(seen.ticked);
    await away();
    await until(3000, () => !titles(indicator).includes(seen.ticked));
    seen.afterTick = titles(indicator);

    // A click on a row opens it for editing
    const row = view._list.get_children().find(c => c.has_style_class_name('checkthat-row'));
    await click(row);
    await wait(500);
    seen.rowOpens = !!view._sub;
    view.back();
    await wait(500);

    indicator._settings.set_string('language', 'cs');
    await wait(400);
    // A delete taken back
    const present = indicator.store.rows.find(r => r.title === 'Buy a present');
    indicator.store.deleteItem(present.taskId);
    await wait(1000);
    seen.undone = indicator.store.undo?.text ?? '';
    await shot('2-undo', indicator);
    await click(view._undo.checkthatButton);
    await wait(700);
    seen.afterUndo = titles(indicator);

    // The form of a new task, with what was typed: an end, a repeat, then Esc goes back
    // from the repeat to the form, and from the form to the list
    view._taskAdd.entry.text = 'Rehearsal zítra 18:00';
    seen.recognized = view._recognized.text;
    await click(view._taskAdd.calendar);
    await wait(700);
    await shot('2-form', indicator);
    await click(named(view, 'Konec'));
    const endTime = within(view._sub).filter(a => a.label === '19:00' && a.can_focus).at(-1);
    await click(endTime);
    await wait(200);
    await click(named(view, '9:00'));
    await wait(200);
    seen.endBeforeStart = within(view._sub).some(a => a.visible && a.text === 'Konec je před začátkem');
    await click(within(view._sub).filter(a => a.label === '9:00' && a.can_focus).at(-1));
    await wait(200);
    const other = within(view._sub).find(a => a.hint_text?.endsWith('…'));
    other.text = '20:30';
    other.clutter_text.emit('activate');
    await wait(200);
    await click(named(view, 'Opakování'));
    await wait(500);
    await click(named(view, 'Týdně'));
    await wait(200);
    await shot('2-repeat', indicator);
    // (the panel has grown with what the choice added)
    const {body, scroll} = view._sheets.top.shown;
    const repeatWhole = body.height > 300 && body.height <= scroll.height + 1;
    press(Clutter.KEY_Escape);
    await wait(500);
    seen.repeatWhole = repeatWhole;
    seen.escFromRepeat = !!named(view, 'Opakování: Nikdy');
    await click(named(view, 'Opakování'));
    await wait(500);
    await click(named(view, 'Týdně'));
    await click(named(view, 'OK'));
    await wait(500);
    seen.repeat = named(view, 'Opakování')?.accessible_name.split(': ')[1] ?? '';
    await click(named(view, 'Uložit'));
    await wait(1200);

    view._openForm('', view._typedForm());
    await wait(700);
    press(Clutter.KEY_Escape);
    await wait(700);
    seen.escBack = !view._sub && indicator.menu.isOpen;

    const task = indicator.store.rows.find(r => !r.stripe && !r.placeholder);
    view._openTask(task.taskId);
    await wait(700);
    await shot('3-task', indicator);
    view.back();
    await wait(500);

    const event = indicator.store.rows.find(r => r.stripe);
    if (event) {
        view._openEvent(event.taskId);
        await wait(700);
        await shot('4-event', indicator);
        view.back();
        await wait(500);
    }

    // The logo: a click syncs, winds up, bangs and shows the tick; without a server it ends
    // crossed out, and only then the status tells why
    const {Look} = await import(`${indicator._extension.dir.get_uri()}/parts.js`);
    const still = Look.still;   // (the Shell switches animations off without a graphics card)
    Look.still = () => false;
    const logo = view._logo;
    seen.logoName = logo.actor.accessible_name;
    const playLogo = async name => {
        await click(logo.actor);
        const phases = [];
        let told = false;
        for (let i = 0; i < 120 && logo._logo.run; i++) {
            const {kind, answer} = logo._logo.run;
            const phase = `${kind} ${answer < 0 ? 'waits' : 'answered'}`;
            if (phases[phases.length - 1] !== phase)
                phases.push(phase);
            told ||= view._status.visible;
            if (SHOTS && [30, 42, 50, 60].includes(i))
                await shot(`13-logo-${name}-${i}`, indicator);
            await wait(50);
        }
        return {phases, told, status: view._status.text, problem: logo._logo.problem, playing: logo._frames.is_playing(),
            name: logo.actor.accessible_name};
    };
    seen.logoGood = await playLogo('good');
    const url = indicator.store.serverUrl;
    indicator.store.serverUrl = 'http://127.0.0.1:9';
    seen.logoOffline = await playLogo('offline');
    await shot('13-logo-offline', indicator);
    indicator.store.serverUrl = url;
    Look.still = () => true;
    seen.logoStill = await playLogo('still');
    Look.still = still;
    // The names of the pages whole in the languages where they are the longest
    seen.cutTabs = [];
    for (const lang of ['de', 'el', 'fi', 'cs']) {
        indicator._settings.set_string('language', lang);
        await wait(500);
        for (const tab of Object.values(view._tabs)) {
            const text = tab.get_children()[0];
            if (text.get_preferred_width(-1)[1] > text.width + 1)
                seen.cutTabs.push(`${lang} ${tab.label}`);
        }
        if (logo.actor.width < 30 || view._gear.width < 30)
            seen.cutTabs.push(`${lang} logo or settings`);
        await shot(`14-tabs-${lang}`, indicator);
    }

    await click(view._gear);
    await wait(500);
    seen.settings = within(view._sub).filter(a => a.has_style_class_name?.('checkthat-small')).map(a => a.text);
    await shot('5-settings', indicator);
    // Visibility: picked at once, kept in the settings, Esc back to the settings
    await click(named(view, 'Viditelnost'));
    await wait(500);
    await click(named(view, 'Úkoly: Všechny'));
    await wait(200);
    await shot('12-visibility', indicator);
    await click(named(view, 'Dnes a zítra'));
    await wait(300);
    seen.taskRange = [indicator._settings.get_string('task-range'), indicator.store.ranges.tasks, !!named(view, 'Úkoly: Dnes a zítra')];
    indicator._settings.set_string('task-range', 'all');
    view._readRanges();
    press(Clutter.KEY_Escape);
    await wait(500);
    seen.escToSettings = !!named(view, 'Viditelnost');
    view.back();
    await wait(400);

    // The calendar: a day, what is typed in it belongs to it, a tick taken off, Esc back to the month
    indicator._settings.set_string('view', 'calendar');
    await wait(500);
    await shot('9-month', indicator);
    // The weeks: notches add up, a touchpad stops at the start of a week, the title goes back to today
    const month = view._month, height = view.actor.height;
    const top = () => month.at - 53;
    // A day by where it is in view: the week from the top, the day in it
    const inView = (week, i) => month._rows.filter(row => row.actor.visible)
        .sort((a, b) => a.actor.translation_y - b.actor.translation_y)[week].cells[i];
    const rests = () => !month.moving && Number.isInteger(month.at);
    seen.weeks = {opens: top()};
    // (the Shell itself inhibits animations where nothing accelerates the drawing, as in CI)
    const inhibited = !St.Settings.get().enable_animations;
    if (inhibited)
        St.Settings.get().uninhibit_animations();
    await wheel(month.area, 3);
    for (let i = 0; i < 100 && !(top() > 0); i++)
        await wait(10);
    seen.weeks.between = top() > 0 && top() < 3;
    await shot('9-month-between', indicator);
    await wait(1200);
    seen.weeks.wheel = [top(), rests()];
    await wheel(month.area, 0, 6, 20, () => {
        seen.weekHeld = top();
    });
    await wait(900);
    seen.weeks.touchpad = [top(), rests()];
    seen.weeks.shown = month._rows.filter(row => row.actor.visible).length;
    seen.weeks.sameHeight = view.actor.height === height;
    indicator.store.rebuild(true);
    seen.weeks.stays = top();
    await shot('9-month-later', indicator);
    await click(month.title);
    await wait(1200);
    seen.weeks.title = [top(), rests()];
    if (inhibited)
        St.Settings.get().inhibit_animations();
    const dayRows = () => indicator.store.dayRows(view._day).map(r => `${r.title} ${r.date}`);
    await click(month.dayAt(month.cursor));
    await wait(500);
    seen.dayHint = view.dayAdd.entry.hint_text;
    view.dayAdd.entry.text = 'Do dne 9:00';
    view.dayAdd.entry.clutter_text.emit('activate');
    await wait(500);
    seen.day = dayRows();
    await click(named(view, 'Označit jako hotové: Do dne'));
    await wait(800);
    seen.dayTicked = dayRows();
    await shot('9-day', indicator);
    await click(named(view, 'Vrátit zpět: Do dne'));
    await wait(800);
    seen.dayReopened = dayRows();
    press(Clutter.KEY_Escape);
    await wait(500);
    seen.monthAfterEsc = !view._sub && month.area.has_key_focus();
    // An open day leaves the weeks in reach: another day comes into the panel with what is typed, the same one closes it,
    // so does a pull at its heading; one under the panel comes up
    const today = month.cursor, later = inView(1, inView(0, 0).row.cells.findIndex(cell => cell.day === today)).day;
    await click(month.dayAt(today));
    await wait(500);
    view.dayAdd.entry.text = 'Rozepsaný';
    await wheel(month.area, 1);
    await wait(900);
    seen.openDay = {scrolled: top(), open: view._day === today};
    await click(month.dayAt(later));
    await wait(500);
    Object.assign(seen.openDay, {other: view._day === later, text: view.dayAdd.entry.get_text(), one: view._sheets._sheets.length,
        hint: view.dayAdd.entry.hint_text !== seen.dayHint});
    await shot('9-day-other', indicator);
    await click(month.dayAt(later));
    await wait(500);
    seen.openDay.sameCloses = !view._sub && view._day === '' && month.openDay === '';
    const last = inView(4, 0).day;
    await click(month.dayAt(last));
    await wait(900);
    seen.openDay.comesUp = inView(0, 0).day === last;
    await drag(view._sheets.top.shown.head, 100);
    await wait(500);
    seen.openDay.pulled = !view._sub && view._day === '';
    await click(view._tabs.calendar);
    await wait(1200);
    seen.openDay.tab = top();
    month.focus();
    press(Clutter.KEY_Page_Down);
    await wait(1200);
    seen.nextMonth = [view._month.year, view._month.month];
    indicator.store.deleteItem(Object.values(indicator.store.cache.items).find(i => i.title === 'Do dne').id);

    // The background calendars, from the month: one added from a file (the menu closes for the
    // system's window and comes back with the form), put first with the keyboard and with the mouse
    const names = () => within(view._sub).filter(a => a.checkthatKey).map(a => a.accessible_name.split(',')[0]);
    const asked = fakePortal(GLib, Gio, GLib.getenv('CHECKTHAT_ICS'));
    await wait(300);
    await click(view._month.calendars);
    await wait(500);
    seen.calendars = names();
    await click(named(view, 'Přidat kalendář'));
    await wait(500);
    await shot('11-address', indicator);
    await click(named(view, 'Ze souboru'));
    await click(named(view, 'Vybrat soubor .ics'));
    await wait(100);
    seen.menuWhilePicking = indicator.menu.isOpen;
    await wait(1200);
    seen.menuAfterPicking = indicator.menu.isOpen;
    seen.asked = asked;
    seen.fileNamed = !!named(view, 'zkousky.ics');
    await shot('11-file', indicator);
    await click(named(view, 'Přidat'));
    await wait(1200);
    seen.calendarsAdded = names();
    await shot('11-calendars', indicator);
    const second = () => within(view._sub).filter(a => a.checkthatKey)[1];
    second().checkthatHandle.grab_key_focus();
    press(Clutter.KEY_Up);
    await wait(900);
    seen.calendarsByKey = names();
    seen.handleKeepsFocus = within(view._sub).filter(a => a.checkthatKey)[0].checkthatHandle.has_key_focus();
    await drag(second().checkthatHandle, -45);
    await wait(900);
    seen.calendarsByMouse = names();
    await click(within(view._sub).filter(a => a.checkthatKey)[1].checkthatSwitch);
    await wait(900);
    seen.calendarsShown = Object.values(indicator.store.cache.calendars).map(c => `${c.name} ${!c.hidden}`).sort();
    await click(second());
    await wait(500);
    await click(named(view, 'Smazat'));
    await wait(200);
    await shot('11-delete', indicator);
    press(Clutter.KEY_Escape);
    await wait(300);
    seen.escFromQuestion = !!named(view, 'Nahrát novější soubor');
    press(Clutter.KEY_Escape);
    await wait(500);
    seen.escToCalendars = names().length;
    press(Clutter.KEY_Escape);
    await wait(500);
    seen.escToMonth = !view._sub && indicator.menu.isOpen;
    indicator._settings.set_string('view', 'tasks');
    await wait(300);

    // Folding a group away
    await click(view._list.get_children()[0]);
    await wait(400);
    seen.folded = indicator.store.collapsed;
    view._list.get_children()[0].emit('clicked', 1);

    indicator._settings.set_string('view', 'countdowns');
    await wait(500);
    seen.countdowns = indicator.store.countdownList.map(c => `${c.name} ${c.days}`);
    await shot('6-countdowns', indicator);
    view._openCountdown('', 'Nový odpočet');
    await wait(700);
    await shot('7-countdown', indicator);
    view.back();
    indicator._settings.set_string('view', 'tasks');

    await wait(500);
    seen.motion = await motion(view, indicator.store);
    seen.panel = await panels(view, indicator.store, shot, indicator);

    // English, from the settings
    indicator._settings.set_string('language', 'en');
    await wait(400);
    seen.english = view._tabs.tasks.label;
    await shot('8-english', indicator);
    indicator.menu.close();
    await wait(300);

    // The add shortcut (Super+Ctrl+T): the menu opens with the cursor in the add field;
    // adding closes it, and so does Esc
    combo([Clutter.KEY_Super_L, Clutter.KEY_Control_L], Clutter.KEY_t);
    await wait(500);
    seen.shortcutOpens = indicator.menu.isOpen;
    seen.shortcutFocus = global.stage.key_focus === view._taskAdd.entry.clutter_text;
    await shot('10-shortcut', indicator);
    view._taskAdd.entry.text = 'From the shortcut';
    press(Clutter.KEY_Return);
    await wait(500);
    seen.shortcutAdded = titles(indicator).includes('From the shortcut');
    seen.shortcutClosesAfterAdd = !indicator.menu.isOpen;
    combo([Clutter.KEY_Super_L, Clutter.KEY_Control_L], Clutter.KEY_t);
    await wait(500);
    press(Clutter.KEY_Escape);
    await wait(400);
    seen.shortcutEscCloses = !indicator.menu.isOpen;

    // The settings window (prefs.js, in the Extensions app's own process)
    indicator._settings.set_string('language', 'cs');
    indicator._extension.openPreferences();
    for (let i = 0; i < 40 && !seen.prefs; i++) {
        await wait(250);
        seen.prefs = global.get_window_actors().map(a => a.meta_window.get_title()).find(t => t && t.includes('CheckThat')) ?? '';
    }
    await wait(1000);
    if (SHOTS) {
        const [w, h] = [global.stage.width, global.stage.height];
        const stream = Gio.File.new_for_path(`${SHOTS}/9-settings.png`).replace(null, false, Gio.FileCreateFlags.NONE, null);
        const shooter = new Shell.Screenshot();
        await new Promise(resolve => shooter.screenshot_area(0, 0, w, h, stream, () => resolve()));
        stream.close(null);
    }
    console.log(`PROBE RESULT ${JSON.stringify(seen)}`);
}

// A panel on its way up and down: its lower edge stands on the card's, the upper one never leaves the card
async function panels(view, store, shot, indicator) {
    const {Look} = await import(`${indicator._extension.dir.get_uri()}/parts.js`);
    const still = Look.still;
    Look.still = () => false;
    const seen = {outside: 0, between: false};
    const follow = async done => {
        for (let i = 0; i < 200 && !done(); i++) {
            for (const {edge, height} of view._sheets._sheets) {
                const top = edge.y, bottom = edge.y + edge.height;
                if (top < 0 || Math.abs(bottom - view.actor.height) > 0.5)
                    seen.outside++;
                seen.between ||= height.moves() && edge.height > 0;
            }
            await wait(5);
        }
    };
    const task = store.rows.find(r => !r.stripe && !r.placeholder && !r.done);
    const before = view.actor.height;
    view._openTask(task.taskId);
    await follow(() => view._sheets.top.whole);
    seen.whole = view._sheets.top.whole;
    // Something not saved: a click above it doesn't close it
    const title = within(view._sub).find(a => a.hint_text === 'Název');
    title.text += '!';
    seen.unsaved = view._sub && view._sheets.top.shown.unsaved();
    title.text = title.text.slice(0, -1);
    view.back();
    await follow(() => view._sheets._sheets.length === 0);
    await wait(300);
    seen.back = Math.abs(view.actor.height - before) < 1 && view._sheets._card === null && !view._sheets._frames.is_playing();
    // The texts of the buttons whole in every language
    seen.cut = [];
    const detail = {title: 'Physics lecture', label: 'Timetable', color: '#2fa39a', when: '8:00', location: '', repeat: '', notes: '', calendarId: ''};
    const eventDetail = store.eventDetail;
    store.eventDetail = () => detail;
    for (const [lang] of (await import(`${indicator._extension.dir.get_uri()}/logic.js`)).LANGUAGES) {
        indicator._settings.set_string('language', lang);
        await wait(60);
        Look.still = () => true;
        view._openEvent('x');
        await wait(60);
        for (const b of view._sheets.top.shown.buttons.get_children()) {
            const text = b.get_children()[0];
            if (text.get_preferred_width(-1)[1] > text.width + 1)
                seen.cut.push(`${lang} ${b.label}`);
        }
        view.back();
    }
    store.eventDetail = eventDetail;
    indicator._settings.set_string('language', 'cs');
    Look.still = still;
    await wait(100);
    return seen;
}

// Rows and pages in the middle of their motion and after it, interrupted on the way
async function motion(view, store) {
    const add = title => {
        view._taskAdd.entry.text = title;
        view._submitTask();
    };
    const id = title => store.rows.find(r => r.title === title)?.taskId;
    const row = title => view._tasks.list.rows.find(r => r.checkthatKey === store.rows.find(one => one.title === title)?.key);
    const moving = actor => Math.round(actor.height) < Math.round(actor.get_first_child().get_preferred_height(-1)[1]);
    const settled = () => {
        const children = view._list.get_children();
        return children.length === view._tasks.list.rows.length && children.every(c => c.opacity === 255 && !moving(c)) &&
            store.rows.filter(r => !r.placeholder).every(r => children.some(c => c.checkthatKey === r.key));
    };
    const seen = {};
    // The Shell itself inhibits animations where nothing accelerates the drawing, as in CI
    const inhibited = !St.Settings.get().enable_animations;
    if (inhibited)
        St.Settings.get().uninhibit_animations();
    // (slower first: a frame drawn without acceleration can take longer than the whole movement)
    St.Settings.get().slow_down_factor = 5;
    ['M1', 'M2', 'M3'].forEach(add);
    await wait(60);
    seen.middle = moving(row('M2'));
    if (!seen.middle) {
        const it = row('M2');
        console.log(`PROBE NOTE animations ${St.Settings.get().enable_animations}, mapped ${view._list.mapped}, height ${it.height} of ` +
            `${it.get_first_child().get_preferred_height(-1)}, opacity ${it.opacity}, transition ${!!it.get_transition('height')}`);
    }
    St.Settings.get().slow_down_factor = 1;
    store.deleteItem(id('M2'));
    await wait(60);
    store.takeBack();
    // Ticked, and one of them taken back by its box
    await away();
    for (const title of ['M1', 'M3', 'M2', 'M2']) {
        row(title).checkthatTick.emit('clicked', 1);
        await wait(40);
    }
    add('M4');
    store.refresh();
    await wait(1800);
    seen.settled = settled();
    seen.waiting = store.rows.filter(r => r.done).map(r => r.title);
    const box = row('M1').checkthatBox;
    seen.ring = box._waits.left(box.key);
    await until(8000, () => row('M1').translation_x > 1);  // (not its very first frame)
    seen.leaving = row('M1').translation_x > 0 && row('M1').opacity < 255;
    await until(3000, () => !id('M1') && !id('M3'));
    await wait(100);
    seen.settledAfter = settled();
    seen.rests = !view._waits._frames.is_playing() && view._waits._timer === 0;
    seen.left = ['M1', 'M2', 'M3', 'M4'].filter(id);

    for (const page of ['calendar', 'countdowns', 'tasks', 'calendar', 'tasks']) {
        view.settings.set_string('view', page);
        await wait(70);
    }
    await wait(700);
    seen.pill = Math.abs(view._pill.get_transformed_position()[0] - view._tabs.tasks.get_transformed_position()[0]) < 1;
    seen.pages = Object.entries(view._pages).filter(([, p]) => p.visible).map(([name, p]) => `${name} ${p.translation_x}`);
    seen.afterPages = settled();

    St.Settings.get().inhibit_animations();
    store.deleteItem(id('M2'));
    store.deleteItem(id('M4'));
    await wait(30);
    seen.still = settled();
    if (!inhibited)
        St.Settings.get().uninhibit_animations();
    await wait(1000);
    return seen;
}

// The picture for the README (showcase.py): the menu alone, twice the size
async function showcase({width, height}) {
    const desktop = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
    desktop.set_string('color-scheme', 'prefer-dark');
    if (desktop.settings_schema.has_key('accent-color'))
        desktop.set_string('accent-color', 'orange');
    let indicator = null;
    for (let i = 0; i < 60 && !indicator?.store.lastSync; i++) {
        await wait(500);
        indicator = Main.panel.statusArea['checkthat@summit-w'] ?? null;
    }
    // What a display with 200 % sets: letters by the first, everything else by the second
    desktop.set_double('text-scaling-factor', 2);
    St.ThemeContext.get_for_stage(global.stage).scale_factor = 2;
    indicator._settings.set_string('language', 'en');
    await wait(1000);
    indicator.menu.open();
    await wait(1000);
    indicator.view.actor.style = `width: ${width - 14}px; min-height: ${height - 14}px;`;
    await wait(1500);
    const box = indicator.menu.box;
    const [x, y] = box.get_transformed_position().map(Math.round);
    const [w, h] = box.get_transformed_size().map(Math.round);
    const stream = Gio.File.new_for_path(`${SHOTS}/gnome.png`).replace(null, false, Gio.FileCreateFlags.NONE, null);
    const shooter = new Shell.Screenshot();
    await new Promise(resolve => shooter.screenshot_area(x, y, w, h, stream, () => resolve()));
    stream.close(null);
    const about = {radius: box.get_theme_node().get_border_radius(St.Corner.TOPLEFT), size: [w, h],
        list: [indicator.view._list.height, indicator.view._tasks.list.scroll.height]};
    GLib.file_set_contents(`${SHOTS}/gnome.json`, JSON.stringify(about));
    console.log(`PROBE RESULT ${JSON.stringify(about)}`);
}

export default class Probe extends Extension {
    enable() {
        const wanted = GLib.getenv('CHECKTHAT_SHOWCASE');
        (wanted ? showcase(JSON.parse(wanted)) : run()).catch(e => console.log(`PROBE ERROR ${e}\n${e.stack}`)).finally(() => console.log('PROBE DONE'));
    }

    disable() {}
}
