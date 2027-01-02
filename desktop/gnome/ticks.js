// The box that ticks a task off, and the time its row waits to be taken back. How all of it moves is
// in logic.js (boxFrame, waitTicked, leavingPlaces); here it is painted, only while it moves: at rest
// nothing runs. The ring and the rays reach over the box and take no clicks.

import Cairo from 'cairo';
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Pango from 'gi://Pango';
import St from 'gi://St';

import * as Logic from './logic.js';
import {Look, frames, now, overPicture, rgbOf} from './parts.js';

const INSIDE = 18, LINE = 2;   // px: .checkthat-check in the stylesheet
const SIDE = INSIDE + 2 * LINE;
const CORNER = 6;
const FIELD = 50;              // the units around the box, with room for the ring and the rays

function square(cr, size) {
    const edge = size / 2, r = CORNER * size / SIDE;
    cr.newSubPath();
    [[1, -1], [1, 1], [-1, 1], [-1, -1]].forEach(([x, y], i) =>
        cr.arc(x * (edge - r), y * (edge - r), r, (i - 1) * Math.PI / 2, i * Math.PI / 2));
    cr.closePath();
}

function paint(cr, px, frame, left, beat) {
    const unit = SIDE / Logic.TICK_BOX, accent = rgbOf(Look.accent);
    cr.scale(px, px);
    cr.setLineCap(Cairo.LineCap.ROUND);
    cr.setLineJoin(Cairo.LineJoin.ROUND);
    const pen = (color, alpha) => {
        cr.setSourceRGBA(...color, alpha);
        cr.setLineWidth(Logic.TICK_PEN * unit);
        cr.newPath();
        for (let i = 0; i < frame.pen.length; i += 2)
            cr[i ? 'lineTo' : 'moveTo']((frame.pen[i] - 12) * unit, (frame.pen[i + 1] - 12) * unit);
        cr.stroke();
    };

    // Done means faded, the box as a whole
    cr.save();
    cr.pushGroup();
    cr.scale(frame.scale, frame.scale);
    if (frame.edge > 0) {
        cr.setSourceRGBA(0.5, 0.5, 0.5, 0.7 * frame.edge);
        cr.setLineWidth(LINE);
        cr.newPath();
        square(cr, SIDE - LINE);
        cr.stroke();
    }
    if (frame.pen.length > 0 && frame.ink < 1)
        pen(accent, 1);
    if (frame.fill > 0) {
        cr.setSourceRGBA(...accent, frame.fill);
        cr.newPath();
        square(cr, SIDE * frame.size);
        cr.fill();
    }
    if (frame.pen.length > 0 && frame.ink > 0)
        pen([1, 1, 1], frame.ink);
    cr.popGroupToSource();
    cr.paintWithAlpha(1 - 0.4 * frame.grey);
    cr.restore();

    const ring = left === null ? frame.rays : left > 0 ? frame.ring : 0;
    if (ring > 0) {
        // (it runs out clockwise: what is left ends at the top)
        cr.setLineCap(Cairo.LineCap.BUTT);
        cr.setSourceRGBA(...accent, ring);
        cr.setLineWidth((frame.ringWidth + 1.3 * beat) * unit);
        cr.newPath();
        cr.arc(0, 0, frame.ringRadius * unit, (1.5 - 2 * (left ?? 1)) * Math.PI, 1.5 * Math.PI);
        cr.stroke();
        cr.setLineCap(Cairo.LineCap.ROUND);
    }
    if (frame.rays > 0) {
        cr.setSourceRGBA(...accent, frame.rays);
        cr.setLineWidth(Logic.TICK_RAY * unit);
        cr.newPath();
        for (let ray = 0; ray < 8; ray++) {
            const x = Math.cos((ray + 0.5) * Math.PI / 4) * unit, y = Math.sin((ray + 0.5) * Math.PI / 4) * unit;
            cr.moveTo(x * frame.rayFrom, y * frame.rayFrom);
            cr.lineTo(x * (frame.rayFrom + frame.rayLength), y * (frame.rayFrom + frame.rayLength));
        }
        cr.stroke();
    }
}

