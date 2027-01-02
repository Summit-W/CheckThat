// The Calendar tab: one band of weeks that scrolls up and down and stops at the start of a week, as in the app and in
// Plasma (CalendarPage.qml). The days have the titles of what is on them, longer items as bars across days (weekBars and
// fitWeek in logic.js). The menu and the desklet have a fixed size with room for titles, so there is no variant with dots
// and nothing changes its height while it scrolls. Rows are never made again: one that goes out at the top comes in at
// the bottom with another week.

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';

import * as Logic from './logic.js';
import {Look, Motion, dayCell, ease, frames, hbox, iconButton, label, now, vbox} from './parts.js';

const WEEKS = 5;      // in view
const WEEK = 100;     // px, the height of one (.checkthat-cal-week with its line)
const ROWS = WEEKS + 3;
const OTHER_MONTH = 115;  // the opacity of its days

// Seven equal columns
function sevenColumns(props) {
    const layout = new Clutter.GridLayout({column_homogeneous: true});
    const actor = new St.Widget(Object.assign({layout_manager: layout, x_expand: true}, props));
    return {layout, actor};
}

// In a column narrower than its text, which is cut off without '…'
function narrow(l) {
    l.clutter_text.ellipsize = 0;
    l.min_width = 0;
    l.natural_width = 0;
    l.clip_to_allocation = true;
    l.set_x_align(Clutter.ActorAlign.FILL);
    l.x_expand = true;
    return l;
}

const sevenDays = monday => [0, 1, 2, 3, 4, 5, 6].map(i => Logic.isoDay(Logic.addDays(Logic.parseDay(monday), i)));

export class WeeksView {
    // barsOf(monday): the week's bars; onDay(day): a day was pressed; onHome(): back to today; calendars: the button
    // that opens the background calendars
    constructor(barsOf, onDay, onHome, calendars) {
        this._barsOf = barsOf;
        this._onDay = onDay;
        this._onHome = onHome;
        this.lang = 'en';
        this.openDay = '';
        this._covered = 0;   // px of the weeks hidden by the panel of that day
        this._today = this.cursor = Logic.isoDay(new Date());  // (the cursor: the day the keyboard is on)
        // Where it is, in weeks of the band counted from today (Logic.weekAt), and the week it stops at
        this.at = this.goal = Logic.WEEKS_AROUND;
        this._speed = 0;     // weeks per second
        this._held = false;  // moved by a finger or a touchpad
        this._heldSince = 0;
        this._rest = 0;
        this._touch = null;

        this.actor = vbox({style_class: 'checkthat-calendar', x_expand: true});
        const head = hbox({x_expand: true, style_class: 'checkthat-month-head'});
        // Back to the current week; one name of a month goes as the other comes
        this._names = [0, 1].map(() => label('', {x_expand: true, x_align: Clutter.ActorAlign.START}));
        const names = new St.Widget({layout_manager: new Clutter.BinLayout()});
        for (const name of this._names)
            names.add_child(name);
        this.title = new St.Button({style_class: 'checkthat-cal-title', can_focus: true, child: names});
        this.title.x_expand = false;  // (else it would take over that of its names)
        this.title.connect('clicked', () => this._onHome());
        head.add_child(this.title);
        head.add_child(new St.Widget({x_expand: true}));
        this.calendars = calendars;
        head.add_child(calendars);
        this.previous = iconButton('go-previous-symbolic', '', () => this.shift(-1));
        this.next = iconButton('go-next-symbolic', '', () => this.shift(1));
        head.add_child(this.previous);
        head.add_child(this.next);
        this.actor.add_child(head);
        this._weekdays = sevenColumns({style_class: 'checkthat-cal-names'});
        this.actor.add_child(this._weekdays.actor);

        // One stop for Tab, the arrows walk the days
        this.area = new St.Widget({
            layout_manager: new Clutter.BinLayout(), style_class: 'checkthat-cal-weeks', style: `height: ${WEEKS * WEEK}px;`,
            x_expand: true, clip_to_allocation: true, reactive: true, can_focus: true,
        });
        this.actor.add_child(this.area);
        this._rows = Array.from({length: ROWS}, () => this._row());
        this._frames = frames(this.area, () => this._step());
        this.area.connect('key-press-event', (actor, event) => this._key(event.get_key_symbol()));
        this.area.connect('key-focus-in', () => this._mark());
        this.area.connect('key-focus-out', () => this._mark());
        this.area.connect('scroll-event', (actor, event) => this._scroll(event));
        this.area.connect('captured-event', (actor, event) => this._touched(event));
        this.area.connect('destroy', () => {
            this._frames.stop();
            this._restAfter(0);
        });
    }

