// One sync (Logic.syncWith, shared by the Plasma and GNOME stores) against a made-up server
process.env.TZ = "Europe/Prague";

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../plasmoid/contents/code/logic.js", import.meta.url), "utf8")
    .replace(/^\.pragma library\s*$/m, "");
const L = { console: { warn() {} } };
vm.runInNewContext(source, L);
const plain = (value) => JSON.parse(JSON.stringify(value));

const item = (id, extra = {}) => ({ id, title: id.toUpperCase(), start: "2026-11-24", all_day: true,
    updated_at: "2026-11-24T10:00:00Z", ...extra });

// A store as Logic.syncWith sees it; `answer(method, path, body)` plays the server:
// it returns a value, or {fail: {status, text}}
function store(answer, state = {}) {
    const s = {
        cache: L.upgradeCache(state.cache || { rev: 5, data: L.DATA_VERSION, data_id: "aaaa" }),
        outbox: state.outbox || [], countdownOutbox: state.countdownOutbox || [], events: state.events || {},
        lang: "cs", requests: [], persisted: [], notices: [], result: undefined,
        request(method, path, body, ok, fail) {
            this.requests.push({ method, path, body: body && plain(body) });
            const value = answer(method, path, body && plain(body));
            if (value && value.fail) fail(value.fail);
            else ok(value);
        },
        persist(parts) { this.persisted.push(...parts); },
        notify(text) { this.notices.push(text); },
        synced(problem) { this.result = problem; },
    };
    return s;
}

const nothingNew = (method) => (method === "GET" ? { rev: 5, data_id: "aaaa", items: [], countdowns: [], calendars: [] } : { rev: 5 });

test("a sync that brings nothing saves nothing", () => {
    const s = store(nothingNew);
    L.syncWith(s);
    assert.equal(s.result, null);
    assert.deepEqual(s.persisted, []);
    assert.deepEqual(s.requests.map(r => r.method + " " + r.path), ["GET /api/v1/sync?since=5"]);
});

test("changes are saved; deleted records leave the local copy, ticked-off ones stay", () => {
    const s = store((method) => method === "GET" ? { rev: 9, data_id: "aaaa", calendars: [],
        items: [item("a"), item("b", { done_at: "2026-11-24T11:00:00Z" })],
        countdowns: [{ id: "c", name: "C", date: "2026-12-24", deleted_at: "2026-11-24T11:00:00Z" }] } : {},
        { cache: { rev: 5, data: L.DATA_VERSION, data_id: "aaaa", items: { old: item("old", { deleted_at: "2026-11-20T10:00:00Z" }) } } });
    L.syncWith(s);
    assert.equal(s.result, null);
    assert.deepEqual(s.persisted, ["cache"]);
    assert.deepEqual(Object.keys(s.cache.items), ["a", "b"]);
    assert.deepEqual(Object.keys(s.cache.countdowns), []);
    assert.equal(s.cache.rev, 9);
});

test("a ticked-off item that waits to be sent stays", () => {
    const done = item("a", { done_at: "2026-11-24T11:00:00Z", updated_at: "2026-11-24T11:00:00Z" });
    const s = store((method) => method === "POST" ? { fail: { status: 0, text: "" } } : nothingNew(method),
        { outbox: [done], cache: { rev: 5, data: L.DATA_VERSION, items: { a: done } } });
    L.syncWith(s);
    assert.equal(s.result.status, 0);
    assert.deepEqual(Object.keys(s.cache.items), ["a"]);
    assert.equal(s.outbox.length, 1);
});

test("a long outbox goes up in batches the server takes", () => {
    const outbox = Array.from({ length: 1500 }, (_, i) => item("i" + i));
    const s = store(nothingNew, { outbox });
    L.syncWith(s);
    const posts = s.requests.filter(r => r.method === "POST").map(r => r.body.items.length);
    assert.deepEqual(posts, [1000, 500]);
    assert.equal(s.outbox.length, 0);
    assert.equal(s.result, null);
});