// One box. It goes with the tap; what the data say follows (follow)
export class TickBox {
    // waits: the Waiting of its list, or null where ticked rows stay; onTap(done); onDraw(frame): for
    // the rest of the row
    constructor(key, done, waits, onTap, onDraw) {
        this.key = key;
        this._waits = waits;
        this._onTap = onTap;
        this._onDraw = onDraw;
        this._mark = Logic.boxAt(done);
        this.actor = new St.Button({style_class: 'checkthat-check', can_focus: true});
        this.actor.set_y_align(Clutter.ActorAlign.CENTER);
        this.actor.connect('clicked', () => this.tap());
        this.actor.connect('destroy', () => {
            this._gone = true;
            this._frames?.stop();
        });
    }

    get done() {
        return this._mark.done;
    }

    get frame() {
        return Logic.boxFrame(this._mark, now());
    }

    tap() {
        if (this._waits?.goes(this.key))
            return;
        this._mark = Logic.boxTap(this._mark, now(), Look.still());
        this.step();
        this._onTap(this._mark.done);
    }

    follow(done) {
        this._mark = Logic.boxFollow(this._mark, done, now(), Look.still());
        this.step();
    }

    // After a change, and with every frame while it moves or its row waits
    step() {
        if (this._gone)
            return;
        const moves = Logic.boxMoves(this._mark, now());
        if (moves) {
            this._frames ??= frames(this.actor, () => this.step());
            if (!this._frames.is_playing())
                this._frames.start();
        } else {
            this._frames?.stop();
        }
        // (only a ticked one is painted, so the others cost nothing)
        const painted = this._mark.done || moves;
        if (painted && !this._picture) {
            this._picture = overPicture(INSIDE, Math.ceil(SIDE / Logic.TICK_BOX * FIELD), (cr, px) => {
                const waiting = this._waits?.has(this.key);
                paint(cr, px, this.frame, this._waits ? waiting ? this._waits.left(this.key) : 0 : null, waiting ? this._waits.beat() : 0);
            });
            this.actor.child = this._picture.place;
            this.actor.add_style_pseudo_class('checked');
        } else if (!painted && this._picture) {
            this._picture.place.destroy();
            this._picture = null;
            this.actor.remove_style_pseudo_class('checked');
        }
        this._picture?.area.queue_repaint();
        this._onDraw(this.frame);
    }
}

// The title of a row, struck through from the left
export class StruckTitle {
    constructor(title) {
        this._title = title;
        this.actor = new St.Widget({layout_manager: new Clutter.BinLayout(), x_expand: true});
        title.x_expand = true;
        this.actor.add_child(title);
    }

    // (the whole line is the letters' own; only on its way it is one of ours, in the same place)
    draw(share, opacity) {
        const title = this._title;
        title.opacity = opacity;
        if (share >= 1)
            title.add_style_class_name('checkthat-done');
        else
            title.remove_style_class_name('checkthat-done');
        if (share <= 0 || share >= 1 || !title.mapped) {
            this._line?.destroy();
            this._line = null;
            return;
        }
        if (!this._line) {
            const color = title.get_theme_node().get_foreground_color();
            this._line = new St.Widget({style: `background-color: rgb(${color.red}, ${color.green}, ${color.blue});`});
            this._line.set_x_align(Clutter.ActorAlign.START);
            this._line.set_y_align(Clutter.ActorAlign.START);
            this.actor.add_child(this._line);
        }
        const layout = title.clutter_text.get_layout();
        const context = layout.get_context();
        const metrics = context.get_metrics(layout.get_font_description() ?? context.get_font_description(), null);
        this._line.translation_y = Math.round((layout.get_baseline() - metrics.get_strikethrough_position()) / Pango.SCALE);
        this._line.set_size(Math.round(layout.get_pixel_size()[0] * share), Math.max(1, Math.round(metrics.get_strikethrough_thickness() / Pango.SCALE)));
        this._line.opacity = opacity;
    }
}

// The ticked rows of the list that wait to be taken back, and those that leave. Runs only while there
// are some
export class Waiting {
    // list: the RowList; listed(): what it shows, with the headings; onGone(keys): these have left
    constructor(list, listed, onGone) {
        this._list = list;
        this._listed = listed;
        this._onGone = onGone;
        this._waiting = Logic.noWaiting();
        this._leaving = null;      // {keys, places, start, length}
        this._held = new Set();    // the rows under the mouse or with the keyboard
        this._timer = 0;
        this._frames = frames(list.actor, () => this.step());
    }

    ticked(key) {
        this._waiting = Logic.waitTicked(this._waiting, key, now(), Look.still());
        this.step();
    }

