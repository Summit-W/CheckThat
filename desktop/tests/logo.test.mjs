// The logo as the sync button (logic.js): how it moves and when.
import assert from "node:assert/strict";
import { test } from "node:test";
import { loadLogic } from "./logic-cases.mjs";

const L = loadLogic();
const idle = { configured: true, busy: false, finished: 1, problem: false };
const busy = { ...idle, busy: true };
const done = { ...idle, finished: 2 };
const failed = { ...done, problem: true };
const run = (kind, answer, problem = false, was = false) => ({ kind, was, answer, problem });
const plain = (value) => JSON.parse(JSON.stringify(value));

// Goes frame by frame (120 Hz); every step has to be small and never backwards, so nothing jumps
function smooth(r, from, to) {
    let last = L.logoPose(r, from), speeds = null;
    for (let t = from + 8; t <= to; t += 8) {
        const pose = L.logoPose(r, t);
        for (const key of ["bright", "blur", "slash", "grey", "shake", "scale", "fan"])
            assert.ok(Math.abs(pose[key] - last[key]) < 0.13, `${t}: ${key} ${last[key]} → ${pose[key]}`);
        for (const key of ["la", "lb", "x", "y", "w"])
            assert.ok(Math.abs(pose.hands[key] - last.hands[key]) < 0.5, `${t}: ${key}`);
        // (whole turns apart are the same place: braking counts the turns from its own start)
        const now = ["a", "b"].map((key) => ((pose[key] - last[key]) % 360 + 360) % 360 / 8);
        for (const i of [0, 1]) {
            assert.ok(now[i] < 5.3 || now[i] * 8 > 359.999, `${t}: hand ${i} went back by ${360 - now[i] * 8}`);
            if (speeds && now[i] < 5.3 && speeds[i] < 5.3)
                assert.ok(Math.abs(now[i] - speeds[i]) < 0.12, `${t}: hand ${i} jerked from ${speeds[i]} to ${now[i]}`);
        }
        speeds = now;
        last = pose;
    }
    return last;
}

const atRest = (pose, problem = false) => {
    const { hands, a, b, slash, grey, scale, bright, shake, blur } = pose;
    assert.deepEqual(plain(hands), plain(L.LOGO_REST));
    assert.ok(Math.abs(((a + 90) % 360 + 540) % 360 - 180) < 1e-6 && Math.abs((b % 360 + 540) % 360 - 180) < 1e-6);
    assert.deepEqual([slash, grey, scale, bright, blur], [problem ? 1 : 0, problem ? 1 : 0, 1, 0, 0]);
    assert.ok(Math.abs(shake) < 1e-6);
};

test("the logo winds up, waits and brakes without a jerk from any moment, always forward", () => {
    for (let answer = 2100; answer < 6200; answer += 37) {
        const r = run("tap", answer, true);
        smooth(r, 0, L.logoLength(r));
        atRest(L.logoPose(r, answer + 1600));
        atRest(L.logoPose(r, L.logoLength(r)), true);
    }
    for (let answer = 1000; answer < 3000; answer += 41) {
        const r = run("quiet", answer);
        smooth(r, 0, L.logoLength(r));
        atRest(L.logoPose(r, L.logoLength(r)));
    }
});

test("a good answer is a tick at once, inside the full disc, and back to the logo", () => {
    for (const answer of [2100, 2700, 5000]) {
        const r = run("tap", answer);
        const pose = L.logoPose(r, answer);
        assert.equal(pose.a, -135);
        assert.equal(pose.b, -45);
        assert.ok(pose.ring > 0 && pose.bright === 1);
        // (an open circle with a tick sticking out would be somebody else's logo)
        for (const [deg, length] of [[pose.a, pose.hands.la], [pose.b, pose.hands.lb]]) {
            const x = pose.hands.x + length * Math.cos(deg * Math.PI / 180), y = pose.hands.y + length * Math.sin(deg * Math.PI / 180);
            assert.ok(Math.hypot(x - 12, y - 12) + pose.hands.w / 2 < 8.6);
        }
        smooth(r, answer, L.logoLength(r));
        atRest(L.logoPose(r, L.logoLength(r)));
    }
});

