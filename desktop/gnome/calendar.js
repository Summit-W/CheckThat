// The month in the Calendar tab: the days with the titles of what is on them, longer items as
// bars across days (weekBars and fitWeek in logic.js, the same as in the app). The menu and the
// desklet have a fixed width with room for titles, so there is no variant with dots.

import Clutter from 'gi://Clutter';
import St from 'gi://St';

import * as Logic from './logic.js';
import {Look, Motion, dayButton, ease, hbox, iconButton, label, slide, vbox} from './parts.js';

const LANES = 3;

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

export class MonthView {
    // barsOf(monday): the week's bars; onDay(day): a day was opened; calendars: the button that
    // opens the background calendars
    constructor(barsOf, onDay, calendars) {
        this._barsOf = barsOf;
        this._onDay = onDay;
        this.lang = 'en';
        this._today = this.cursor = Logic.isoDay(new Date());
        this._setMonth(this.cursor);

        this.actor = vbox({style_class: 'checkthat-calendar', x_expand: true, reactive: true});
        const head = hbox({x_expand: true, style_class: 'checkthat-month-head'});
        // Back to the current month
        this.title = new St.Button({style_class: 'checkthat-cal-title', can_focus: true});
        this.title.connect('clicked', () => this.show(Logic.isoDay(new Date())));
        head.add_child(this.title);
        head.add_child(new St.Widget({x_expand: true}));
        this.calendars = calendars;
        head.add_child(calendars);
        this.previous = iconButton('go-previous-symbolic', '', () => this.shift(-1));
        this.next = iconButton('go-next-symbolic', '', () => this.shift(1));
        head.add_child(this.previous);
        head.add_child(this.next);
        this.actor.add_child(head);
        this._names = sevenColumns({style_class: 'checkthat-cal-names'});
        this.actor.add_child(this._names.actor);
        // (two months while one takes the other's place)
        this._area = new St.Widget({layout_manager: new Clutter.BinLayout(), x_expand: true, clip_to_allocation: true});
        this.actor.add_child(this._area);
        this._weeks = null;

        // A notch of the wheel is a month (a touchpad adds up to one)
        this._turned = 0;
        this.actor.connect('scroll-event', (actor, event) => {
            // (a wheel sends its notch twice, once made up for older code)
            if (event.is_pointer_emulated?.())
                return Clutter.EVENT_STOP;
            const direction = event.get_scroll_direction();
            if (direction === Clutter.ScrollDirection.UP)
                this.shift(-1);
            else if (direction === Clutter.ScrollDirection.DOWN)
                this.shift(1);
            else if (direction === Clutter.ScrollDirection.SMOOTH) {
                this._turned += event.get_scroll_delta()[1];
                if (Math.abs(this._turned) >= 1) {
                    this.shift(this._turned > 0 ? 1 : -1);
                    this._turned = 0;
                }
            }
            return Clutter.EVENT_STOP;
        });
    }

    _setMonth(day) {
        const date = Logic.parseDay(day);
        this.year = date.getFullYear();
        this.month = date.getMonth() + 1;
    }

    shift(months) {
        const index = this.year * 12 + this.month - 1 + months;
        this.year = Math.floor(index / 12);
        this.month = index % 12 + 1;
        this.update(this.lang);
    }

    show(day) {
        this.cursor = day;
        this._setMonth(day);
        this.update(this.lang);
    }

    // The arrows walk the days, Page Up and Page Down the months, Home goes to today
    _key(key) {
        const from = Logic.parseDay(this.cursor);
        const byDays = {[Clutter.KEY_Left]: -1, [Clutter.KEY_Right]: 1, [Clutter.KEY_Up]: -7, [Clutter.KEY_Down]: 7}[key];
        const byMonths = {[Clutter.KEY_Page_Up]: -1, [Clutter.KEY_Page_Down]: 1}[key];
        if (byDays) {
            this.show(Logic.isoDay(Logic.addDays(from, byDays)));
        } else if (byMonths) {
            const last = new Date(from.getFullYear(), from.getMonth() + byMonths + 1, 0);
            this.show(Logic.isoDay(new Date(last.getFullYear(), last.getMonth(), Math.min(from.getDate(), last.getDate()))));
        } else if (key === Clutter.KEY_Home) {
            this.show(Logic.isoDay(new Date()));
        } else {
            return Clutter.EVENT_PROPAGATE;
        }
        this.focus();
        return Clutter.EVENT_STOP;
    }

    focus() {
        this._cursorDay?.grab_key_focus();
    }

    // What the month shows, so that the store knows when it changed
    content() {
        return Logic.monthWeeks(this.year, this.month).map(monday => this._barsOf(monday));
    }

