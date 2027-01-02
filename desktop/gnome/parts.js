// Small pieces the panel's pages are built from: boxes, labels, buttons, the month
// to pick a day from, rows that fold out a choice.
// Colours come from the Shell theme (light or dark); only the accent is set here.

import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import St from 'gi://St';

import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import * as Logic from './logic.js';

// ── the accent colour (GNOME 47+: the user's choice; 46: Adwaita blue) ──

const ACCENTS = {
    blue: '#3584e4', teal: '#2190a4', green: '#3a944a', yellow: '#c88800', orange: '#ed5b00',
    red: '#e62d42', pink: '#d56199', purple: '#9141ac', slate: '#6f8396',
};
// still(): animations are switched off in the system (set by extension.js and desklet.js)
export const Look = {accent: ACCENTS.blue, overdue: '#e5484d', still: () => false};

// How long things move, the same as in the app (ms); hovering is in the stylesheet
export const Motion = {change: 180, appear: 280, vanish: 200};

// Moves an actor's properties to their new values, from wherever they are now: a new one takes over
// one still running (whose onComplete then never comes)
export function ease(actor, to, duration, onComplete = null) {
    actor.ease({...to, duration: Look.still() ? 0 : duration, mode: Clutter.AnimationMode.EASE_OUT_CUBIC, onComplete: () => onComplete?.()});
}

// The clock of what is painted here (ms), and frames by it while the timeline plays
export const now = () => GLib.get_monotonic_time() / 1000;

export function frames(actor, onFrame) {
    const timeline = {duration: 1000, repeat_count: -1};
    if (Clutter.Timeline.find_property?.('actor'))   // (Cinnamon's older Clutter has one clock for all)
        timeline.actor = actor;
    const clock = new Clutter.Timeline(timeline);
    clock.connect('new-frame', () => onFrame());
    return clock;
}

export const rgbOf = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255);

// A place of `side` px with a picture of `room` px over its middle, reaching over the edges:
// paint(cr, px) with the middle as 0, 0 and px as large as the display makes one
export function overPicture(side, room, paint) {
    const place = new St.Widget({layout_manager: new Clutter.FixedLayout(), style: `width: ${side}px; height: ${side}px;`});
    place.set_x_align(Clutter.ActorAlign.CENTER);
    place.set_y_align(Clutter.ActorAlign.CENTER);
    const area = new St.DrawingArea({style: `width: ${room}px; height: ${room}px;`, reactive: false});
    const centre = () => {
        const scale = St.ThemeContext.get_for_stage(global.stage).scale_factor;
        area.set_position((side - room) / 2 * scale, (side - room) / 2 * scale);
    };
    centre();
    place.connect('style-changed', centre);  // (also when the scale of the display changes)
    area.connect('repaint', () => {
        const cr = area.get_context();
        const [width, height] = area.get_surface_size();
        cr.translate(width / 2, height / 2);
        paint(cr, width / room);
        cr.$dispose();
    });
    place.add_child(area);
    return {place, area};
}

// Gio.Settings of org.gnome.desktop.interface when it has accent-color, else null
export function accentSettings() {
    const schema = Gio.SettingsSchemaSource.get_default()?.lookup('org.gnome.desktop.interface', true);
    if (!schema || !schema.has_key('accent-color'))
        return null;
    return new Gio.Settings({settings_schema: schema});
}

export function readAccent(settings) {
    Look.accent = (settings && ACCENTS[settings.get_string('accent-color')]) || ACCENTS.blue;
}

// ── boxes and labels ─────────────────────────────────────────

const HAS_ORIENTATION = !!St.BoxLayout.find_property?.('orientation');

export function box(vertical, props = {}) {
    const layout = new St.BoxLayout(props);
    turn(layout, vertical);
    return layout;
}

// A box that is turned the other way
export function turn(layout, vertical) {
    if (HAS_ORIENTATION)
        layout.orientation = vertical ? Clutter.Orientation.VERTICAL : Clutter.Orientation.HORIZONTAL;
    else
        layout.vertical = vertical;
}

export const vbox = (props = {}) => box(true, props);
export const hbox = (props = {}) => box(false, props);

