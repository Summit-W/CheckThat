// The logo beside the gear, the one button that syncs. How it moves is in logic.js (logoNext,
// logoFrame); here it is painted, only while it moves: at rest nothing runs. The ring and the
// rays reach over the button and take no clicks.

import Cairo from 'cairo';
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import * as Logic from './logic.js';
import {Look} from './parts.js';

const SIDE = 20;         // px of the logo's 24 units
const FIELD = 46;        // the units around it, with room for the ring and the rays
const TIP_DELAY = 500;   // ms before the pointer shows the name

const now = () => GLib.get_monotonic_time() / 1000;
const rgbOf = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255);

export class LogoButton {
    // onTold(): what is wrong may be told now, or no longer (see tells)
    constructor(store, onTold) {
        this._store = store;
        this._onTold = onTold;
        this._logo = Logic.logoAt(store.problem);
        this._told = true;
        const room = Math.ceil(SIDE * FIELD / 24);
        // (a fixed layout lets the picture reach over the edges)
        const place = new St.Widget({layout_manager: new Clutter.FixedLayout(), style: `width: ${SIDE}px; height: ${SIDE}px;`});
        place.set_x_align(Clutter.ActorAlign.CENTER);
        place.set_y_align(Clutter.ActorAlign.CENTER);
        this._picture = new St.DrawingArea({style: `width: ${room}px; height: ${room}px;`, reactive: false});
        const centre = () => {
            const scale = St.ThemeContext.get_for_stage(global.stage).scale_factor;
            this._picture.set_position((SIDE - room) / 2 * scale, (SIDE - room) / 2 * scale);
        };
        centre();
        place.connect('style-changed', centre);  // (also when the scale of the display changes)
        this._picture.connect('repaint', area => this._paint(area));
        place.add_child(this._picture);
        this.actor = new St.Button({style_class: 'checkthat-icon-button', can_focus: true, track_hover: true, child: place});
        this.actor.set_y_align(Clutter.ActorAlign.CENTER);
        this.actor.connect('clicked', () => this._tap());
        this.actor.connect('notify::hover', () => this._hover());
        this.actor.connect('notify::mapped', () => this._hover());
        this.actor.connect('destroy', () => this._destroy());
        const timeline = {duration: 1000, repeat_count: -1};
        if (Clutter.Timeline.find_property?.('actor'))   // (Cinnamon's older Clutter has one clock for all)
            timeline.actor = this.actor;
        this._frames = new Clutter.Timeline(timeline);
        this._frames.connect('new-frame', () => this.step());
        this.step();
    }

    // After a tap, what is wrong shows only once the logo stands crossed out
    get tells() {
        return Logic.logoTells(this._logo);
    }

    _tap() {
        const tapped = Logic.logoTap(this._logo, this._store.finished, now(), Look.still());
        if (tapped === this._logo)
            return;
        this._logo = tapped;
        this._store.refresh();
        this.step();
    }

    // After anything that happened, and with every frame while the logo moves
    step() {
        if (this._gone)
            return;
        const store = this._store;
        const next = Logic.logoNext(this._logo, {configured: store.configured, busy: store.busy, finished: store.finished,
            problem: store.problem}, now(), Look.still());
        const changed = next !== this._logo;
        this._logo = next;
        const wake = Logic.logoWake(next);
        if (wake === 0 && !this._frames.is_playing())
            this._frames.start();
        else if (wake !== 0 && this._frames.is_playing())
            this._frames.stop();
        this._wait(wake > 0 ? wake - now() : 0);
        if (changed || wake === 0 || this._paintedIn !== Look.accent)
            this._picture.queue_repaint();
        if (changed || wake !== 0)
            this._name();
        if (this._told !== this.tells) {
            this._told = this.tells;
            this._onTold();
        }
    }

    _wait(ms) {
        if (this._waiting)
            GLib.source_remove(this._waiting);
        this._waiting = ms <= 0 ? 0 : GLib.timeout_add(GLib.PRIORITY_DEFAULT, Math.ceil(ms), () => {
            this._waiting = 0;
            this.step();
            return GLib.SOURCE_REMOVE;
        });
    }

    // 'Synchronizovat · Synchronizováno 15:42', for the pointer and for screen readers
    _name() {
        const store = this._store;
        this.actor.reactive = this.actor.can_focus = store.configured;
        this.actor.opacity = store.configured ? 255 : 102;
        const name = Logic.t(store.lang, 'sync') + (this.tells && store.syncText ? ` · ${store.syncText}` : '');
        if (this.actor.accessible_name !== name)
            this.actor.accessible_name = name;
        if (this._tip) {
            this._tip.text = name;
            this._placeTip();
        }
    }

    _hover() {
        const over = this.actor.hover && this.actor.mapped;
        if (over && !this._tip && !this._tipSoon) {
            this._tipSoon = GLib.timeout_add(GLib.PRIORITY_DEFAULT, TIP_DELAY, () => {
                this._tipSoon = 0;
                this._showTip();
                return GLib.SOURCE_REMOVE;
            });
        } else if (!over) {
            this._hideTip();
        }
    }

    _showTip() {
        this._tip = new St.Label({style_class: 'checkthat-tip', text: this.actor.accessible_name, reactive: false});
        Main.uiGroup.add_child(this._tip);
        this._placeTip();
    }

    // Under the button, on the same monitor
    _placeTip() {
        const [x, y] = this.actor.get_transformed_position();
        const monitor = Main.layoutManager.monitors.find(m => x >= m.x && x < m.x + m.width) ?? Main.layoutManager.primaryMonitor;
        const [, width] = this._tip.get_preferred_width(-1);
        const left = Math.min(x + (this.actor.width - width) / 2, monitor.x + monitor.width - width - 4);
        this._tip.set_position(Math.round(Math.max(monitor.x + 4, left)), Math.round(y + this.actor.height + 6));
    }

    _hideTip() {
        if (this._tipSoon)
            GLib.source_remove(this._tipSoon);
        this._tipSoon = 0;
        this._tip?.destroy();
        this._tip = null;
    }

    _paint(area) {
        const cr = area.get_context();
        const [width, height] = area.get_surface_size();
        const frame = Logic.logoFrame(Logic.logoRun(this._logo), now() - this._logo.at);
        const accent = rgbOf(Look.accent);
        const tones = {color: accent, disc: Logic.logoColor(accent, frame), cut: [0, 0, 0]};
        this._paintedIn = Look.accent;
        cr.translate(width / 2, height / 2);
        cr.scale(width / FIELD, width / FIELD);
        cr.translate(-12, -12);
        cr.setLineCap(Cairo.LineCap.ROUND);
        for (const shape of frame.shapes) {
            cr.setOperator(shape.tone === 'cut' ? Cairo.Operator.DEST_OUT : Cairo.Operator.OVER);
            cr.setSourceRGBA(...tones[shape.tone], shape.alpha);
            cr.newPath();
            if (shape.kind === 'circle') {
                cr.arc(...shape.at, shape.r, 0, 2 * Math.PI);
            } else {
                for (const [x1, y1, x2, y2] of shape.lines) {
                    cr.moveTo(x1, y1);
                    cr.lineTo(x2, y2);
                }
            }
            if (shape.kind === 'circle' && !shape.width) {
                cr.fill();
            } else {
                cr.setLineWidth(shape.width);
                cr.stroke();
            }
        }
        cr.$dispose();
    }

    _destroy() {
        this._gone = true;
        this._frames.stop();
        this._wait(0);
        this._hideTip();
    }
}