    // ── motion ──────────────────────────────────────────────────

    get moving() {
        return this._held || this._frames.is_playing();
    }

    _step() {
        const at = now(), dt = Math.min(50, at - this._last) / 1000;
        this._last = at;
        const next = Logic.springStep(this.at, this._speed, this.goal, dt, Logic.SPRING);
        this._speed = next.speed;
        this.at = next.at;
        if (Math.abs(this.at - this.goal) * WEEK < 0.3 && Math.abs(this._speed) * WEEK < 10)
            this.stop();
        else
            this._place();
    }

    stop() {
        this._frames.stop();
        this._restAfter(0);
        this._held = false;
        this._speed = 0;
        this.at = this.goal;
        this._place();
    }

    // skipping: from far away most of the way is skipped
    glideTo(week, skipping = false) {
        this._held = false;
        this._restAfter(0);
        this.goal = Logic.inBand(week);
        if (skipping)
            this.at = Logic.glideFrom(this.at, this.goal);
        if (Look.still() || !this.area.mapped || this.at === this.goal && !this._frames.is_playing()) {
            this.stop();
        } else if (!this._frames.is_playing()) {
            this._last = now();
            this._frames.start();
        }
    }

    // Moved by a finger or a touchpad; let go, it runs out to the start of a week
    _hold(to) {
        const at = now(), passed = (at - this._heldSince) / 1000;
        to = Logic.inBand(to);
        this._frames.stop();
        this._speed = !this._held || passed > 0.1 ? 0 : passed > 0 ? (this._speed + (to - this.at) / passed) / 2 : this._speed;
        this._held = true;
        this._heldSince = at;
        this.at = to;
        this.goal = Math.round(to);
        this._place();
    }

    _letGo() {
        this._restAfter(0);
        if (!this._held)
            return;
        if (now() - this._heldSince > 100)
            this._speed = 0;
        this.glideTo(Logic.pushedTo(this.at, this._speed));
    }