// Secondary text is the menu's own text colour, fainter (so it suits light and dark)
const DIM = ['checkthat-dim', 'checkthat-row-note', 'checkthat-row-date', 'checkthat-setting-value', 'checkthat-days-word',
    'checkthat-group-count', 'checkthat-group-name', 'checkthat-status', 'checkthat-hint', 'checkthat-weekday', 'checkthat-cal-weeknumber'];
export const DIM_OPACITY = 170;

function dimmed(l, props) {
    const classes = String(props.style_class || '').split(' ');
    if (classes.some(c => DIM.includes(c)))
        l.opacity = DIM_OPACITY;
    return l;
}

export function label(text, props = {}) {
    const l = new St.Label(Object.assign({text: String(text ?? ''), y_align: Clutter.ActorAlign.CENTER}, props));
    l.clutter_text.ellipsize = 3;  // Pango.EllipsizeMode.END
    return dimmed(l, props);
}

// A label that wraps instead of cutting off
export function para(text, props = {}) {
    const l = new St.Label(Object.assign({text: String(text ?? '')}, props));
    l.clutter_text.line_wrap = true;
    l.clutter_text.ellipsize = 0;
    return dimmed(l, props);
}

export function icon(name, size = 16, props = {}) {
    return new St.Icon(Object.assign({icon_name: name, icon_size: size}, props));
}

export function fileIcon(dir, name, size = 16, props = {}) {
    return new St.Icon(Object.assign({gicon: Gio.icon_new_for_string(`${dir}/icons/${name}.svg`), icon_size: size}, props));
}

// A scrolled area as tall as what it holds, up to its CSS max-height: GNOME's
// St.ScrollView sizes itself so, Cinnamon's asks for no height at all. hold() puts
// the content in (Cinnamon's breaks when it is set as its child property). Kept on
// globalThis, as Cinnamon evaluates the module again when it reloads the desklet
// and a GObject class can be registered only once.
export const ScrollView = globalThis[Symbol.for('checkthat.ScrollView')] ??= GObject.registerClass(
class CheckThatScrollView extends St.ScrollView {
    hold(content) {
        this._content = content;
        if (this.add_actor)
            this.add_actor(content);
        else
            this.child = content;
    }

    // The same with a content that keeps its own height, so a change of it is known: what is held
    // directly is as tall as the area
    holdOwn(content) {
        const view = vbox({x_expand: true});
        content.set_y_align(Clutter.ActorAlign.START);
        view.add_child(content);
        this.hold(view);
    }

    vfunc_get_preferred_height(forWidth) {
        const [min, natural] = super.vfunc_get_preferred_height(forWidth);
        if (!this._content)
            return [min, natural];
        const [, wanted] = this._content.get_preferred_height(forWidth);
        const max = this.get_theme_node().get_max_height();
        return [min, Math.max(natural, max >= 0 ? Math.min(wanted, max) : wanted)];
    }

    // Scrolls just enough to show a child of what it holds (the keyboard came to it), or one
    // of a box inside that
    reveal(child, inside = null) {
        const adjustment = this.vadjustment ?? this.vscroll?.adjustment;
        const above = inside ? inside.get_allocation_box().y1 : 0;
        const box = child.get_allocation_box();
        const [y1, y2] = [box.y1 + above, box.y2 + above];
        if (y1 < adjustment.value)
            adjustment.value = y1;
        else if (y2 > adjustment.value + adjustment.page_size)
            adjustment.value = y2 - adjustment.page_size;
    }
});

export function spacer() {
    return new St.Widget({x_expand: true});
}

// ── what moves ──────────────────────────────────────────────

// `next` takes the place of `last` in the area that holds both: from the right (side 1) or from the
// left, with the area growing or shrinking to it. gone(): last is out of sight
export function slide(area, last, next, side, gone) {
    const width = area.width, height = area.height;
    if (!area.mapped || !(width > 0) || Look.still()) {
        for (const actor of [area, last, next])
            actor.remove_all_transitions();
        area.set_height(-1);
        last.translation_x = next.translation_x = 0;
        next.show();
        gone();
        return;
    }
    // (coming back before it was gone, it goes on from where it is)
    if (!next.visible || next.translation_x === 0)
        next.translation_x = last.translation_x + side * width;
    next.show();
    ease(last, {translation_x: -side * width}, Motion.appear, gone);
    ease(next, {translation_x: 0}, Motion.appear);
    const wanted = next.get_preferred_height(width)[1];
    area.set_height(height);
    ease(area, {height: wanted}, Motion.appear, () => area.set_height(-1));
}

