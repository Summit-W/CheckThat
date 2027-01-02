// Draws how the widgets on the phone move: the launcher plays these drawings by itself (AnimatedVectorDrawable as the
// drawing of a ProgressBar), so they can't be computed there. Shapes and times come from logic.js (logoPose, tickFrame),
// the same as in the app. Regenerate after changing them:
//
//   node android/widget-motion.mjs        (--check: says whether the files are up to date)
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadLogic } from "../desktop/tests/logic-cases.mjs";

const L = loadLogic();
const res = new URL("app/src/main/res/", import.meta.url);
const rad = Math.PI / 180;
const n = (x) => String(Number(x.toFixed(2)) || 0);
const fine = (x) => String(Number(x.toFixed(4)) || 0);

// ── shapes ────────────────────────────────────────────────────
// A path as [letter, ...numbers]: the same letters at every moment, so that one turns into another

const text = (path) => path.map(([c, ...at]) => c + at.map(n).join(",")).join("");

/** An arc around x, y as so many curves */
function arc(x, y, r, from, to, parts) {
    const step = (to - from) / parts * rad, k = 4 / 3 * Math.tan(step / 4);
    return Array.from({ length: parts }, (_, i) => {
        const a = from * rad + i * step, b = a + step;
        return ["C", x + r * (Math.cos(a) - k * Math.sin(a)), y + r * (Math.sin(a) + k * Math.cos(a)),
            x + r * (Math.cos(b) + k * Math.sin(b)), y + r * (Math.sin(b) - k * Math.cos(b)), x + r * Math.cos(b), y + r * Math.sin(b)];
    });
}
// (from the top, clockwise: what is left of a ring ends there)
export const circle = (x, y, r) => [["M", x, y - r], ...arc(x, y, r, -90, 270, 4), ["Z"]];
const box = (x, y, side, r) => {
    const a = side / 2, corner = (cx, cy, from) => arc(x + cx * (a - r), y + cy * (a - r), r, from, from + 90, 1)[0];
    return [["M", x - a + r, y - a], ["L", x + a - r, y - a], corner(1, -1, -90), ["L", x + a, y + a - r], corner(1, 1, 0),
        ["L", x - a + r, y + a], corner(-1, 1, 90), ["L", x - a, y - a + r], corner(-1, -1, 180), ["Z"]];
};

const DISC = 8.6;
/**
 * The disc with its two hands cut out, as one line around: along the rim to hand b, around both hands and back. A hand
 * that ends inside is reached by a cut without a width. The hands stand at a right angle (in rest, turning and as the tick).
 */
export function disc(h, a, b) {
    const ua = [Math.cos(a * rad), Math.sin(a * rad)], ub = [Math.cos(b * rad), Math.sin(b * rad)], w = h.w / 2;
    const at = (la, lb) => [h.x + la * ua[0] + lb * ub[0], h.y + la * ua[1] + lb * ub[1]];
    const inside = ([x, y]) => Math.hypot(x - 12, y - 12) < DISC;
    const angle = ([x, y]) => Math.atan2(y - 12, x - 12) / rad;
    // Where the edge of hand b, `side` from its middle, meets the rim
    const meets = (side) => {
        const [x, y] = at(side, 0), along = (x - 12) * ub[0] + (y - 12) * ub[1];
        return at(side, -along + Math.sqrt(along * along + DISC * DISC - (x - 12) ** 2 - (y - 12) ** 2));
    };
    const open = !inside(at(w, h.lb)) && !inside(at(-w, h.lb));
    let tip = at(0, h.lb + w);
    if (!inside(tip)) tip = [12 + DISC * Math.cos(angle(tip) * rad), 12 + DISC * Math.sin(angle(tip) * rad)];
    const rim = [12 + DISC * Math.cos(angle(tip) * rad), 12 + DISC * Math.sin(angle(tip) * rad)];
    const [near, far] = open ? [meets(w), meets(-w)] : [rim, rim];
    const from = angle(near);
    let to = angle(far);
    while (to > from - (open ? 0 : 1)) to -= 360;
    const still = ([x, y]) => ["C", x, y, x, y, x, y];
    // (the round end doesn't reach over the rim)
    const held = ([c, ...p]) => [c, ...[0, 2, 4].flatMap((i) => {
        const far = Math.max(1, Math.hypot(p[i] - 12, p[i + 1] - 12) / DISC);
        return [12 + (p[i] - 12) / far, 12 + (p[i + 1] - 12) / far];
    })];
    const end = at(0, h.lb), elbow = at(0, 0), top = at(h.la, 0);
    return [
        ["M", ...near], ...arc(12, 12, DISC, from, to, 8),
        ["L", ...(open ? far : tip)], open ? still(far) : held(arc(...end, w, b, b + 90, 1)[0]),
        ["L", ...at(-w, 0)], arc(...elbow, w, a + 180, a + 270, 1)[0],
        ["L", ...at(h.la, -w)], ...arc(...top, w, a - 90, a + 90, 2),
        ["L", ...at(w, w)], ["L", ...(open ? near : at(w, h.lb))], open ? still(near) : held(arc(...end, w, b - 90, b, 1)[0]), ["Z"],
    ];
}