    back(keys) {
        this._waiting = Logic.waitBack(this._waiting, keys);
        this.step();
    }

    // The list was left: nothing waits any more
    clear() {
        this._waiting = Logic.noWaiting();
        this._end();
        this._plan(now());
    }

    // It doesn't leave from under the mouse or the keyboard
    hold(key, on) {
        if (on)
            this._held.add(key);
        else if (this._held.delete(key) && this.has(key))
            this._wait(1);
    }

    has(key) {
        return this._waiting.rows[key] !== undefined;
    }

    goes(key) {
        return this._leaving?.places[key] !== undefined;
    }

    left(key) {
        return Look.still() ? Logic.waitLeftBySeconds(this._waiting, key, now()) : Logic.waitLeft(this._waiting, key, now());
    }

    beat() {
        return Look.still() ? 0 : Logic.waitBeat(this._waiting, now());
    }

    step() {
        const at = now();
        if (this._leaving) {
            if (at - this._leaving.start < this._leaving.length) {
                this._place(at);
                this._plan(at);
                return;
            }
            const keys = this._leaving.keys;
            this._end(() => this._onGone(keys));
        }
        // (one group after another)
        if (Logic.isWaiting(this._waiting) && at >= this._waiting.due && ![...this._held].some(key => this.has(key))) {
            const keys = Object.keys(this._waiting.rows);
            this._waiting = Logic.noWaiting();
            if (Look.still()) {
                this._onGone(keys);
            } else {
                const places = Logic.leavingPlaces(this._listed(), keys);
                this._leaving = {keys, places, start: at, length: Logic.leavingLength(keys.filter(key => places[key] !== undefined).length)};
            }
        }
        for (const row of this._list.rows) {
            if (this.has(row.checkthatKey))
                row.checkthatBox.step();
        }
        this._plan(at);
    }

    // To the side, and the gap closes after it
    _place(at) {
        for (const row of this._list.rows) {
            const place = this._leaving.places[row.checkthatKey];
            if (place === undefined)
                continue;
            const away = Logic.rowAway(at - this._leaving.start, place), shut = Logic.gapShut(at - this._leaving.start, place);
            row.checkthatFull ??= [row.height, row.margin_bottom];
            row.translation_x = Logic.ROW_WAY * away;
            row.opacity = Math.round(255 * (1 - away));
            if (shut > 0) {
                row.clip_to_allocation = true;
                row.set_height(row.checkthatFull[0] * (1 - shut));
                row.margin_bottom = row.checkthatFull[1] * (1 - shut);
            }
        }
    }

    // The leaving is over; a row that is still in the list after `change` (it is open again) is whole
    _end(change = null) {
        this._leaving = null;
        change?.();
        for (const row of this._list.rows) {
            if (!row.checkthatFull)
                continue;
            row.translation_x = 0;
            row.opacity = 255;
            row.clip_to_allocation = false;
            row.set_height(-1);
            row.margin_bottom = row.checkthatFull[1];
            row.checkthatFull = null;
        }
    }

    // What wakes it next: frames, and the time itself (also when no frames come)
    // (the time the step went by: with a later one the end could pass between the two, and nothing would wake it)
    _plan(at) {
        const runs = Logic.isWaiting(this._waiting) && at < this._waiting.due;
        const moves = !Look.still() && (this._leaving !== null || runs);
        if (moves && !this._frames.is_playing())
            this._frames.start();
        else if (!moves && this._frames.is_playing())
            this._frames.stop();
        if (this._leaving)
            this._wait(Math.max(1, this._leaving.start + this._leaving.length - at) + 5);
        else
            this._wait(!runs ? 0 : (Look.still() ? Logic.waitNextSecond(this._waiting, at) : this._waiting.due - at) + 5);
    }

    _wait(ms) {
        if (ms > 0 && this._timer && Math.abs(this._until - now() - ms) < 50)
            return;
        if (this._timer)
            GLib.source_remove(this._timer);
        this._until = now() + ms;
        this._timer = ms <= 0 ? 0 : GLib.timeout_add(GLib.PRIORITY_DEFAULT, Math.ceil(ms), () => {
            this._timer = 0;
            this.step();
            return GLib.SOURCE_REMOVE;
        });
    }

    destroy() {
        this._waiting = Logic.noWaiting();
        this._frames.stop();
        this._wait(0);
    }
}