// The arrow of what folds: › turned down when open
export function foldArrow(open, props = {}) {
    const arrow = icon('pan-end-symbolic', 12, props);
    arrow.set_pivot_point(0.5, 0.5);
    arrow.rotation_angle_z = open ? 90 : 0;
    return arrow;
}

export function turnArrow(arrow, open) {
    ease(arrow, {rotation_angle_z: open ? 90 : 0}, Motion.change);
}

const MOVING_ROWS = 30;  // more than are seen at once

// Rows known by their keys: filled again, only what changed is built, and what comes or goes
// grows or shrinks, so the others slide. The first filling and one nobody sees are just there.
export class RowList {
    // scroll: the ScrollView around it, which keeps the row with the keyboard in sight
    constructor(styleClass, scroll) {
        this.actor = vbox({style_class: styleClass, x_expand: true});
        this.scroll = scroll;
        this.rows = [];  // the actors that stay, without those on their way out
    }

    // items: [{key, data, build(), update(row)}]; data: what the row shows (another one is built
    // when it differs); update instead: the row is kept and changes itself. quiet: nothing moves
    fill(items, quiet = false) {
        const data = item => JSON.stringify(item.data);
        const byKey = new Map(items.map(item => [item.key, item]));
        const moving = !quiet && this.actor.mapped && this.rows.length > 0 && !Look.still();
        // The keyboard stays on its row, or goes to the one that takes its place
        const index = this.rows.findIndex(row => row.has_key_focus() || row.checkthatTick?.has_key_focus());
        const focused = this.rows[index];

        const changes = Logic.listChanges(this.rows.map(row => row.checkthatKey), items.map(item => item.key));
        let leaving = changes.filter(change => change.op === 'remove').length, coming = 0;
        for (const {op, at, to} of changes) {
            if (op === 'insert') {
                this._enter(items[at], at, moving && coming++ < MOVING_ROWS);
                continue;
            }
            const [row] = this.rows.splice(at, 1);
            this._leave(row, moving && (op === 'move' || leaving-- <= MOVING_ROWS));
            if (op === 'move')
                this._enter(byKey.get(row.checkthatKey), to, moving);
        }
        items.forEach((item, i) => {
            const row = this.rows[i];
            if (row.checkthatData === data(item))
                return;
            if (item.update) {
                row.checkthatData = data(item);
                item.update(row);
            } else {
                this.rows.splice(i, 1);
                this._enter(item, i, false);
                row.destroy();
            }
        });

        if (focused && this.rows[index] !== focused) {
            const row = this.rows.find(r => r.checkthatKey === focused.checkthatKey) ?? this.rows[Math.min(index, this.rows.length - 1)];
            if (row?.can_focus)
                row.grab_key_focus();
        }
    }

    clear() {
        this.rows = [];
        this.actor.destroy_all_children();
    }

    _enter(item, at, moving) {
        const row = item.build();
        row.checkthatKey = item.key;
        row.checkthatData = JSON.stringify(item.data);
        row.connect('key-focus-in', () => this.scroll.reveal(row));
        // (its earlier self may still be going away: it takes over from there)
        const last = moving ? this.actor.get_children().find(c => c.checkthatLeaving && c.checkthatKey === item.key) : null;
        const [height, opacity] = last ? [last.height, last.opacity] : [0, 0];
        last?.destroy();
        const before = this.rows[at - 1];
        if (before)
            this.actor.insert_child_above(row, before);
        else
            this.actor.insert_child_at_index(row, 0);
        this.rows.splice(at, 0, row);
        if (!moving)
            return;
        const wanted = row.get_preferred_height(this.actor.width)[1];
        row.clip_to_allocation = true;
        row.set_height(height);
        row.opacity = opacity;
        ease(row, {height: wanted, opacity: 255}, Motion.appear, () => {
            row.set_height(-1);
            row.clip_to_allocation = false;
        });
    }

    _leave(row, moving) {
        if (!moving) {
            row.destroy();
            return;
        }
        row.checkthatLeaving = true;
        row.reactive = false;
        if (row.checkthatTick)
            row.checkthatTick.reactive = false;
        row.clip_to_allocation = true;
        row.set_height(row.height);
        ease(row, {height: 0, opacity: 0, margin_bottom: 0}, Motion.vanish, () => row.destroy());
    }
}

