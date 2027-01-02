// The panel everything in the widget opens in (docs/design/desktop/vysouvaci-panel.html), the same as in
// Plasma (Sheet.qml): it comes from below and never reaches over the card. Its lower edge stands on the
// card's, only the upper one moves, and what is in it is uncovered with it. As tall as its content needs,
// in a low card all of it. The card itself is as tall as the list, so a longer form makes it grow meanwhile.

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';

import * as Logic from './logic.js';
import {Look, Motion, frames, label, now, turn} from './parts.js';

const CARD_MOST = 640;  // px up to which the card grows for a panel

const PULL = 64;        // px

// A number on its way: a new goal goes on from where it is
class Move {
    constructor(value) {
        this.to = value;
        this.go(value, 0);
    }

    go(to, length) {
        this._from = length > 0 ? this.value() : to;
        this.to = to;
        this._start = now();
        this._length = length;
    }

    moves(at = now()) {
        return at < this._start + this._length;
    }

    value(at = now()) {
        if (!this.moves(at))
            return this.to;
        const left = 1 - (at - this._start) / this._length;
        return this.to + (this._from - this.to) * left * left * left;
    }
}

// The corners and the colours of what the widget lies on: the menu, or the desklet's card
function surface(actor) {
    let radius = 0, color = null;
    for (let at = actor; at; at = at.get_parent()) {
        const node = at.get_theme_node?.();
        if (!node)
            continue;
        radius ||= Math.max(0, node.get_border_radius(St.Corner.BOTTOMLEFT) - node.get_border_width(St.Side.BOTTOM));
        const own = node.get_background_color();
        if (!color && own.alpha > 0)
            color = own;
        if (radius && color)
            break;
    }
    const text = actor.get_theme_node().get_foreground_color();
    color ??= {red: 255 - text.red, green: 255 - text.green, blue: 255 - text.blue};
    const mixed = share => ['red', 'green', 'blue'].map(c => Math.round(color[c] + (text[c] - color[c]) * share)).join(', ');
    return {radius, background: `rgb(${mixed(0.08)})`, edge: `rgb(${mixed(0.2)})`};
}

const size = (actor, width, height) => actor.set_size(Math.max(0, width), Math.max(0, height));

// The open panels, each over the one before it
export class Sheets {
    // host: the widget, clipped to itself; main: what it shows when nothing is open
    constructor(host, main) {
        this._host = host;
        this._main = main;
        this._sheets = [];
        this._card = null;       // the height of the card while a panel is open
        this._relayout = 0;
        this._frames = frames(host, () => this._step());
        this._hostId = host.connect('notify::width', () => this.relayout());
        this._focusId = global.stage.connect('notify::key-focus', () => this._follow());
    }

    get top() {
        return this._sheets.filter(sheet => !sheet.closing).at(-1) ?? null;
    }

    // built: {actor, body, scroll, buttons, focus, fold(), unsaved(), update()}; back(): Esc, the cross and a
    // click above it; gone(): it has slid away. built.aside: what is above it stays in reach (an open day under the
    // calendar): it isn't darker, the height is the same whatever is in it and pulled down by its heading it closes
    open(built, back, gone = null) {
        const look = surface(this._host);
        const layer = new St.Widget({layout_manager: new Clutter.FixedLayout(), x_expand: true, y_expand: true});
        const shade = new St.Widget({style: `background-color: rgba(0, 0, 0, 0.45); border-radius: ${look.radius}px;`, reactive: true, opacity: 0});
        const edge = new St.Widget({layout_manager: new Clutter.FixedLayout(), clip_to_allocation: true, reactive: true, can_focus: true});
        const panel = new St.Widget({style: `background-color: ${look.background}; border: 1px solid ${look.edge}; ` +
            `border-radius: ${Math.max(look.radius, 8)}px ${Math.max(look.radius, 8)}px ${look.radius}px ${look.radius}px;`});
        const holder = new St.Widget({layout_manager: new Clutter.BinLayout(), style_class: 'checkthat-sheet'});
        shade.visible = !built.aside;
        layer.add_child(shade);
        layer.add_child(edge);
        edge.add_child(panel);
        edge.add_child(holder);
        this._host.add_child(layer);
        const sheet = {layer, shade, edge, panel, holder, low: look.radius + Math.max(look.radius, 8), height: new Move(0), pulled: new Move(0), target: 0,
            whole: false, closing: false, gone, shown: null, from: null};
        const from = global.stage.get_key_focus();
        if (from && this._host.contains(from)) {
            sheet.from = from;
            sheet.fromId = from.connect('destroy', () => {
                sheet.from = null;
            });
        }
        shade.connect('button-press-event', () => {
            if (!sheet.shown.unsaved?.())
                sheet.back();
            return Clutter.EVENT_STOP;
        });
        for (const actor of [shade, edge])
            actor.connect('scroll-event', () => Clutter.EVENT_STOP);
        // (Tab stays in it)
        global.focus_manager.add_group(edge);
        this._card ??= new Move(this._host.height);
        this._sheets.push(sheet);
        this.show(sheet, built, back);
        if (built.aside)
            this._pullable(sheet, built.head);
        return sheet;
    }