test("a sync nobody asked for has no light, shaking, tick or bang", () => {
    for (const problem of [false, true])
        for (let t = 0; t < 4000; t += 8) {
            const pose = L.logoPose(run("quiet", 1500, problem), t);
            assert.deepEqual([pose.bright, pose.shake, pose.ring, pose.fan, pose.blur, pose.scale], [0, 0, 0, 0, 0, 1]);
        }
});

// Plays a button to `end` with what the sync says at each time: [[from, sync]…]
function play(logo, syncs, end, still = false, seen = () => {}) {
    for (let t = syncs[0][0]; t <= end; t += 8) {
        logo = L.logoNext(logo, syncs.findLast(([from]) => from <= t)[1], t, still);
        seen(t, logo);
    }
    return logo;
}

test("a tap: a quick answer waits for the bang, a slow one is waited for", () => {
    const start = L.logoTap(L.logoAt(false), 1, 0, false);
    play(start, [[0, busy], [40, done]], 2088, false, (t, logo) => assert.equal(logo.run.answer, -1));
    let logo = play(start, [[0, busy], [40, done]], 2112);
    assert.equal(logo.run.answer, 2104);
    assert.equal(L.logoTap(logo, 2, 2112, false), logo);
    logo = play(start, [[0, busy], [40, done]], 3900);
    assert.equal(logo.run, null);
    assert.equal(L.logoWake(logo), -1);
    logo = play(start, [[0, busy], [5000, done]], 5008);
    assert.equal(logo.run.answer, 5000);
});

test("a tap without a connection tells it once the logo stands crossed out", () => {
    const start = L.logoTap(L.logoAt(false), 1, 0, false);
    let told = 0;
    let logo = play(start, [[0, busy], [40, failed]], 5000, false, (t, now) => { told ||= L.logoTells(now) ? t : 0; });
    assert.ok(told >= 2104 + 1600 + 340 && told < 4100);
    assert.equal(logo.problem, true);
    assert.equal(logo.run, null);
    // The next tap takes the line away
    logo = L.logoTap(logo, 2, 6000, false);
    assert.equal(logo.run.was, true);
});

test("a quiet sync shows only when it takes over a second", () => {
    play(L.logoAt(false), [[0, busy], [900, done]], 3000, false, (t, logo) => assert.equal(logo.run, null));
    const waiting = L.logoNext(L.logoAt(false), busy, 0, false);
    assert.equal(L.logoWake(waiting), 1000);
    const logo = play(L.logoAt(false), [[0, busy], [1800, done]], 1200);
    assert.equal(logo.run.kind, "quiet");
    // A quiet one that failed only crosses the logo out, and the next good one takes it back
    const lost = play(L.logoAt(false), [[0, busy], [100, failed]], 120);
    assert.equal(lost.run.kind, "cross");
    assert.equal(play(lost, [[120, failed], [1000, { ...done, finished: 3 }]], 2000).problem, false);
});

test("with animations switched off the logo, the tick and the logo take turns", () => {
    let logo = L.logoTap(L.logoAt(false), 1, 0, true);
    assert.equal(L.logoWake(logo), -1);
    atRest(L.logoPose(L.logoRun(logo), 500));
    logo = L.logoNext(logo, done, 600, true);
    assert.equal(L.logoPose(L.logoRun(logo), 600).a, -135);
    assert.equal(L.logoWake(logo), 600 + 1240);
    logo = L.logoNext(logo, done, 1840, true);
    assert.equal(logo.run, null);
    logo = L.logoNext(L.logoTap(logo, 2, 2000, true), { ...failed, finished: 3 }, 2100, true);
    assert.equal(logo.run, null);
    assert.equal(logo.problem, true);
    assert.equal(L.logoNext(logo, busy, 9000, true).run, null);
});

test("without a server the logo is at rest", () => {
    const logo = L.logoTap(L.logoAt(true), 1, 0, false);
    assert.equal(L.logoNext(logo, { ...idle, configured: false }, 8, false).run, null);
});