// ── buttons ─────────────────────────────────────────────────

// Cinnamon's St.Bin (so St.Button) has x-align and y-align of its own, for where its
// child goes, hiding Clutter's: where a button sits is set with the methods, and a
// row's content fills it by x-fill there
const CINNAMON_BIN = !!St.Bin.find_property?.('x-fill');

export function button(text, onClick, props = {}) {
    const b = new St.Button(Object.assign({label: text, style_class: 'button checkthat-button', can_focus: true}, props));
    b.connect('clicked', () => onClick());
    return b;
}

// The main button of a page (OK, Save): in the accent colour
export function primaryButton(text, onClick) {
    const b = button(text, onClick, {style_class: 'button checkthat-button checkthat-primary'});
    b.style = `background-color: ${Look.accent}; color: #ffffff;`;
    return b;
}

export function iconButton(name, accessibleName, onClick, props = {}) {
    const b = new St.Button(Object.assign({
        style_class: 'checkthat-icon-button', can_focus: true, accessible_name: accessibleName, child: icon(name),
    }, props));
    b.set_y_align(Clutter.ActorAlign.CENTER);
    b.connect('clicked', () => onClick());
    return b;
}

// A whole row that reacts to the mouse (the list's rows, the settings rows)
export function rowButton(child, onClick, styleClass = 'checkthat-row') {
    const b = new St.Button({style_class: styleClass, child, x_expand: true, can_focus: true});
    b.set_x_align(Clutter.ActorAlign.FILL);
    if (CINNAMON_BIN)
        b.x_fill = true;
    b.connect('clicked', () => onClick());
    return b;
}

// A day of the calendar: its number in a circle, with room for the name of a month above it and for the number of the
// week below; the rest of the field reacts too
export function dayCell(onClick) {
    const [above, number, below] = ['checkthat-cal-month', 'checkthat-cal-number', 'checkthat-cal-weeknumber'].map(name =>
        label('', {style_class: name, x_align: Clutter.ActorAlign.CENTER}));
    const column = vbox({y_expand: true});
    for (const part of [above, number, below])
        column.add_child(part);
    column.set_y_align(Clutter.ActorAlign.START);
    const b = new St.Button({style_class: 'checkthat-cal-day', child: column, x_expand: true, y_expand: true});
    b.set_x_align(Clutter.ActorAlign.FILL);
    b.set_y_align(Clutter.ActorAlign.FILL);
    if (CINNAMON_BIN)
        b.y_align = St.Align.START;
    b.connect('clicked', () => onClick());
    return {actor: b, above, number, below};
}

// Small round-cornered choices that wrap onto more lines
export function wrapping(children) {
    const flow = new St.Widget({
        layout_manager: new Clutter.FlowLayout({column_spacing: 6, row_spacing: 6, homogeneous: false, snap_to_grid: false}),
        x_expand: true, style_class: 'checkthat-chips',
    });
    for (const child of children)
        flow.add_child(child);
    return flow;
}

export function chips(options, onPick) {
    return wrapping(options.map(option => {
        const chip = new St.Button({label: option.label, style_class: 'checkthat-chip', can_focus: true});
        if (option.selected)
            chip.style = `background-color: ${Look.accent}; color: #ffffff;`;
        chip.connect('clicked', () => onPick(option.value));
        return chip;
    }));
}

// One of several choices as a row of its own, ticked when chosen
export function choiceRow(text, chosen, onPick) {
    const line = hbox({style_class: 'checkthat-setting-line', x_expand: true});
    line.add_child(label(text, {style_class: 'checkthat-setting-title', x_expand: true}));
    const mark = icon('object-select-symbolic', 16, {opacity: chosen ? 255 : 0});
    mark.style = `color: ${Look.accent};`;
    line.add_child(mark);
    const row = rowButton(line, onPick, 'checkthat-row checkthat-setting');
    row.accessible_name = text;
    if (chosen)
        row.add_style_pseudo_class('checked');
    return row;
}

// Another hint of an entry. Cinnamon keeps showing the old one until the text is set
export function setHint(entry, hint) {
    if (entry.hint_text === hint)
        return;
    entry.hint_text = hint;
    if (!entry.get_text())
        entry.set_text('');
}