    // Pulled down by its heading further than PULL it closes, else it goes back
    _pullable(sheet, head) {
        let from = null, letGo = null;
        const pull = event => {
            if (from === null)
                return Clutter.EVENT_PROPAGATE;
            sheet.pulled.go(Math.max(0, event.get_coords()[1] - from), 0);
            this._step();
            return Clutter.EVENT_STOP;
        };
        const end = () => {
            if (from === null)
                return Clutter.EVENT_PROPAGATE;
            from = null;
            letGo?.();
            letGo = null;
            if (sheet.pulled.to > PULL * St.ThemeContext.get_for_stage(global.stage).scale_factor) {
                sheet.back();
            } else {
                sheet.pulled.go(0, Look.still() ? 0 : Motion.change);
                this._step();
            }
            return Clutter.EVENT_STOP;
        };
        head.reactive = true;
        head.connect('button-press-event', (actor, event) => {
            if (event.get_button() !== Clutter.BUTTON_PRIMARY || from !== null || sheet.closing)
                return Clutter.EVENT_PROPAGATE;
            from = event.get_coords()[1];
            // (Cinnamon has the older way)
            if (global.stage.grab) {
                const grab = global.stage.grab(head);
                letGo = () => grab.dismiss();
            } else {
                const device = event.get_device();
                device.grab(head);
                letGo = () => device.ungrab();
            }
            return Clutter.EVENT_STOP;
        });
        head.connect('motion-event', (actor, event) => pull(event));
        head.connect('button-release-event', end);
        // (the heading goes with the finger, so it stays under it)
        head.connect('touch-event', (actor, event) => {
            const type = event.type();
            if (type === Clutter.EventType.TOUCH_UPDATE)
                return pull(event);
            if (type !== Clutter.EventType.TOUCH_BEGIN)
                return end();
            if (from === null && !sheet.closing)
                from = event.get_coords()[1];
            return Clutter.EVENT_STOP;
        });
        head.connect('destroy', () => {
            from = null;
            letGo?.();
        });
    }

    // Another content in the same panel, or one that was there before
    show(sheet, built, back) {
        const last = sheet.shown;
        sheet.back = back;
        if (last !== built) {
            last?.actor.hide();
            sheet.shown = built;
            if (!built.actor.get_parent()) {
                built.actor.x_expand = built.actor.y_expand = true;
                sheet.holder.add_child(built.actor);
                built.body.connect('notify::height', () => this.relayout());
            }
            built.actor.show();
        }
        this._aim();
        const focus = built.focus ?? sheet.edge;
        focus.grab_key_focus();
        focus.clutter_text?.set_cursor_position(-1);
    }

    escape() {
        const sheet = this.top;
        if (!sheet)
            return false;
        if (!sheet.shown.fold?.())
            sheet.back();
        return true;
    }

    update() {
        for (const sheet of this._sheets) {
            if (!sheet.closing)
                sheet.shown.update?.();
        }
    }

    close(sheet) {
        if (!sheet || sheet.closing)
            return;
        sheet.closing = true;
        sheet.whole = false;
        // (one on its way out takes no clicks)
        sheet.cover = new St.Widget({reactive: true});
        sheet.layer.add_child(sheet.cover);
        const focus = global.stage.get_key_focus();
        if (sheet.from) {
            sheet.from.disconnect(sheet.fromId);
            sheet.from.grab_key_focus();
            sheet.from = null;
        } else if (focus && sheet.layer.contains(focus)) {
            const under = this.top;
            if (under)
                (under.shown.focus ?? under.edge).grab_key_focus();
            else
                global.stage.set_key_focus(null);
        }
        this._aim();
    }

    // All of them at once, without a motion
    clear() {
        for (const sheet of this._sheets.splice(0))
            this._drop(sheet);
        this._rest();
    }

    _drop(sheet) {
        sheet.from?.disconnect(sheet.fromId);
        global.focus_manager.remove_group(sheet.edge);
        sheet.layer.destroy();
        sheet.gone?.();
    }

    _rest() {
        this._frames.stop();
        if (this._relayout)
            GLib.source_remove(this._relayout);
        this._relayout = 0;
        if (this._card) {
            this._card = null;
            this._host.set_height(-1);
        }
    }

    // What is in a panel has changed its height, or the card its width
    relayout() {
        if (this._sheets.length === 0)
            return;
        this._relayout ||= GLib.idle_add(GLib.PRIORITY_DEFAULT, () => {
            this._relayout = 0;
            this._aim();
            return GLib.SOURCE_REMOVE;
        });
    }