    // Filled again only when something shown changed; the keyboard stays on its day
    update(lang) {
        const today = Logic.isoDay(new Date());
        if (this.cursor === this._today && today !== this._today)
            this.cursor = today;
        this._today = today;
        this.lang = lang;
        const weeks = Logic.monthWeeks(this.year, this.month);
        // The keyboard comes to a day that is shown
        const days = weeks.flatMap(monday => [0, 1, 2, 3, 4, 5, 6].map(i => Logic.isoDay(Logic.addDays(Logic.parseDay(monday), i))));
        const cursor = days.includes(this.cursor) ? this.cursor : days.find(day => day.endsWith('-01'));
        const content = this.content();
        const signature = JSON.stringify([content, this.year, this.month, cursor, today, lang, Look.accent]);
        if (signature === this._signature)
            return;
        this._signature = signature;
        this.cursor = cursor;

        const nameOf = months => {
            const date = new Date(this.year, this.month - 1 + months, 1);
            return Logic.monthTitle(date.getFullYear(), date.getMonth() + 1, lang);
        };
        this.title.label = nameOf(0);
        this.title.accessible_name = `${nameOf(0)}, ${Logic.t(lang, 'today')}`;
        this.previous.accessible_name = nameOf(-1);
        this.next.accessible_name = nameOf(1);
        this._names.actor.destroy_all_children();
        Logic.t(lang, 'weekdays').forEach((name, i) =>
            this._names.layout.attach(label(name, {style_class: 'checkthat-cal-name', x_expand: true, x_align: Clutter.ActorAlign.CENTER}), i, 0, 1, 1));

        const focused = !!this._cursorDay?.has_key_focus();
        this._cursorDay = null;
        const last = this._weeks, index = this.year * 12 + this.month, by = index - this._drawn;
        this._drawn = index;
        this._weeks = vbox({x_expand: true, reactive: true});
        this._weeks.connect('key-press-event', (actor, event) => this._key(event.get_key_symbol()));
        weeks.forEach((monday, w) => this._weeks.add_child(this._week(days.slice(w * 7, w * 7 + 7), content[w])));
        for (const older of this._area.get_children()) {
            if (older !== last)
                older.destroy();
        }
        this._area.add_child(this._weeks);
        if (last && by) {
            this._weeks.hide();
            slide(this._area, last, this._weeks, Math.sign(by), () => last.destroy());
        } else if (last) {
            this._weeks.translation_x = last.translation_x;  // (filled again on its way)
            last.destroy();
            if (this._weeks.translation_x)
                ease(this._weeks, {translation_x: 0}, Motion.change);
        }
        if (focused)
            this.focus();
    }

    _week(days, bars) {
        const week = new St.Widget({layout_manager: new Clutter.BinLayout(), style_class: 'checkthat-cal-week', x_expand: true});
        const cells = sevenColumns({y_expand: true});
        days.forEach((day, i) => {
            const date = Logic.parseDay(day);
            const number = label(String(date.getDate()), {style_class: 'checkthat-cal-number'});
            if (day === this._today)
                number.style = `background-color: ${Look.accent}; color: #ffffff; font-weight: bold;`;
            else if (date.getMonth() + 1 !== this.month)
                number.opacity = 115;
            const cell = dayButton(number, () => {
                this.cursor = day;
                this._onDay(day);
            });
            cell.accessible_name = Logic.dayTitle(day, new Date(), this.lang);
            // One stop for Tab, the arrows walk the days
            cell.can_focus = day === this.cursor;
            if (day === this.cursor)
                this._cursorDay = cell;
            cells.layout.attach(cell, i, 0, 1, 1);
        });
        week.add_child(cells.actor);

        // (not reactive: a click on a title opens its day)
        const over = sevenColumns({style_class: 'checkthat-cal-bars', y_expand: true});  // (else Cinnamon puts it in the middle)
        over.layout.row_spacing = 2;
        over.actor.set_y_align(Clutter.ActorAlign.START);
        over.layout.attach(new St.Widget({x_expand: true}), 0, LANES, 7, 1);  // (all seven columns, whatever is in them)
        const fit = Logic.fitWeek(bars, LANES);
        for (const bar of fit.shown) {
            const left = bar.openLeft ? 0 : 3, right = bar.openRight ? 0 : 3;
            const color = bar.stripe !== '' ? bar.stripe : Look.accent;
            const text = narrow(label(bar.title, {style_class: 'checkthat-cal-bar'}));
            text.style = `background-color: ${color}; color: ${bar.stripe !== '' ? Logic.textOn(bar.stripe) : '#ffffff'}; ` +
                `border-radius: ${left}px ${right}px ${right}px ${left}px; margin: 0 ${right ? 1 : 0}px 0 ${left ? 1 : 0}px;`;
            if (bar.done)
                text.add_style_class_name('checkthat-done');
            text.opacity = bar.dim ? 102 : 255;
            over.layout.attach(text, bar.from, bar.lane, bar.to - bar.from + 1, 1);
        }
        fit.more.forEach((more, i) => {
            if (more.count === 0)
                return;
            // In the user's colour when some of what is hidden is theirs
            const text = narrow(label(`+${more.count}`, {style_class: 'checkthat-cal-bar checkthat-cal-more'}));
            text.style = more.own ? `background-color: ${Look.accent}; color: #ffffff; border-radius: 3px; margin: 0 1px;` : null;
            over.layout.attach(text, i, LANES - 1, 1, 1);
        });
        week.add_child(over.actor);
        return week;
    }
}