// A one-line field; onActivate on Enter
export function entry(hint, text = '', onActivate = null, props = {}) {
    const e = new St.Entry(Object.assign({hint_text: hint, text, can_focus: true, x_expand: true, style_class: 'checkthat-entry'}, props));
    if (onActivate)
        e.clutter_text.connect('activate', () => onActivate());
    return e;
}

// ── a row that folds out its choices ─────────────────────────

// 'Datum   út 24. 11.   ›' with the choices under it once clicked; with onClick the row
// does that instead; under: the value stands under the title (long ones)
export class FoldRow {
    constructor(iconName, title, build, onClick = null, under = false) {
        this._title = title;
        this._build = build;
        this.actor = vbox({x_expand: true});
        const line = hbox({style_class: 'checkthat-setting-line', x_expand: true});
        if (iconName)
            line.add_child(icon(iconName, 16, {style_class: 'checkthat-setting-icon'}));
        const name = label(title, {style_class: 'checkthat-setting-title'});
        this._value = label('', {style_class: under ? 'checkthat-dim checkthat-small' : 'checkthat-setting-value'});
        if (under) {
            const texts = vbox({x_expand: true, y_align: Clutter.ActorAlign.CENTER});
            texts.add_child(name);
            texts.add_child(this._value);
            line.add_child(texts);
        } else {
            line.add_child(name);
            line.add_child(spacer());
            line.add_child(this._value);
        }
        this._arrow = foldArrow(false, {style_class: 'checkthat-setting-icon'});
        line.add_child(this._arrow);
        this.button = rowButton(line, onClick ?? (() => this.toggle()), 'checkthat-row checkthat-setting');
        this.actor.add_child(this.button);
        this._body = vbox({style_class: 'checkthat-fold', x_expand: true, visible: false});
        this.actor.add_child(this._body);
    }

    setValue(text, enabled = true) {
        this._value.text = text;
        this.button.accessible_name = `${this._title}: ${text}`;
        this.button.reactive = enabled;
        this.button.opacity = enabled ? 255 : 128;
        if (!enabled)
            this.close();
    }

    get open() {
        return this._body.visible;
    }

    toggle() {
        if (this.open)
            this.close();
        else
            this.show();
    }

    show() {
        this._body.destroy_all_children();
        this._body.add_child(this._build(this));
        this._body.show();
        turnArrow(this._arrow, true);
    }

    // Fills the open body again (after a choice changed what it shows)
    update() {
        if (this.open)
            this.show();
    }

    close() {
        this._body.hide();
        this._body.destroy_all_children();
        turnArrow(this._arrow, false);
    }
}

// 'Začátek   [so 2. 1.] [8:00]': the day and the time fold their choices out under the row;
// with onRemove also ✕ (the end)
export class MomentRow {
    constructor(lang, title, {onDay, onMinutes, onRemove = null, noDate = false}) {
        this.lang = lang;
        this._title = title;
        this.actor = vbox({x_expand: true});
        const line = hbox({style_class: 'checkthat-setting-line checkthat-static', x_expand: true});
        line.add_child(icon('x-office-calendar-symbolic', 16, {style_class: 'checkthat-setting-icon'}));
        line.add_child(label(title, {style_class: 'checkthat-setting-title', x_expand: true}));
        this.dayButton = button('', () => this._toggle('day'), {style_class: 'checkthat-chip'});
        this.timeButton = button('', () => this._toggle('time'), {style_class: 'checkthat-chip'});
        line.add_child(this.dayButton);
        line.add_child(this.timeButton);
        if (onRemove)
            line.add_child(iconButton('window-close-symbolic', Logic.t(lang, 'remove_end'), onRemove));
        this.actor.add_child(line);
        this._body = vbox({style_class: 'checkthat-fold-body', x_expand: true, visible: false});
        this.actor.add_child(this._body);
        this._open = '';
        this._build = {
            day: () => {
                this._body.add_child(new MonthGrid(lang, this.day, day => this._pick(() => onDay(day))).actor);
                if (noDate)
                    this._body.add_child(chips([{value: '', label: Logic.t(lang, 'no_date'), selected: this.day === ''}], () => this._pick(() => onDay(''))));
            },
            time: () => this._body.add_child(timeChooser(lang, this.minutes, minutes => this._pick(() => onMinutes(minutes)))),
        };
    }