/** The written tick as a hole: the line of the pen around its three points */
export function tickHole() {
    const [x1, y1, x2, y2, x3, y3] = L.penStroke(1, 1, 0), w = L.TICK_PEN / 2;
    const d = Math.atan2(y2 - y1, x2 - x1), u = Math.atan2(y3 - y2, x3 - x2);
    const off = (x, y, way, side) => [x + side * w * Math.sin(way), y - side * w * Math.cos(way)];
    // (the inner edges meet over the corner)
    const half = (d - u) / 2, m = (d + u) / 2, inner = [x2 + w / Math.cos(half) * Math.sin(m), y2 - w / Math.cos(half) * Math.cos(m)];
    return [["M", ...off(x1, y1, d, 1)], ["L", ...inner], ["L", ...off(x3, y3, u, 1)], ...arc(x3, y3, w, u / rad - 90, u / rad + 90, 2),
        ["L", ...off(x2, y2, u, -1)], ...arc(x2, y2, w, u / rad + 90, d / rad + 90, 1), ["L", ...off(x1, y1, d, -1)],
        ...arc(x1, y1, w, d / rad + 90, d / rad + 270, 2), ["Z"]];
}

// ── motion ────────────────────────────────────────────────────

const SYSTEM = { linear: "@android:interpolator/linear", sine: "@android:interpolator/accelerate_decelerate" };

function animator(name, from, to, start, length, { way = "linear", repeat = 0, back = false, type = "floatType" } = {}) {
    const attributes = `android:propertyName="${name}" android:valueType="${type}" android:valueFrom="${from}" android:valueTo="${to}" ` +
        `android:startOffset="${Math.round(start)}" android:duration="${Math.max(1, Math.round(length))}"` +
        (repeat ? ` android:repeatCount="${repeat}"` : "") + (back ? ' android:repeatMode="reverse"' : "");
    return SYSTEM[way] ? `<objectAnimator ${attributes} android:interpolator="${SYSTEM[way]}" />`
        : `<objectAnimator ${attributes}><aapt:attr name="android:interpolator"><pathInterpolator android:pathData="${way}" /></aapt:attr></objectAnimator>`;
}

/** The points of a curve that are needed to keep within `tolerance` of it */
function simpler(points, tolerance) {
    const [x1, y1] = points[0], [x2, y2] = points.at(-1);
    let worst = 0, at = 0;
    points.forEach(([x, y], i) => {
        const off = Math.abs(y - (y1 + (y2 - y1) * (x - x1) / (x2 - x1)));
        if (off > worst) [worst, at] = [off, i];
    });
    return worst <= tolerance ? [points[0], points.at(-1)] : [...simpler(points.slice(0, at + 1), tolerance).slice(0, -1), ...simpler(points.slice(at), tolerance)];
}