    // Side by side and as wide as each other, or under each other when their whole texts don't fit
    _buttons(built, width) {
        const buttons = built.buttons.get_children();
        const widest = Math.max(0, ...buttons.map(b => b.get_preferred_width(-1)[1]));
        const gap = built.buttons.get_theme_node().get_length('spacing');
        turn(built.buttons, buttons.length * (widest + gap) - gap > width);
        built.buttons.layout_manager.homogeneous = true;
        for (const b of buttons) {
            b.x_expand = true;
            b.set_x_align(Clutter.ActorAlign.FILL);
        }
    }

    // Where the card and the panels are to go
    _aim() {
        const width = this._host.width, still = Look.still();
        const scale = St.ThemeContext.get_for_stage(global.stage).scale_factor;
        const open = this._sheets.filter(sheet => !sheet.closing);
        for (const sheet of open) {
            const node = sheet.holder.get_theme_node();
            const room = width - node.get_horizontal_padding();
            this._buttons(sheet.shown, room);
            sheet.natural = sheet.shown.actor.get_preferred_height(room)[1] + node.get_vertical_padding();
        }
        const rest = this._main.get_preferred_height(width)[1];
        const wanted = Math.max(0, ...open.filter(sheet => !sheet.shown.aside).map(sheet => sheet.natural)) / Logic.SHEET_MOST;
        const card = Math.round(Math.max(rest, Math.min(CARD_MOST * scale, wanted)));
        if (card !== this._card.to)
            this._card.go(card, still ? 0 : open.length > 0 ? Motion.appear : Motion.vanish);
        for (const sheet of this._sheets) {
            const target = sheet.closing ? 0 : sheet.shown.aside ? Logic.dayHeight(card, this._line())
                : Logic.sheetHeight(sheet.natural, card, this._line());
            if (!sheet.closing)
                sheet.target = target;
            if (target !== sheet.height.to)
                sheet.height.go(target, still ? 0 : sheet.closing ? Motion.vanish : Motion.appear);
        }
        this._step();
    }

    // The height of a line of text
    _line() {
        if (!this._lineHeight) {
            const text = label('X', {visible: false});
            this._host.add_child(text);
            this._lineHeight = text.get_preferred_height(-1)[1];
            text.destroy();
        }
        return this._lineHeight;
    }

    _step() {
        if (!this._card)
            return;
        const at = now(), width = this._host.width, card = Math.round(this._card.value(at));
        let moves = this._card.moves(at);
        this._host.set_height(card);
        for (const sheet of [...this._sheets]) {
            const pulled = sheet.pulled.value(at), value = Math.max(0, sheet.height.value(at) - pulled);
            if (sheet.closing && !sheet.height.moves(at)) {
                this._sheets.splice(this._sheets.indexOf(sheet), 1);
                this._drop(sheet);
                continue;
            }
            moves ||= sheet.height.moves(at) || sheet.pulled.moves(at);
            sheet.whole ||= !sheet.closing && !sheet.height.moves(at);
            const height = Math.min(Math.round(value), card);
            size(sheet.shade, width, card);
            sheet.shade.opacity = sheet.target > 0 ? Math.round(255 * Math.min(1, value / sheet.target)) : 0;
            if (sheet.cover) {
                const aside = sheet.shown.aside;
                sheet.cover.set_position(0, aside ? card - height : 0);
                size(sheet.cover, width, aside ? height : card);
            }
            sheet.edge.set_position(0, card - height);
            size(sheet.edge, width, height);
            // (lower than both its corners together, it is cut off from above: its lower corners stay the card's)
            sheet.panel.set_position(0, Math.min(0, height - sheet.low));
            size(sheet.panel, width, Math.max(height, sheet.low));
            size(sheet.holder, width, sheet.whole && pulled === 0 ? height : sheet.target);
        }
        if (this._sheets.length === 0 && !moves)
            return this._rest();
        if (moves && !this._frames.is_playing())
            this._frames.start();
        else if (!moves && this._frames.is_playing())
            this._frames.stop();
    }

    // What the keyboard is on is always in view
    _follow() {
        const focus = global.stage.get_key_focus(), shown = this.top?.shown;
        if (!focus || !shown || !shown.body.contains(focus))
            return;
        const adjustment = shown.scroll.vadjustment ?? shown.scroll.vscroll?.adjustment;
        const y = focus.get_transformed_position()[1] - shown.body.get_transformed_position()[1];
        adjustment.value = Math.max(Math.min(adjustment.value, y), y + focus.height - adjustment.page_size);
    }

    destroy() {
        this.clear();
        global.stage.disconnect(this._focusId);
        this._host.disconnect(this._hostId);
    }
}