    setValue(day, minutes) {
        this.day = day;
        this.minutes = minutes;
        this.dayButton.label = day !== '' ? Logic.dayLabel(day, new Date(), this.lang) : Logic.t(this.lang, 'no_date');
        this.timeButton.label = minutes >= 0 ? Logic.clockText(minutes) : '';
        this.timeButton.visible = minutes >= 0;
        for (const b of [this.dayButton, this.timeButton])
            b.accessible_name = `${this._title}: ${b.label}`;
        if (this._open === 'time' && minutes < 0)
            this.close();
    }

    _pick(change) {
        const from = this._open === 'time' ? this.timeButton : this.dayButton;
        this.close();
        change();
        from.grab_key_focus();
    }

    _toggle(what) {
        const open = this._open === what;
        this.close();
        if (open)
            return;
        this._open = what;
        this._build[what]();
        this._body.show();
    }

    get open() {
        return this._open !== '';
    }

    close() {
        this._open = '';
        this._body.hide();
        this._body.destroy_all_children();
    }
}

// A number to type or scroll, 1 to 999
export function numberEntry(value, accessibleName, onChange) {
    const field = entry('', String(value), null, {x_expand: false, style_class: 'checkthat-entry checkthat-number', accessible_name: accessibleName});
    field.clutter_text.connect('text-changed', () => {
        const number = parseInt(field.get_text(), 10);
        if (number >= 1 && number <= 999)
            onChange(number);
    });
    field.connect('scroll-event', (actor, event) => {
        const dir = event.get_scroll_direction();
        const number = (parseInt(field.get_text(), 10) || 1) + (dir === Clutter.ScrollDirection.UP ? 1 : dir === Clutter.ScrollDirection.DOWN ? -1 : 0);
        field.text = String(Math.min(999, Math.max(1, number)));
        return Clutter.EVENT_STOP;
    });
    return field;
}

// A row with the Shell's own switch on the right (Cinnamon's is a plain object with .actor)
export function switchRow(title, value, onToggle, sub = '') {
    const line = hbox({style_class: 'checkthat-setting-line', x_expand: true});
    const texts = vbox({x_expand: true, y_align: Clutter.ActorAlign.CENTER});
    texts.add_child(label(title, {style_class: 'checkthat-setting-title'}));
    if (sub)
        texts.add_child(label(sub, {style_class: 'checkthat-dim checkthat-small'}));
    line.add_child(texts);
    const toggle = new PopupMenu.Switch(value);
    const switchActor = toggle.actor ?? toggle;
    switchActor.set_y_align(Clutter.ActorAlign.CENTER);
    line.add_child(switchActor);
    const row = {get on() {
        return toggle.state;
    }};
    const b = rowButton(line, () => {
        toggle.toggle();
        b.accessible_name = `${title}: ${toggle.state ? '✓' : '✗'}`;
        onToggle(toggle.state);
    }, 'checkthat-row checkthat-setting');
    b.accessible_name = `${title}: ${value ? '✓' : '✗'}`;
    row.actor = b;
    return row;
}

// The Shell's switch as a button of its own, inside a row that does something else
export function switchButton(value, accessibleName, onToggle) {
    const toggle = new PopupMenu.Switch(value);
    const b = new St.Button({style_class: 'checkthat-switch-button', can_focus: true, accessible_name: accessibleName, child: toggle.actor ?? toggle});
    b.set_y_align(Clutter.ActorAlign.CENTER);
    b.connect('clicked', () => {
        toggle.toggle();
        onToggle(toggle.state);
    });
    return b;
}

// ── the month ───────────────────────────────────────────────

// A month to pick a day from; ‹ › page through the months, the year can be typed
export class MonthGrid {
    constructor(lang, day, onPick, withYear = false) {
        this.lang = lang;
        this.day = day;
        this.onPick = onPick;
        const shown = day ? Logic.parseDay(day) : new Date();
        this.year = shown.getFullYear();
        this.month = shown.getMonth() + 1;
        this.withYear = withYear;
        this.actor = vbox({style_class: 'checkthat-month', x_expand: true});
        this._fill();
    }

    shift(months) {
        const index = this.year * 12 + this.month - 1 + months;
        this.year = Math.floor(index / 12);
        this.month = index % 12 + 1;
        this._fill();
    }