/** One number that changes as value(t) does between two times: an animator for each way up or down */
function follow(name, value, from, to, tolerance = 0.01, start = 0) {
    const steps = Math.ceil((to - from) / 4), points = Array.from({ length: steps + 1 }, (_, i) => from + (to - from) * i / steps).map((t) => [t, value(t)]);
    if (points.some(([, v]) => !Number.isFinite(v))) throw new Error(name + ": not a number");
    const parts = [[points[0]]];
    for (let i = 1; i < points.length; i++) {
        const part = parts.at(-1), way = Math.sign(points[i][1] - part.at(-1)[1]), before = Math.sign(part.at(-1)[1] - part[0][1]);
        if (way && before && way !== before) parts.push([part.at(-1)]);
        parts.at(-1).push(points[i]);
    }
    return parts.filter((part) => Math.abs(part.at(-1)[1] - part[0][1]) > tolerance / 2).map((part) => {
        const [t1, v1] = part[0], [t2, v2] = part.at(-1);
        const curve = simpler(part.map(([t, v]) => [(t - t1) / (t2 - t1), (v - v1) / (v2 - v1)]), tolerance / Math.abs(v2 - v1));
        return animator(name, fine(v1), fine(v2), start + t1, t2 - t1,
            { way: curve.length === 2 ? "linear" : curve.map(([x, y], i) => (i ? "L " : "M ") + fine(x) + "," + fine(y)).join(" ") });
    });
}

/** A shape that turns into another, in short straight steps */
const morph = (shape, from, to, steps, start = 0) => Array.from({ length: steps }, (_, i) => {
    const t1 = from + (to - from) * i / steps, t2 = from + (to - from) * (i + 1) / steps;
    return animator("pathData", text(shape(t1)), text(shape(t2)), start + t1, t2 - t1, { type: "pathType" });
});

const only = (name, value, at) => animator(name, value, value, at, 1);

// ── the files ─────────────────────────────────────────────────

const group = (name, content, attributes = "") => `<group android:name="${name}"${attributes}>${content}</group>`;
const filled = (name, path, attributes = "") =>
    `<path android:name="${name}" android:fillColor="#FFFFFFFF" android:fillType="evenOdd" android:pathData="${text(path)}"${attributes} />`;
const drawn = (name, path, width, attributes = "") =>
    `<path android:name="${name}" android:strokeColor="#FFFFFFFF" android:strokeWidth="${n(width)}" android:strokeLineCap="${name === "ring" ? "butt" : "round"}" android:strokeLineJoin="round" android:pathData="${text(path)}"${attributes} />`;
const PIVOT = ' android:pivotX="12" android:pivotY="12"';
const hidden = ' android:fillAlpha="0"', unseen = ' android:strokeAlpha="0"';

const NOTE = "<!-- Generated by android/widget-motion.mjs -->";
const SPACES = 'xmlns:android="http://schemas.android.com/apk/res/android"';
/** A field of 24 units in the middle of a square of `side` dp */
function vector(content, side, unit, spaces = "") {
    const field = side / unit, edge = (field - 24) / 2;
    return `<vector${spaces} android:name="all" android:width="${side}dp" android:height="${side}dp" android:viewportWidth="${n(field)}" android:viewportHeight="${n(field)}">` +
        (edge ? `<group android:translateX="${n(edge)}" android:translateY="${n(edge)}">${content}</group>` : content) + "</vector>";
}
const still = (content, side, unit) => `<?xml version="1.0" encoding="utf-8"?>\n${NOTE}\n${vector(content, side, unit, " " + SPACES)}\n`;
const moving = (content, targets, side, unit) => `<?xml version="1.0" encoding="utf-8"?>\n${NOTE}\n` +
    `<animated-vector ${SPACES} xmlns:aapt="http://schemas.android.com/aapt">\n<aapt:attr name="android:drawable">${vector(content, side, unit)}</aapt:attr>\n` +
    Object.entries(targets).filter(([, list]) => list.length).map(([name, list]) =>
        `<target android:name="${name}"><aapt:attr name="android:animation"><set>\n${list.join("\n")}\n</set></aapt:attr></target>\n`).join("") + "</animated-vector>\n";