test("refused records: one by one, the refused one dropped, a notice only when there is one", () => {
    const outbox = [item("a"), item("bad"), item("c")];
    const refuse = (method, path, body) => {
        if (method === "GET") return nothingNew(method);
        if (body.items.length > 1 || body.items[0].id === "bad") return { fail: { status: 422, text: "" } };
        return {};
    };
    const s = store(refuse, { outbox, cache: { rev: 5, data: L.DATA_VERSION, items: { a: outbox[0], bad: outbox[1], c: outbox[2] } } });
    L.syncWith(s);
    assert.equal(s.outbox.length, 0);
    assert.deepEqual(Object.keys(s.cache.items).sort(), ["a", "c"]);
    assert.deepEqual(s.notices, ["Server položku odmítl: BAD"]);
    assert.equal(s.refused, s.notices[0]);  // (kept until the next sync, the notice goes sooner)

    // The batch refused (e.g. too large) but every record taken on its own: no notice
    const s2 = store((method, path, body) => method === "POST" && body.items.length > 1 ? { fail: { status: 422, text: "" } } : nothingNew(method),
        { outbox: [item("a"), item("b")] });
    L.syncWith(s2);
    assert.deepEqual(s2.notices, []);
    assert.equal(s2.outbox.length, 0);
});

test("a refused edit of an item the server has: the server's version comes back (only a new one is dropped)", () => {
    const stored = item("old", { rev: 4 });
    // renamed in the task window
    const changed = L.editedItem(stored, { ...L.itemForm(stored), title: "Změněný" }, new Date(2026, 10, 24, 12, 0));
    const outbox = L.applyLocal({ items: {} }, [], changed);
    const asked = [];
    const s = store((method, path) => {
        if (method !== "GET") return { fail: { status: 422, text: "" } };
        asked.push(path);
        return path.includes("since=0") ? { rev: 5, data_id: "aaaa", items: [stored], countdowns: [], calendars: [] } : nothingNew(method);
    }, { outbox, cache: { rev: 5, data: L.DATA_VERSION, data_id: "aaaa", items: { old: changed } } });
    L.syncWith(s);
    assert.equal(s.outbox.length, 0);
    assert.ok(asked.some(p => p.includes("since=0")), asked.join(" "));
    assert.equal(s.cache.items.old.title, "OLD");  // as the server has it
    assert.equal(s.cache.data, L.DATA_VERSION);
    assert.equal(s.notices.length, 1);
});

test("a restored server: the copy is dropped and everything comes down, the outbox kept", () => {
    const waiting = item("w");
    // The upload fails (no connection), so "w" still waits; then the new data comes down
    const s = store((method, path) => method === "POST" ? { fail: { status: 0, text: "" } }
        : path.endsWith("since=0") ? { rev: 3, data_id: "bbbb", items: [item("r")], countdowns: [], calendars: [] }
        : { rev: 12, data_id: "bbbb", items: [], countdowns: [], calendars: [] },
        { outbox: [waiting], cache: { rev: 5, data: L.DATA_VERSION, data_id: "aaaa", items: { gone: item("gone"), w: waiting } } });
    L.pullChanges(s);
    assert.deepEqual(s.requests.map(r => r.path), ["/api/v1/sync?since=5", "/api/v1/sync?since=0"]);
    assert.deepEqual(Object.keys(s.cache.items).sort(), ["r", "w"]);
    assert.equal(s.cache.data_id, "bbbb");
    assert.deepEqual(s.persisted, ["cache"]);
});

test("the local copy keeps its data_id through an update of its format", () => {
    assert.equal(L.upgradeCache({ rev: 4, data: 3, data_id: "aaaa" }).data_id, "aaaa");
    assert.equal(L.upgradeCache(null).data_id, undefined);
});

test("events of a changed calendar come down and are saved", () => {
    const calendar = { id: "k1", name: "Rozvrh", color: "#2FA39A", events_rev: 7 };
    const s = store((method, path) => path.startsWith("/api/v1/sync")
        ? { rev: 6, data_id: "aaaa", items: [], countdowns: [], calendars: [calendar] }
        : { calendar_id: "k1", events_rev: 7, events: [{ uid: "e", occurrence: "x", start: "2026-11-25" }] });
    L.syncWith(s);
    assert.equal(s.result, null);
    assert.equal(s.events.k1.events_rev, 7);
    assert.deepEqual(s.persisted, ["cache", "events"]);
});