    _fill() {
        this.actor.destroy_all_children();
        const head = hbox({x_expand: true, style_class: 'checkthat-month-head'});
        head.add_child(iconButton('go-previous-symbolic', '‹', () => this.shift(-1)));
        const title = Logic.monthTitle(this.year, this.month, this.lang);
        if (this.withYear) {
            const monthName = Logic.t(this.lang, 'months')[this.month - 1];
            head.add_child(label(monthName, {x_expand: true, style_class: 'checkthat-month-title', x_align: Clutter.ActorAlign.CENTER}));
            const year = entry('', String(this.year), null, {x_expand: false, style_class: 'checkthat-entry checkthat-year'});
            const setYear = () => {
                const value = parseInt(year.get_text(), 10);
                if (value >= 1900 && value <= 2200 && value !== this.year) {
                    this.year = value;
                    this._fill();
                }
            };
            year.clutter_text.connect('activate', setYear);
            year.clutter_text.connect('key-focus-out', setYear);
            year.connect('scroll-event', (actor, event) => {
                const dir = event.get_scroll_direction();
                if (dir === Clutter.ScrollDirection.UP || dir === Clutter.ScrollDirection.DOWN) {
                    this.year += dir === Clutter.ScrollDirection.UP ? 1 : -1;
                    this._fill();
                }
                return Clutter.EVENT_STOP;
            });
            head.add_child(year);
        } else {
            head.add_child(label(title, {x_expand: true, style_class: 'checkthat-month-title', x_align: Clutter.ActorAlign.CENTER}));
        }
        head.add_child(iconButton('go-next-symbolic', '›', () => this.shift(1)));
        this.actor.add_child(head);

        const names = hbox({style_class: 'checkthat-week'});
        for (const name of Logic.t(this.lang, 'weekdays'))
            names.add_child(label(name, {style_class: 'checkthat-weekday', x_align: Clutter.ActorAlign.CENTER}));
        this.actor.add_child(names);

        const today = Logic.isoDay(new Date());
        const days = Logic.monthDays(this.year, this.month);
        for (let w = 0; w < 6; w++) {
            const week = hbox({style_class: 'checkthat-week'});
            for (const d of days.slice(w * 7, w * 7 + 7)) {
                const b = new St.Button({label: String(d.number), style_class: 'checkthat-day', can_focus: true});
                if (!d.inMonth)
                    b.add_style_class_name('checkthat-other-month');
                if (d.day === this.day)
                    b.style = `background-color: ${Look.accent}; color: #ffffff;`;
                else if (d.day === today)
                    b.style = `color: ${Look.accent}; font-weight: bold;`;
                b.connect('clicked', () => this.onPick(d.day));
                week.add_child(b);
            }
            this.actor.add_child(week);
        }
    }
}

// ── the choices of a time and of a reminder ──────────────────

// The usual times, and a field for any other
export function timeChooser(lang, minutes, onPick) {
    const body = vbox({x_expand: true, style_class: 'checkthat-fold-body'});
    body.add_child(chips(Logic.commonTimes().map(m => ({value: m, selected: m === minutes, label: Logic.clockText(m)})), onPick));
    const other = hbox({x_expand: true, style_class: 'checkthat-other-time'});
    const field = entry(`${Logic.t(lang, 'other_time')}…`, minutes >= 0 && !Logic.commonTimes().includes(minutes)
        ? Logic.clockText(minutes) : '');
    const confirm = () => {
        const value = Logic.parseClock(field.get_text());
        if (value >= 0)
            onPick(value);
    };
    const ok = button(Logic.t(lang, 'ok'), confirm);
    const check = () => {
        ok.reactive = Logic.parseClock(field.get_text()) >= 0;
        ok.opacity = ok.reactive ? 255 : 128;
    };
    field.clutter_text.connect('activate', confirm);
    field.clutter_text.connect('text-changed', check);
    check();
    other.add_child(field);
    other.add_child(ok);
    body.add_child(other);
    return body;
}

export function reminderChooser(lang, choices, current, onPick) {
    const body = vbox({x_expand: true, style_class: 'checkthat-fold-body'});
    body.add_child(chips(choices.map(key => ({value: key, selected: key === current, label: Logic.reminderLabel(key, lang)})), onPick));
    return body;
}