    // Let go by itself after a while: not everything says when it was
    _restAfter(ms) {
        if (this._rest)
            GLib.source_remove(this._rest);
        this._rest = ms === 0 ? 0 : GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
            this._rest = 0;
            this._letGo();
            return GLib.SOURCE_REMOVE;
        });
    }

    // A notch of the wheel is a week; a touchpad (and a mouse with a fine wheel) moves it as it goes. Nothing goes on to
    // what is behind, not even at the end of the band
    _scroll(event) {
        // (a wheel sends its notch twice, once made up for older code)
        if (event.is_pointer_emulated?.())
            return Clutter.EVENT_STOP;
        const direction = event.get_scroll_direction();
        if (direction === Clutter.ScrollDirection.UP || direction === Clutter.ScrollDirection.DOWN) {
            this.glideTo(this.goal + (direction === Clutter.ScrollDirection.UP ? -1 : 1));
        } else if (direction === Clutter.ScrollDirection.SMOOTH) {
            const [dx, dy] = event.get_scroll_delta();
            const source = event.get_scroll_source?.();
            const finger = source === Clutter.ScrollSource.FINGER || source === Clutter.ScrollSource.CONTINUOUS;
            const lifted = !!(event.get_scroll_finish_flags?.() & Clutter.ScrollFinishFlags.VERTICAL);
            if (lifted || dx === 0 && dy === 0) {
                this._letGo();
            } else if (dy !== 0 && !finger && !this._held && Number.isInteger(dy)) {
                this.glideTo(this.goal + dy);
            } else if (dy !== 0) {
                // (what one means in px: libinput's on Wayland, its driver's on X11; of a wheel it is a notch)
                const px = finger ? 10 : source === Clutter.ScrollSource.WHEEL ? WEEK : 15;
                this._hold(this.at + dy * px / WEEK);
                this._restAfter(finger ? 1500 : 120);
            }
        }
        return Clutter.EVENT_STOP;
    }

    // A finger on the screen: the days don't get it, so that it can move them; without a move it is a press
    _touched(event) {
        const type = event.type();
        if (![Clutter.EventType.TOUCH_BEGIN, Clutter.EventType.TOUCH_UPDATE, Clutter.EventType.TOUCH_END, Clutter.EventType.TOUCH_CANCEL].includes(type))
            return Clutter.EVENT_PROPAGATE;
        const [, x, y] = this.area.transform_stage_point(...event.get_coords());
        const week = WEEK * this._scale;
        if (type === Clutter.EventType.TOUCH_BEGIN) {
            this._touch = {y, at: this.at, moved: false};
        } else if (this._touch && type === Clutter.EventType.TOUCH_UPDATE) {
            const by = y - this._touch.y;
            if (!this._touch.moved && Math.abs(by) > 8 * this._scale)
                this._touch = {y, at: this.at, moved: true};
            else if (this._touch.moved) {
                this._hold(this._touch.at - by / week);
                this._restAfter(1500);
            }
        } else if (this._touch) {
            const {moved} = this._touch;
            this._touch = null;
            if (moved)
                this._letGo();
            else if (type === Clutter.EventType.TOUCH_END)
                this._press(Logic.isoDay(Logic.addDays(Logic.parseDay(Logic.weekAt(this._today, Math.floor(this.at + y / week))),
                    Math.max(0, Math.min(6, Math.floor(x / this.area.width * 7))))));
        }
        return Clutter.EVENT_STOP;
    }

    // ── going somewhere ─────────────────────────────────────────

    // To the week with today
    home() {
        this.cursor = Logic.isoDay(new Date());
        this.glideTo(Logic.WEEKS_AROUND, true);
        this._mark();
    }

    // To the week the month before or after begins with
    shift(months) {
        const monday = Logic.monthJump(Logic.weekAt(this._today, this.goal), months);
        const first = Logic.weekMonth(monday), week = Logic.weekIndex(this._today, monday), there = Logic.weekAt(this._today, week);
        // (where the band ends, its last week)
        this.cursor = there === monday ? Logic.isoDay(new Date(first.year, first.month - 1, 1)) : there;
        this.glideTo(week);
        this._mark();
    }

    // How many weeks are in view, above an open day
    get _room() {
        return WEEKS - (this.openDay ? this._covered / (WEEK * this._scale) : 0) + 0.01;
    }

    _moveCursor(days) {
        const day = Logic.isoDay(Logic.addDays(Logic.parseDay(this.cursor), days)), week = Logic.weekIndex(this._today, day);
        if (Logic.weekStart(day) !== Logic.weekAt(this._today, week))
            return;  // (the band ends here)
        this.cursor = day;
        this.glideTo(Logic.weekInView(this.goal, week, this._room));
        this._mark();
    }

    _press(day) {
        this.stop();
        this.cursor = day;
        this.focus();
        this._onDay(day);
    }

    // The day open in the panel below, '' for none; covered: px of the weeks it hides. A day under it: its week comes
    // to the top
    setOpen(day, covered = 0) {
        this.openDay = day;
        this._covered = covered;
        if (day) {
            this.cursor = day;
            const week = Logic.weekIndex(this._today, day);
            if (week < this.goal || week >= this.goal + Math.max(1, Math.floor(this._room)))
                this.glideTo(week);
        }
        this._mark();
    }

    // The arrows walk the days, Page Up and Page Down the months, Home goes to today, Enter opens a day
    _key(key) {
        const byDays = {[Clutter.KEY_Left]: -1, [Clutter.KEY_Right]: 1, [Clutter.KEY_Up]: -7, [Clutter.KEY_Down]: 7}[key];
        const byMonths = {[Clutter.KEY_Page_Up]: -1, [Clutter.KEY_Page_Down]: 1}[key];
        if (byDays)
            this._moveCursor(byDays);
        else if (byMonths)
            this.shift(byMonths);
        else if (key === Clutter.KEY_Home)
            this._onHome();
        else if ([Clutter.KEY_Return, Clutter.KEY_KP_Enter, Clutter.KEY_ISO_Enter, Clutter.KEY_space].includes(key))
            this._onDay(this.cursor);
        else
            return Clutter.EVENT_PROPAGATE;
        return Clutter.EVENT_STOP;
    }

    focus() {
        this.area.grab_key_focus();
    }

    // ── what is drawn ───────────────────────────────────────────

    get _scale() {
        return St.ThemeContext.get_for_stage(global.stage).scale_factor;
    }

    // (the month of the week at the top, once more than half of it is in view)
    get _month() {
        return Logic.weekMonth(Logic.weekAt(this._today, Logic.inBand(Math.round(this.at))));
    }

    get year() {
        return this._month.year;
    }

    get month() {
        return this._month.month;
    }

    // The button of a day in view
    dayAt(day) {
        return this._rows.flatMap(row => row.cells).find(cell => cell.day === day && cell.row.actor.visible)?.actor ?? null;
    }

    // What the weeks around the view show, so that the store knows when it changed
    content() {
        return this._rows.filter(row => row.monday).map(row => [row.monday, this._barsOf(row.monday)]);
    }

    _row() {
        const actor = new St.Widget({layout_manager: new Clutter.BinLayout(), style_class: 'checkthat-cal-week', x_expand: true, y_expand: true});
        actor.set_y_align(Clutter.ActorAlign.START);
        const row = {actor, monday: '', signature: '', bars: null};
        const days = sevenColumns({y_expand: true});
        row.cells = [0, 1, 2, 3, 4, 5, 6].map(i => {
            const cell = {...dayCell(() => this._press(cell.day)), row, day: ''};
            days.layout.attach(cell.actor, i, 0, 1, 1);
            return cell;
        });
        actor.add_child(days.actor);
        this.area.add_child(actor);
        return row;
    }

    // Each row where it belongs, with the week that belongs there
    _place() {
        const first = Math.floor(this.at) - 1, week = WEEK * this._scale;
        this._rows.forEach((row, i) => {
            const place = first + ((i - first) % ROWS + ROWS) % ROWS;
            const y = Math.round((place - this.at) * week);
            row.actor.visible = place >= 0 && place <= 2 * Logic.WEEKS_AROUND && y < WEEKS * week && y + week > 0;
            row.actor.translation_y = y;
            // (nothing is worked out again on every frame)
            if (row.place === place && row.today === this._today)
                return;
            Object.assign(row, {place, today: this._today});
            this._fill(row, Logic.weekAt(this._today, place));
        });
        this._showMonth();
    }

    // The name of the month, and its days among those of the others
    _showMonth() {
        const top = `${Math.round(this.at)} ${this._today} ${this.lang}`;
        if (top === this._topShown)
            return;
        this._topShown = top;
        const {year, month} = this._month, shown = `${year} ${month} ${this.lang}`;
        if (shown === this._monthShown)
            return;
        const first = !this._monthShown;
        this._monthShown = shown;
        const nameOf = months => {
            const date = new Date(year, month - 1 + months, 1);
            return Logic.monthTitle(date.getFullYear(), date.getMonth() + 1, this.lang);
        };
        this.title.accessible_name = `${nameOf(0)}, ${Logic.t(this.lang, 'today')}`;
        this.previous.accessible_name = nameOf(-1);
        this.next.accessible_name = nameOf(1);
        this._names.reverse();
        const [come, go] = this._names;
        come.text = nameOf(0);
        come.opacity = 0;
        ease(come, {opacity: 255}, first ? 0 : Motion.change);
        ease(go, {opacity: 0}, first ? 0 : Motion.change, () => {
            go.text = '';
        });
        for (const row of this._rows)
            this._dim(row, first || !row.actor.visible);
    }

    _dim(row, still) {
        const {year, month} = this._month;
        for (const cell of row.cells) {
            const date = Logic.parseDay(cell.day);
            const opacity = cell.day === this._today || (date.getMonth() + 1 === month && date.getFullYear() === year) ? 255 : OTHER_MONTH;
            if (cell.dim === opacity)
                continue;
            cell.dim = opacity;
            ease(cell.number, {opacity}, still ? 0 : Motion.change);
        }
    }

    // The ring on the open day and on the one the keyboard is on
    _mark() {
        const focused = this.area.has_key_focus();
        this.area.accessible_name = Logic.dayTitle(this.cursor, new Date(), this.lang);
        for (const row of this._rows) {
            for (const cell of row.cells)
                this._markCell(cell, focused);
        }
    }

    _markCell(cell, focused = this.area.has_key_focus()) {
        const today = cell.day === this._today, current = focused && cell.day === this.cursor;
        const look = today ? `background-color: ${Look.accent}; border-color: ${Look.accent}; color: #ffffff; font-weight: bold;`
            : current || cell.day === this.openDay ? `border-color: ${Look.accent};` : null;
        if (cell.look !== look) {
            cell.look = look;
            cell.number.style = look;
        }
        if (cell.current !== current) {
            cell.current = current;
            if (current)
                cell.actor.add_style_pseudo_class('selected');
            else
                cell.actor.remove_style_pseudo_class('selected');
        }
    }

    // Filled again only where something shown changed; what is in view stays, whatever came
    update(lang) {
        const today = Logic.isoDay(new Date());
        if (today !== this._today) {
            // Past midnight the band is counted from another week
            const by = Logic.weekIndex(this._today, today) - Logic.WEEKS_AROUND;
            if (this.cursor === this._today)
                this.cursor = today;
            this._today = today;
            this.at = Logic.inBand(this.at - by);
            this.goal = Logic.inBand(this.goal - by);
        }
        if (this.lang !== lang || !this._monthShown) {
            this.lang = lang;
            this._weekdays.actor.destroy_all_children();
            Logic.t(lang, 'weekdays').forEach((name, i) => this._weekdays.layout.attach(
                label(name, {style_class: 'checkthat-cal-name', x_expand: true, x_align: Clutter.ActorAlign.CENTER}), i, 0, 1, 1));
        }
        this._place();
        for (const row of this._rows)
            this._fill(row, row.monday);
        this._mark();
    }

    _fill(row, monday) {
        const bars = this._barsOf(monday);
        const signature = JSON.stringify([monday, bars, this._today, this.lang, Look.accent]);
        if (signature === row.signature)
            return;
        row.signature = signature;
        row.monday = monday;
        const days = sevenDays(monday);
        // A stronger line above the week a month begins in
        if (days.some(day => day.endsWith('-01')))
            row.actor.add_style_class_name('checkthat-cal-first');
        else
            row.actor.remove_style_class_name('checkthat-cal-first');
        row.cells.forEach((cell, i) => {
            const date = Logic.parseDay(days[i]);
            cell.day = days[i];
            cell.number.text = String(date.getDate());
            cell.above.text = date.getDate() === 1 ? Logic.monthLabel(date.getMonth() + 1, this.lang) : '';
            cell.above.style = `color: ${Look.accent};`;
            cell.below.text = i === 0 ? Logic.weekLabel(monday, this.lang) : '';
            cell.actor.accessible_name = Logic.dayTitle(days[i], new Date(), this.lang);
            this._markCell(cell);
        });
        this._dim(row, true);
        row.bars?.destroy();
        row.bars = this._bars(bars);
        row.actor.add_child(row.bars);
    }

    // (not reactive: a click on a title opens its day)
    _bars(bars) {
        const over = sevenColumns({style_class: 'checkthat-cal-bars', y_expand: true});  // (else Cinnamon puts it in the middle)
        over.layout.row_spacing = 2;
        over.actor.set_y_align(Clutter.ActorAlign.START);
        over.layout.attach(new St.Widget({x_expand: true}), 0, Logic.WEEK_LANES, 7, 1);  // (all seven columns, whatever is in them)
        const fit = Logic.fitWeek(bars, Logic.WEEK_LANES);
        for (const bar of fit.shown) {
            // (one that goes on from the week before or into the next has a straight end there, up to the edge)
            const ends = bar.openLeft ? bar.openRight ? 'through' : 'from' : bar.openRight ? 'on' : '';
            const text = narrow(label(bar.title, {style_class: 'checkthat-cal-bar'}));
            if (ends)
                text.add_style_class_name(`checkthat-cal-${ends}`);
            if (bar.done)
                text.add_style_class_name('checkthat-done');
            text.style = `background-color: ${bar.stripe !== '' ? bar.stripe : Look.accent}; ` +
                `color: ${bar.stripe !== '' ? Logic.textOn(bar.stripe) : '#ffffff'};`;
            text.opacity = bar.dim ? 102 : 255;
            over.layout.attach(text, bar.from, bar.lane, bar.to - bar.from + 1, 1);
        }
        fit.more.forEach((more, i) => {
            if (more.count === 0)
                return;
            // In the user's colour when some of what is hidden is theirs
            const text = narrow(label(`+${more.count}`, {style_class: 'checkthat-cal-bar checkthat-cal-more'}));
            text.style = more.own ? `background-color: ${Look.accent}; color: #ffffff;` : null;
            over.layout.attach(text, i, Logic.WEEK_LANES - 1, 1, 1);
        });
        return over.actor;
    }
}