const layout = (drawing, side) => `<?xml version="1.0" encoding="utf-8"?>\n${NOTE}\n<ProgressBar ${SPACES} android:id="@+id/widget_motion"\n` +
    `    android:layout_width="${side}dp" android:layout_height="${side}dp" android:minWidth="${side}dp" android:minHeight="${side}dp"\n` +
    `    android:maxWidth="${side}dp" android:maxHeight="${side}dp" android:indeterminate="true" android:indeterminateOnly="true"\n` +
    `    android:indeterminateDrawable="@drawable/${drawing}" />\n`;

export const files = {};
const LOGO = 44, TICK = 40, TICK_UNIT = 16 / L.TICK_BOX;
const both = (name, drawing, side, layouts = [name]) => {
    files[`drawable/widget_${name}.xml`] = drawing;
    for (const one of layouts) files[`layout/widget_${one}.xml`] = layout(`widget_${name}`, side);
};

// ── the logo ──────────────────────────────────────────────────

const { LOGO_REST: REST, LOGO_SPIN: SPIN, LOGO_TICK: HANDS, LOGO_CHARGE: CHARGE, LOGO_BRAKE: BRAKE, LOGO_CROSS: CROSS } = L;
const SPEED = L.LOGO_TAIL[0];    // what a display can still show of the full speed; both hands turn together
const DIMMED = 0.5;              // how far they are smeared by it
const MINUTE = 60000;            // the system may have ended the app: then it stands still by itself
const tapped = { kind: "tap", was: false, answer: -1, problem: false };
const hands = (p, q, k) => Object.fromEntries(Object.keys(p).map((key) => [key, L.mix(p[key], q[key], k)]));
const turning = (content) => group("size", group("shakeX", group("shakeY", content)), PIVOT);
const logo = (spin) => `${group("halo", filled("glow", circle(12, 12, DISC), hidden), PIVOT)}` +
    turning(filled("smear", circle(12, 12, DISC), hidden) + group("spin", filled("disc", spin), PIVOT));

/** From the full speed to rest, as without an answer; `start`: when it begins, `over`: how far it is turned then */
function braking(start, over = 0) {
    const run = { ...tapped, answer: CHARGE, problem: true }, pose = (t) => L.logoPose(run, CHARGE + t);
    const share = (t) => 1 - t / BRAKE;
    const wound = (t) => L.easeInOut((t / BRAKE - 0.62) / 0.38);
    return {
        spin: follow("rotation", (t) => L.braked(SPEED, over, Math.min(1, t / BRAKE), false).angle, 0, BRAKE, 2, start),
        disc: morph((t) => disc(hands(SPIN, REST, wound(t)), -90, 0), 0.62 * BRAKE, BRAKE, 8, start),
        smear: follow("fillAlpha", (t) => DIMMED * pose(t).fan, 0, BRAKE, 0.02, start),
        glow: follow("fillAlpha", (t) => 0.3 * pose(t).bright, 0, BRAKE, 0.01, start),
        halo: ["scaleX", "scaleY"].flatMap((name) => follow(name, (t) => 1 + 3.4 / DISC * pose(t).bright, 0, BRAKE, 0.01, start)),
        size: ["scaleX", "scaleY"].flatMap((name) => follow(name, (t) => pose(t).scale, 0, BRAKE, 0.005, start)),
        // (it trembles less and less)
        ...trembling((t) => 0.95 * share(t) ** 4, 0, BRAKE * 0.6, start),
    };
}

