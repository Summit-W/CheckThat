// The drawings that move in the widgets on the phone (android/widget-motion.mjs): up to date, and the same shapes as
// logoFrame and tickFrame draw in the app.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { disc, files, tickHole } from "../../android/widget-motion.mjs";
import { loadLogic } from "./logic-cases.mjs";

const L = loadLogic();

test("the files are up to date", () => {
    const result = spawnSync(process.execPath, [fileURLToPath(new URL("../../android/widget-motion.mjs", import.meta.url)), "--check"], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stdout + result.stderr);
});

// A path as a polygon, and whether a point is in it (even-odd)
function polygon(path) {
    const points = [];
    for (const [letter, ...at] of path) {
        if (letter === "C") {
            const [x0, y0] = points.at(-1), [x1, y1, x2, y2, x3, y3] = at;
            for (let i = 1; i <= 12; i++) {
                const t = i / 12, u = 1 - t;
                points.push([u ** 3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3, u ** 3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3]);
            }
        } else if (letter !== "Z") points.push(at);
    }
    return points;
}
function within(points, x, y) {
    let inside = false;
    points.forEach(([x1, y1], i) => {
        const [x2, y2] = points[(i + 1) % points.length];
        if ((y1 > y) !== (y2 > y) && x < x1 + (x2 - x1) * (y - y1) / (y2 - y1)) inside = !inside;
    });
    return inside;
}
// How far a point is from a line between two others
function away(x, y, x1, y1, x2, y2) {
    const k = Math.min(1, Math.max(0, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2 || 1)));
    return Math.hypot(x - x1 - k * (x2 - x1), y - y1 - k * (y2 - y1));
}
/** Compares two shapes where a point isn't nearly on an edge: each says how deep in it a point is */
function same(points, depth, what, near = 0.12) {
    let compared = 0;
    for (let x = 2.13; x < 22; x += 0.37) for (let y = 2.13; y < 22; y += 0.37) {
        const d = depth(x, y);
        if (Math.abs(d) < near) continue;
        compared++;
        assert.equal(within(points, x, y), d > 0, `${what} at ${x.toFixed(2)}, ${y.toFixed(2)}`);
    }
    assert.ok(compared > 1500);
}

test("the disc with its hands is the one of logoFrame", () => {
    const tap = { kind: "tap", was: false, answer: L.LOGO_CHARGE, problem: false }, bang = L.LOGO_CHARGE + L.LOGO_BOOM;
    for (const [what, run, t] of [["rest", { kind: "rest", was: false, answer: -1, problem: false }, 0],
        ["tick", tap, bang + 300], ...[40, 150, 230, 300, 400].map((s) => [`back ${s}`, tap, bang + L.LOGO_HOLD + s])]) {
        const pose = L.logoPose(run, t), cut = L.logoFrame(run, t).shapes.find((shape) => shape.tone === "cut");
        same(polygon(disc(pose.hands, pose.a, pose.b)), (x, y) => Math.min(8.6 - Math.hypot(x - 12, y - 12),
            ...cut.lines.map((at) => away(x, y, ...at) - cut.width / 2)), what, what.startsWith("back") ? 0.35 : 0.12);  // (as the hand goes over the rim)
    }
    for (const k of [0.3, 0.6, 1]) {  // (the hands on their way to where they turn)
        const h = Object.fromEntries(Object.keys(L.LOGO_REST).map((key) => [key, L.mix(L.LOGO_REST[key], L.LOGO_SPIN[key], k)]));
        same(polygon(disc(h, -90, 0)), (x, y) => Math.min(8.6 - Math.hypot(x - 12, y - 12), away(x, y, h.x, h.y, h.x, h.y - h.la) - h.w / 2,
            away(x, y, h.x, h.y, h.x + h.lb, h.y) - h.w / 2), `turning ${k}`);
    }
});

test("the tick is the one tickFrame writes", () => {
    const [x1, y1, x2, y2, x3, y3] = L.tickFrame(L.TICK_LENGTH).pen;
    same(polygon(tickHole()), (x, y) => L.TICK_PEN / 2 - Math.min(away(x, y, x1, y1, x2, y2), away(x, y, x2, y2, x3, y3)), "tick");
});

test("the times are those of the app and everything ends", () => {
    const numbers = (name, what) => [...files[`drawable/widget_${name}.xml`].matchAll(new RegExp(`android:${what}="(\\d+)"`, "g"))].map((m) => Number(m[1]));
    const ends = (name) => [...files[`drawable/widget_${name}.xml`].matchAll(/<objectAnimator [^>]*>/g)].map(([one]) => {
        const at = (what) => Number(one.match(new RegExp(`android:${what}="(\\d+)"`))?.[1] ?? 0);
        return at("startOffset") + at("duration") * (at("repeatCount") + 1);
    });
    assert.ok(numbers("logo_turning", "repeatCount").some((n) => n > 200));
    assert.match(files["drawable/widget_logo_stopping.xml"], /"rotation"/);
    const last = (name) => Math.max(...ends(name));
    assert.ok(Math.abs(last("logo_turning") - 60000 - L.LOGO_BRAKE) < 500, String(last("logo_turning")));
    assert.ok(Math.abs(last("logo_tick") - (L.LOGO_BOOM + L.LOGO_HOLD + L.LOGO_BACK)) < 5);
    assert.ok(Math.abs(last("logo_stopping") - (L.LOGO_BRAKE + L.LOGO_CROSS)) < 5);
    assert.ok(Math.abs(last("tick_writing") - (L.TICK_HIT + L.TICK_WAIT)) < 5);
    assert.ok(Math.abs(last("tick_ring") - (L.TICK_HIT + L.TICK_WAIT - L.TICK_LENGTH)) < 5);
    assert.ok(Math.abs(last("tick_refill_1") - (L.TICK_HIT + L.TICK_WAIT)) < 5);
    for (const [path, text] of Object.entries(files)) assert.doesNotMatch(text, /NaN|undefined|Infinity/, path);
});