/** The two waves of the logo's trembling; how strong it is changes in steps */
function trembling(strength, from, to, start = 0) {
    const waves = { shakeX: ["translateX", Math.PI / 0.151], shakeY: ["translateY", Math.PI / 0.173] };
    return Object.fromEntries(Object.entries(waves).map(([target, [name, half]]) => {
        const length = Math.round(half), list = [];
        for (let t = from; t < to; t += 10 * length) {
            const by = strength(t + 5 * length);
            if (by >= 0.03) list.push(animator(name, fine(-by), fine(by), start + t, length, { way: "sine", repeat: 9, back: true }));
        }
        return [target, [...list, only(name, 0, start + to + 10 * length)]];
    }));
}
const joined = (...parts) => {
    const all = {};
    for (const part of parts) for (const [name, list] of Object.entries(part)) (all[name] ??= []).push(...list);
    return all;
};

{
    const pose = (t) => L.logoPose(tapped, t);
    const round = Math.round(360 / SPEED), rounds = Math.floor((MINUTE - CHARGE) / round), end = CHARGE + rounds * round;
    const breath = 950, breaths = 2 * Math.floor((end - CHARGE) / breath / 2);
    const spun = (t) => L.woundUp(0, t) * SPEED / L.LOGO_TOP[0];
    const waiting = (name, a, b) => animator(name, fine(a), fine(b), CHARGE, breath, { way: "sine", repeat: breaths - 1, back: true });
    const strong = L.logoPose(tapped, CHARGE - 1), weak = L.logoPose(tapped, CHARGE + 950 * 3);
    const halo = (p) => 1 + 3.4 / DISC * p.bright;
    const shaken = Object.fromEntries(Object.entries({ shakeX: ["translateX", 21], shakeY: ["translateY", 18] }).map(([target, [name, length]]) =>
        [target, [animator(name, -0.75, 0.75, CHARGE + 10 * length, length, { way: "sine", repeat: 2 * Math.floor((end - CHARGE) / length / 2) - 21, back: true })]]));
    const last = braking(end, spun(CHARGE));
    both("logo_turning", moving(logo(disc(REST, -90, 0)), joined(
        {
            disc: morph((t) => disc(hands(REST, SPIN, L.easeInOut(t / 260)), -90, 0), 0, 260, 6),
            spin: [...follow("rotation", spun, 0, CHARGE, 2),
                animator("rotation", fine(spun(CHARGE) % 360), fine(spun(CHARGE) % 360 + 360), CHARGE, round, { repeat: rounds - 1 })],
            smear: follow("fillAlpha", (t) => DIMMED * pose(t).fan, 0, CHARGE - 1, 0.02),
            glow: [...follow("fillAlpha", (t) => 0.3 * pose(t).bright, 0, CHARGE - 1), waiting("fillAlpha", 0.3 * strong.bright, 0.3 * weak.bright)],
            halo: ["scaleX", "scaleY"].flatMap((name) => [...follow(name, (t) => halo(pose(t)), 0, CHARGE - 1), waiting(name, halo(strong), halo(weak))]),
            size: ["scaleX", "scaleY"].flatMap((name) => [...follow(name, (t) => pose(t).scale, 0, CHARGE - 1, 0.005), waiting(name, strong.scale, weak.scale)]),
        },
        trembling((t) => pose(Math.min(t, CHARGE - 1)).shake, 0, CHARGE - 200), shaken, last,
    ), LOGO, 1), LOGO);
}
{
    // Without a connection: it brakes, goes grey and is crossed out
    const crossed = readFileSync(new URL("drawable/ic_logo_crossed.xml", res), "utf8").match(/pathData="([^"]+)"/)[1];
    const raw = (name, attributes = "") => `<path android:name="${name}" android:fillColor="#FFFFFFFF" android:fillType="evenOdd" android:pathData="${crossed}"${attributes} />`;
    both("logo_stopping", moving(logo(disc(SPIN, -90, 0)) + raw("crossed", hidden) +
        drawn("line", [["M", 4.6, 4.6], ["L", 19.4, 19.4]], 1.7, ' android:trimPathEnd="0"'), joined(braking(0), {
        line: follow("trimPathEnd", (t) => L.easeInOut((t - BRAKE) / CROSS), BRAKE, BRAKE + CROSS),
        disc: follow("fillAlpha", (t) => 1 - L.easeInOut((t - BRAKE) / CROSS), BRAKE, BRAKE + CROSS),
        crossed: follow("fillAlpha", (t) => L.easeInOut((t - BRAKE) / CROSS), BRAKE, BRAKE + CROSS),
        all: follow("alpha", (t) => 1 - 0.2 * L.easeInOut((t - BRAKE) / CROSS * 1.2), BRAKE, BRAKE + CROSS),
    }), LOGO, 1), LOGO);
    both("logo_crossed", still(raw("crossed"), LOGO, 1), LOGO);
}
{
    // The bang with the tick, and back to the logo
    const run = { ...tapped, answer: CHARGE }, pose = (s) => L.logoPose(run, CHARGE + s);
    const { LOGO_BOOM: BOOM, LOGO_HOLD: HOLD, LOGO_BACK: BACK } = L;
    const reach = (s) => 1 - (1 - pose(s).ring) ** 3;
    const rays = (s) => Array.from({ length: 12 }, (_, i) => {
        const way = (i * 30 + 15) * rad, from = 10 + (i % 2 ? 10 : 7) * reach(s), to = from + 6 * (1 - pose(s).ring) * Math.min(1, pose(s).ring * 6);
        return [["M", 12 + from * Math.cos(way), 12 + from * Math.sin(way)], ["L", 12 + to * Math.cos(way), 12 + to * Math.sin(way)]];
    }).flat();
    const last = BOOM - 1, ring = (s) => circle(12, 12, DISC + 8.5 * reach(s));
    both("logo_tick", moving(drawn("ring", ring(0), 2) + drawn("rays", rays(0), 0.7) + group("size", filled("disc", disc(HANDS, -135, -45)), PIVOT), {
        ring: [...morph(ring, 0, last, 8), ...follow("strokeWidth", (s) => 0.2 + 1.8 * (1 - pose(s).ring), 0, last, 0.05),
            ...follow("strokeAlpha", (s) => 0.7 * (1 - pose(s).ring) ** 2, 0, last), only("strokeAlpha", 0, BOOM)],
        rays: [...morph(rays, 0, last, 10), ...follow("strokeAlpha", (s) => 1 - pose(s).ring ** 2, 0, last), only("strokeAlpha", 0, BOOM)],
        size: ["scaleX", "scaleY"].flatMap((name) => [...follow(name, (s) => pose(s).scale, 0, last, 0.005), only(name, 1, BOOM)]),
        disc: morph((s) => {
            const p = pose(s);
            return disc(p.hands, p.a, p.b);
        }, BOOM + HOLD, BOOM + HOLD + BACK, 12),
    }, LOGO, 1), LOGO);
    both("logo_rest", still(filled("disc", disc(REST, -90, 0)), LOGO, 1), LOGO);
}

// ── the box of a task ─────────────────────────────────────────

{
    const { TICK_HIT: HIT, TICK_LENGTH: LENGTH, TICK_WAIT: WAIT, RING_SETTLED: SETTLED } = L, frame = L.tickFrame;
    const edge = box(12, 12, L.TICK_BOX - L.TICK_BOX_LINE, 6), full = [...box(12, 12, L.TICK_BOX, 6.8), ...tickHole()];
    const pen = L.penStroke(1, 1, 0), written = [["M", pen[0], pen[1]], ["L", pen[2], pen[3]], ["L", pen[4], pen[5]]];
    const down = Math.hypot(pen[2] - pen[0], pen[3] - pen[1]), up = Math.hypot(pen[4] - pen[2], pen[5] - pen[3]);
    const share = (t) => {
        const p = frame(t).pen;
        let way = p.length ? Math.hypot(p[2] - p[0], p[3] - p[1]) : 0;
        if (p.length > 4) way += Math.min(up, Math.hypot(p[4] - p[2], p[5] - p[3]));
        return way / (down + up);
    };
    const rays = (t) => Array.from({ length: 8 }, (_, i) => {
        const way = (i + 0.5) * Math.PI / 4, { rayFrom: from, rayLength: length } = frame(t);
        return [["M", 12 + from * Math.cos(way), 12 + from * Math.sin(way)], ["L", 12 + (from + length) * Math.cos(way), 12 + (from + length) * Math.sin(way)]];
    }).flat();
    const ring = (t) => circle(12, 12, frame(t).ringRadius), rest = frame(LENGTH), hit = HIT + 1, waved = HIT + 380;
    const GREY = 0.6;
    // (the empty one and the one ticked before, in a field of 24)
    files["drawable/ic_box.xml"] = still(drawn("edge", edge, L.TICK_BOX_LINE), 24, 1);
    files["drawable/ic_box_checked.xml"] = still(filled("full", full), 24, 1);
    // The pen, the bang and the ring that runs out
    both("tick_writing", moving(
        drawn("ring", ring(hit), rest.ringWidth, unseen) + drawn("rays", rays(hit), L.TICK_RAY, unseen) +
        group("size", drawn("edge", edge, L.TICK_BOX_LINE) + drawn("pen", written, L.TICK_PEN, ' android:trimPathEnd="0"') +
            group("grown", filled("full", full, hidden), PIVOT), PIVOT), {
            size: ["scaleX", "scaleY"].flatMap((name) => follow(name, (t) => frame(t).scale, 0, LENGTH, 0.005)),
            edge: follow("strokeAlpha", (t) => frame(t).edge, HIT, HIT + 70, 0.05),
            pen: [...follow("trimPathEnd", share, 0, HIT), only("strokeAlpha", 0, hit)],
            grown: ["scaleX", "scaleY"].flatMap((name) => follow(name, (t) => frame(t).size, HIT, HIT + 70, 0.02)),
            full: [only("fillAlpha", 1, hit), ...follow("fillAlpha", (t) => 1 - (1 - GREY) * frame(t).grey, HIT + 120, LENGTH)],
            ring: [...morph(ring, hit, HIT + SETTLED, 10), ...follow("strokeWidth", (t) => frame(t).ringWidth, hit, waved, 0.05),
                ...follow("strokeAlpha", (t) => frame(t).ring, hit, waved), animator("trimPathStart", 0, 1, HIT + SETTLED, WAIT - SETTLED)],
            rays: [...morph(rays, hit, waved, 8), ...follow("strokeAlpha", (t) => frame(t).rays, hit, waved)],
        }, TICK, TICK_UNIT), TICK);
    // Written and waiting: only the ring goes on. When another one is ticked it fills up again from what is left;
    // two layouts of each, as the launcher starts a drawing anew only in another layout
    const waiting = (left) => {
        const filling = left < 1 ? 220 : 0, length = left < 1 ? HIT + WAIT : HIT + WAIT - LENGTH;
        return moving(drawn("ring", circle(12, 12, rest.ringRadius), rest.ringWidth, ` android:strokeAlpha="${fine(rest.ring)}" android:trimPathStart="${fine(1 - left)}"`) +
            filled("full", full, ` android:fillAlpha="${GREY}"`), {
            ring: [...(filling ? follow("trimPathStart", (t) => (1 - left) * (1 - L.easeOut(t / filling)), 0, filling) : []),
                animator("trimPathStart", 0, 1, filling, length - filling)],
        }, TICK, TICK_UNIT);
    };
    both("tick_ring", waiting(1), TICK);
    for (const quarter of [1, 2, 3]) both(`tick_refill_${quarter}`, waiting(quarter / 4), TICK, ["a", "b"].map((one) => `tick_refill_${quarter}_${one}`));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const check = process.argv.includes("--check");
    const read = (path) => {
        try { return readFileSync(new URL(path, res), "utf8"); } catch { return ""; }
    };
    const old = Object.entries(files).filter(([path, now]) => read(path) !== now);
    if (!check) for (const [path, now] of old) writeFileSync(new URL(path, res), now);
    console.log(`${Object.keys(files).length} files, ${old.length} ${check ? "out of date: node android/widget-motion.mjs" : "written"}`);
    if (check && old.length) process.exit(1);
}
