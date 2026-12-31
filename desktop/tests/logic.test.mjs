// The widget's logic (contents/code/logic.js) under Node:  node --test desktop/tests
process.env.TZ = "Europe/Prague";

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../plasmoid/contents/code/logic.js", import.meta.url), "utf8")
    .replace(/^\.pragma library\s*$/m, "");
const L = {};
vm.runInNewContext(source, L);

const NOW = new Date(2026, 10, 24, 12, 0);  // Tuesday 24 November 2026, 12:00
const plain = (value) => JSON.parse(JSON.stringify(value));  // values from the other realm
const at = (start, extra = {}) => ({ id: "x", title: "X", start, ...extra });
const label = (item, lang = "cs") => { const r = L.dueLabel(item, NOW, lang); return [r.text, r.tone]; };

const short = (item, lang = "cs") => { const r = L.shortLabel(item, NOW, lang); return [r.text, r.tone]; };

test("the short date on the right of a row", () => {
    assert.deepEqual(short(at("2026-11-24T13:30:00+01:00")), ["13:30", "today"]);
    assert.deepEqual(short(at("2026-11-24", { all_day: true }), "en"), ["Today", "today"]);
    assert.deepEqual(short(at("2026-11-25", { all_day: true })), ["Zítra", ""]);
    assert.deepEqual(short(at("2026-11-25T10:00:00+01:00")), ["Zítra 10:00", ""]);
    assert.deepEqual(short(at("2026-11-27T10:00:00+01:00")), ["pá 10:00", ""]);
    assert.deepEqual(short(at("2026-11-27T10:00:00+01:00"), "en"), ["Fri 10:00", ""]);
    assert.deepEqual(short(at("2026-11-27", { all_day: true })), ["pá 27. 11.", ""]);
    assert.deepEqual(short(at("2026-12-18T09:00:00+01:00")), ["18. 12. 9:00", ""]);
    assert.deepEqual(short(at("2026-12-18", { all_day: true }), "en"), ["18 Dec", ""]);
    assert.deepEqual(short(at("2026-11-23T10:00:00+01:00")), ["Včera", "overdue"]);
    assert.deepEqual(short(at("2026-11-19", { all_day: true })), ["19. 11.", "overdue"]);
    assert.deepEqual(short(at("2026-11-24T23:30:00Z")), ["Zítra 0:30", ""]);
});

test("the short date of a range", () => {
    assert.deepEqual(short(at("2026-12-27", { all_day: true, end: "2026-12-30" })), ["27. 12. – 30. 12.", ""]);
    assert.deepEqual(short(at("2026-11-23", { all_day: true, end: "2026-11-25" })), ["do 25. 11.", ""]);
    assert.deepEqual(short(at("2026-11-20", { all_day: true, end: "2026-11-24" })), ["do 24. 11.", "today"]);
    assert.deepEqual(short(at("2026-11-23", { all_day: true, end: "2026-11-25" }), "en"), ["until 25 Nov", ""]);
    assert.deepEqual(short(at("2026-11-27T10:00:00+01:00", { end: "2026-11-27T11:30:00+01:00" })), ["pá 10:00", ""]);
});

test("a range under way is filed under its end", () => {
    const running = at("2026-11-23", { all_day: true, end: "2026-11-25" });
    assert.equal(L.groupOf(running, NOW), "tomorrow");
    assert.equal(L.groupOf(at("2026-11-26", { all_day: true, end: "2026-11-28" }), NOW), "week");
    assert.equal(L.groupOf(at("2026-12-26", { all_day: true }), NOW), "later");
    assert.equal(L.groupOf({ id: "x", title: "X" }, NOW), "nodate");
});

test("open rows are grouped and ordered", () => {
    const items = {
        a: { id: "a", title: "Konzultace", start: "2026-11-30T14:00:00+01:00", notes: "K509\ndruhý řádek" },
        b: { id: "b", title: "Bez data" },
        c: { id: "c", title: "Hotovo", start: "2026-11-24", all_day: true, done_at: "2026-11-24T10:00:00Z" },
        d: { id: "d", title: "Prošlé", start: "2026-11-22", all_day: true },
        e: { id: "e", title: "Dnes", start: "2026-11-24T16:00:00+01:00" },
        f: { id: "f", title: "Smazané", deleted_at: "2026-11-24T10:00:00Z" },
        g: { id: "g", title: "Dřív", start: "2026-11-28", all_day: true },
        h: { id: "h", title: "Prosinec", start: "2026-12-18", all_day: true },
    };
    const rows = L.openTasks(items, NOW, "cs");
    assert.deepEqual(plain(rows.map(r => [r.taskId, r.group])),
                     [["d", "overdue"], ["e", "today"], ["g", "week"], ["a", "week"], ["h", "later"], ["b", "nodate"]]);
    const a = rows.find(r => r.taskId === "a");
    assert.deepEqual([a.date, a.note], ["po 14:00", "K509"]);
    assert.equal(rows.find(r => r.taskId === "b").date, "");
    assert.equal(JSON.stringify(L.groupCounts(rows)), JSON.stringify({ overdue: 1, today: 1, tomorrow: 0, week: 2, later: 1, nodate: 1 }));
});

test("a collapsed group keeps its heading", () => {
    const rows = [
        { taskId: "1", title: "A", date: "", tone: "", note: "", group: "today" },
        { taskId: "2", title: "B", date: "", tone: "", note: "", group: "later" },
        { taskId: "3", title: "C", date: "", tone: "", note: "", group: "later" },
    ];
    const shown = L.visibleRows(rows, { later: true });
    assert.deepEqual(plain(shown.map(r => [r.taskId, r.group, r.placeholder])), [["1", "today", false], ["", "later", true]]);
    assert.equal(L.visibleRows(rows, {}).length, 3);
});

test("the fields of a new item", () => {
    assert.equal(JSON.stringify(L.buildFields("  Koupit mléko ", "", -1, "none")),
                 JSON.stringify({ title: "Koupit mléko", start: null, all_day: false, tz: "Europe/Prague", reminders: [] }));
    const allDay = L.buildFields("Kapradí", "2026-11-27", -1, "day1");
    assert.equal(allDay.start, "2026-11-27");
    assert.equal(allDay.all_day, true);
    assert.equal(JSON.stringify(allDay.reminders), JSON.stringify([{ kind: "day", days_before: 1, at: "09:00" }]));
    const timed = L.buildFields("Konzultace", "2026-11-27", 14 * 60, "15");
    assert.equal(timed.start, "2026-11-27T14:00:00+01:00");
    assert.equal(JSON.stringify(timed.reminders), JSON.stringify([{ kind: "before", minutes: 15 }]));
    assert.equal(L.buildFields("Zkouška", "2026-06-15", 9 * 60 + 30, "at").start, "2026-06-15T09:30:00+02:00");
    // A reminder that doesn't fit the kind of item is left out
    assert.equal(L.buildFields("Kapradí", "2026-11-27", -1, "15").reminders.length, 0);
});

test("labels for the field", () => {
    const thursday = new Date(2026, 10, 26);
    assert.equal(L.dayLabel("2026-11-27", thursday, "cs"), "Zítra");
    assert.equal(L.dayLabel("2026-12-04", thursday, "cs"), "pá 4. 12.");
    assert.equal(L.reminderLabel("15", "cs"), "15 min předem");
    assert.equal(L.pickedLabel("2026-11-27", 14 * 60, thursday, "cs"), "Zítra 14:00");
    assert.equal(L.pickedLabel("2026-12-04", -1, thursday, "en"), "Fri 4 Dec");
    assert.equal(L.pickedLabel("", -1, thursday, "cs"), "");
    assert.equal(L.reminderLabel("day1", "en"), "Day before at 9:00");
    assert.equal(L.clockText(9 * 60 + 5), "9:05");
    for (const hasTime of [true, false])
        for (const key of L.reminderOptions(hasTime))
            assert.ok(L.reminderLabel(key, "cs") && L.reminderLabel(key, "en"));
    assert.ok(L.validReminder("15", true) && !L.validReminder("15", false) && L.validReminder("day0", false));
});

test("typed times", () => {
    assert.equal(L.parseClock("14"), 14 * 60);
    assert.equal(L.parseClock("14:30"), 14 * 60 + 30);
    assert.equal(L.parseClock("9.05"), 9 * 60 + 5);
    assert.equal(L.parseClock("1430"), 14 * 60 + 30);
    assert.equal(L.parseClock("25:00"), -1);
    assert.equal(L.parseClock("zítra"), -1);
    assert.equal(L.dayForClock(18 * 60, NOW), "2026-11-24");
    assert.equal(L.dayForClock(8 * 60, NOW), "2026-11-25");
});

test("the calendar month starts on Monday", () => {
    const days = L.monthDays(2026, 11);
    assert.equal(days.length, 42);
    assert.equal(days[0].day, "2026-10-26");
    assert.equal(days[6].day, "2026-11-01");
    assert.ok(!days[0].inMonth && days[6].inMonth);
    assert.equal(L.monthTitle(2026, 11, "cs"), "Listopad 2026");
});

test("local changes wait in the outbox and survive a pull", () => {
    let cache = { rev: 5, items: { a: { id: "a", title: "A", rev: 3, updated_at: "2026-11-24T10:00:00Z" } } };
    const item = L.newItem(L.buildFields("Nové", "", -1, "none"), NOW);
    assert.match(item.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    let outbox = L.applyLocal(cache, [], item);
    const done = L.doneVersion(cache.items.a, new Date(2026, 10, 24, 12, 5));
    assert.equal(done.rev, 3);  // the local copy remembers the server has it
    outbox = L.applyLocal(cache, outbox, done);
    assert.equal(outbox[1].rev, undefined);  // the upload leaves it out
    assert.deepEqual(plain(outbox.map(o => o.id)), [item.id, "a"]);
    assert.deepEqual(plain(L.openTasks(cache.items, NOW, "cs").map(r => r.title)), ["Nové"]);

    // The server sends an older "a" back meanwhile: what waits here wins
    cache = L.mergeChanges(cache, { rev: 6, items: [{ id: "a", title: "A", rev: 6, done_at: null }] }, outbox);
    assert.ok(cache.items.a.done_at);
    assert.equal(cache.rev, 6);

    // Sent: gone from the outbox, unless it changed here again in between
    const sent = outbox.slice();
    outbox = L.applyLocal(cache, outbox, { ...item, title: "Nové 2", updated_at: "2026-11-24T11:10:00Z" });
    outbox = L.afterSent(outbox, sent);
    assert.deepEqual(plain(outbox.map(o => o.title)), ["Nové 2"]);
});

test("a server that went back is downloaded again, keeping what waits here", () => {
    const waiting = { id: "w", title: "Čeká" };
    let cache = L.restart([waiting]);
    cache = L.mergeChanges(cache, { rev: 2, items: [{ id: "s", title: "Ze serveru" }] }, [waiting]);
    assert.deepEqual(plain(Object.keys(cache.items).sort()), ["s", "w"]);
    assert.equal(cache.rev, 2);
});

test("the tooltip summary", () => {
    const counts = (o) => ({ overdue: 0, today: 0, tomorrow: 0, week: 0, later: 0, nodate: 0, ...o });
    assert.equal(L.summary(counts({ overdue: 1, today: 2, later: 4 }), "cs"), "Prošlé 1 · Dnes 2");
    assert.equal(L.summary(counts({ nodate: 4 }), "en"), "No tasks today or tomorrow");
    assert.equal(L.summary(counts({}), "cs"), "Žádné otevřené položky");
    assert.deepEqual(plain(L.commonTimes()), [480, 540, 600, 720, 840, 960, 1080, 1200]);
});

test("every language has every text, and the language follows the system", () => {
    for (const lang of Object.keys(L.TEXTS))
        assert.deepEqual(Object.keys(L.TEXTS[lang]).sort(), Object.keys(L.TEXTS.en).sort(), lang);
    assert.equal(L.language("", "cs_CZ"), "cs");
    assert.equal(L.language("", "cs_CZ.UTF-8"), "cs");
    assert.equal(L.language("", "ja_JP"), "en");
    assert.equal(L.language("", ""), "en");
    assert.equal(L.language("", "C"), "en");
    assert.equal(L.language("en", "cs_CZ"), "en");
    assert.equal(L.language("xx", "cs_CZ"), "cs");
    if (L.TEXTS.nb)
        assert.equal(L.language("", "nn_NO"), "nb");
    if (L.TEXTS.sr)
        assert.equal(L.language("", "sr-Latn-RS"), "sr");
});

test("plural forms and ordinals", () => {
    assert.equal(L.daysWord(1, "cs"), "den");
    assert.equal(L.daysWord(3, "cs"), "dny");
    assert.equal(L.daysWord(5, "cs"), "dní");
    assert.equal(L.daysWord(5, "en"), "days");
    if (L.TEXTS.pl) {
        assert.equal(L.daysWord(22, "pl"), "dni");
        assert.equal(L.repeatLabel("FREQ=WEEKLY;INTERVAL=22", "pl"), "Co 22 tygodnie");
        assert.equal(L.repeatLabel("FREQ=WEEKLY;INTERVAL=25", "pl"), "Co 25 tygodni");
    }
    if (L.TEXTS.sv) {
        assert.equal(L.repeatLabel("FREQ=WEEKLY;INTERVAL=2", "sv"), "Var 2:a vecka");
        assert.equal(L.repeatLabel("FREQ=WEEKLY;INTERVAL=3", "sv"), "Var 3:e vecka");
    }
});

test("ticking a repeating item moves it to the next occurrence", () => {
    const base = { id: "r", title: "R", all_day: false, tz: "Europe/Prague", done_at: null, rev: 3 };
    const weekly = plain(L.doneVersion({ ...base, start: "2026-11-24T13:30:00+01:00", end: "2026-11-24T15:00:00+01:00",
        rrule: "FREQ=WEEKLY;COUNT=3" }, NOW));
    assert.equal(weekly.start, "2026-12-01T13:30:00+01:00");
    assert.equal(weekly.end, "2026-12-01T15:00:00+01:00");
    assert.equal(weekly.rrule, "FREQ=WEEKLY;COUNT=2");
    assert.equal(weekly.done_at, null);
    assert.equal(weekly.updated_at, "2026-11-24T11:00:00Z");
    assert.equal(L.forServer(weekly).rev, undefined);  // (kept locally, never uploaded)
    // The last one closes it
    assert.notEqual(plain(L.doneVersion({ ...base, start: "2026-11-24", all_day: true, rrule: "FREQ=DAILY;COUNT=1" }, NOW)).done_at, null);
    // Summer time keeps the local clock
    assert.equal(plain(L.doneVersion({ ...base, start: "2027-03-27T09:00:00+01:00", rrule: "FREQ=DAILY" }, NOW)).start,
        "2027-03-28T09:00:00+02:00");
    const next = (start, rrule) => plain(L.doneVersion({ ...base, start, all_day: start.length === 10, rrule }, NOW)).start;
    assert.equal(next("2026-11-27", "FREQ=DAILY;BYDAY=MO,TU,WE,TH,FR"), "2026-11-30");
    assert.equal(next("2026-11-24", "FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE"), "2026-11-25");
    assert.equal(next("2026-11-25", "FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE"), "2026-12-07");
    assert.equal(next("2026-11-27", "FREQ=MONTHLY;BYDAY=-1FR"), "2026-12-25");
    assert.equal(next("2026-01-31", "FREQ=MONTHLY"), "2026-03-31");
    assert.equal(next("2024-02-29", "FREQ=YEARLY"), "2028-02-29");
    assert.equal(next("2026-03-08", "RRULE:FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=8"), "2027-03-08");
    // Past the end, or a rule not known here: done
    assert.notEqual(plain(L.doneVersion({ ...base, start: "2026-11-24", all_day: true, rrule: "FREQ=WEEKLY;UNTIL=20261130" }, NOW)).done_at, null);
    assert.notEqual(plain(L.doneVersion({ ...base, start: "2026-11-24", all_day: true, rrule: "FREQ=HOURLY" }, NOW)).done_at, null);
});

// ── countdowns and editing (docs/desktop.md, etapa D) ──

const cd = (date, extra = {}) => ({ id: date, name: date, date, year_known: true, kind: "birthday", reminders: [], ...extra });
const cdRows = (list, lang = "cs", now = NOW) =>
    plain(L.countdownRows(Object.fromEntries(list.map((c) => [c.id, c])), now, lang));

test("countdowns are listed by the days left, with their labels", () => {
    const rows = cdRows([
        cd("2005-12-28", { name: "Anna" }),
        cd("2026-01-01", { name: "New Year's Day", kind: "other", year_known: false }),
        cd("2000-01-06", { name: "Nela", year_known: false }),
        cd("2005-02-28", { name: "Ondra" }),
        cd("2000-11-24", { name: "Dnes", year_known: false }),
        cd("2000-11-25", { name: "Zítra", year_known: false }),
        cd("2000-11-27", { name: "Pátek", year_known: false }),
        cd("2000-01-01", { name: "Smazaný", deleted_at: "2026-01-01T00:00:00Z" }),
    ]);
    assert.deepEqual(rows.map((r) => [r.name, r.sub, r.days, r.word]), [
        ["Dnes", "24. 11.", 0, "dnes"],
        ["Zítra", "25. 11.", 1, "den"],
        ["Pátek", "27. 11.", 3, "dny"],
        ["Anna", "28. 12. · 21. narozeniny", 34, "dní"],
        ["New Year's Day", "1. 1. · každý rok", 38, "dní"],
        ["Nela", "6. 1.", 43, "dní"],
        ["Ondra", "28. 2. · 22. narozeniny", 96, "dní"],
    ]);
    // Other yearly dates: the anniversary when the year is known, but not in the year itself
    assert.deepEqual(cdRows([cd("2021-12-01", { kind: "other" }), cd("2027-06-12", { kind: "other" })]).map((r) => r.sub),
        ["1. 12. · 5. výročí", "12. 6. · každý rok"]);
    assert.equal(rows.find((r) => r.name === "New Year's Day").birthday, false);
    assert.deepEqual(cdRows([cd("2005-12-28")], "en").map((r) => [r.sub, r.word]), [["28 Dec · turns 21", "days"]]);
    assert.deepEqual(cdRows([cd("2000-11-24", { year_known: false })], "en").map((r) => r.word), ["today"]);
    assert.equal(L.countdownsToday({ a: cd("2000-11-24"), b: cd("2000-11-25") }, NOW), 1);
});

test("29 February, future dates and unknown years", () => {
    const leap = cd("2004-02-29");
    assert.equal(L.isoDay(L.nextCountdownDay(leap, NOW)), "2027-02-28");
    assert.equal(L.isoDay(L.nextCountdownDay(leap, new Date(2027, 11, 1))), "2028-02-29");
    // A known date still to come is that date (no age, nothing has been yet)
    const future = cd("2028-05-01", { kind: "other" });
    assert.equal(L.isoDay(L.nextCountdownDay(future, NOW)), "2028-05-01");
    assert.equal(L.ageAt(cd("2026-12-01"), new Date(2026, 11, 1)), null);
    assert.equal(L.ageAt(cd("2000-12-01", { year_known: false }), new Date(2026, 11, 1)), null);
});

test("the countdown window: new, edited and deleted countdowns", () => {
    assert.equal(L.countdownFields({ name: "  ", day: "2006-01-06" }), null);
    assert.equal(L.countdownFields({ name: "Nela", day: "" }), null);
    const fields = plain(L.countdownFields({ name: " Nela ", day: "2006-01-06", birthday: true, yearKnown: false, reminders: true }));
    assert.deepEqual(fields, { name: "Nela", date: "2000-01-06", year_known: false, kind: "birthday",
        reminders: [{ kind: "day", days_before: 3, at: "09:00" }, { kind: "day", days_before: 0, at: "09:00" }] });
    const made = plain(L.newCountdown(fields, NOW));
    assert.match(made.id, /^[0-9a-f-]{36}$/);
    assert.equal(made.created_at, "2026-11-24T11:00:00Z");
    assert.equal(made.updated_at, made.created_at);
    assert.equal(made.deleted_at, null);
    assert.deepEqual(plain(L.countdownFields({ name: "Silvestr", day: "2026-12-31", birthday: false, yearKnown: true, reminders: false })),
        { name: "Silvestr", date: "2026-12-31", year_known: true, kind: "other", reminders: [] });

    const stored = { ...made, rev: 12, reminders: [{ kind: "day", days_before: 7, at: "08:00" }] };
    const form = plain(L.countdownForm(stored));
    assert.deepEqual(form, { name: "Nela", day: "2000-01-06", birthday: true, yearKnown: false, reminders: true });
    const later = new Date(2026, 10, 25, 8, 0);
    const edited = plain(L.editedCountdown(stored, L.countdownFields({ ...form, yearKnown: true, day: "2006-01-06" }, stored), later));
    assert.equal(edited.date, "2006-01-06");
    assert.equal(edited.year_known, true);
    assert.deepEqual(edited.reminders, [{ kind: "day", days_before: 7, at: "08:00" }]);  // kept
    assert.equal(edited.created_at, made.created_at);
    assert.equal(edited.updated_at, "2026-11-25T07:00:00Z");
    assert.equal(L.forServer(edited).rev, undefined);
    const gone = plain(L.deletedVersion(stored, later));
    assert.equal(gone.deleted_at, "2026-11-25T07:00:00Z");
    assert.equal(gone.updated_at, gone.deleted_at);
    assert.equal(gone.name, "Nela");
    assert.equal(L.countdownDayLabel("2006-01-06", true, "cs"), "6. 1. 2006");
    assert.equal(L.countdownDayLabel("2006-01-06", false, "en"), "6 Jan");
});

test("countdowns sync beside the items, and an old copy downloads everything once", () => {
    // A copy saved before countdowns were kept
    let cache = L.upgradeCache({ rev: 812, items: { a: { id: "a", title: "A" } } });
    assert.equal(L.sinceOf(cache), 0);
    const waiting = { id: "w", name: "Čeká", updated_at: "2026-11-24T11:00:00Z" };
    let countdownOutbox = L.applyLocal(cache, [], { ...waiting, rev: 3 }, "countdowns");
    assert.deepEqual(plain(countdownOutbox), [waiting]);
    assert.deepEqual(plain(L.uploadBody([], countdownOutbox)), { items: [], countdowns: [waiting] });
    cache = L.mergeChanges(cache, { rev: 900, items: [], countdowns: [
        { id: "s", name: "Ze serveru", rev: 5 }, { id: "w", name: "Starší", rev: 6 }] }, [], countdownOutbox);
    assert.equal(cache.countdowns.s.name, "Ze serveru");
    assert.equal(cache.countdowns.w.name, "Čeká");
    assert.equal(L.sinceOf(cache), 900);
    assert.equal(cache.items.a.title, "A");
    countdownOutbox = L.afterSent(countdownOutbox, [waiting]);
    assert.deepEqual(plain(countdownOutbox), []);
    const fresh = L.restart([], [waiting]);
    assert.equal(fresh.countdowns.w.name, "Čeká");
    assert.equal(L.sinceOf(fresh), 0);
});

test("the task window shows an item and saves only what it changed", () => {
    const item = { id: "t", title: "Zápočet - matematika", notes: "Místnost B005\ndruhý řádek", start: "2026-12-18T09:00:00+01:00",
        end: "2026-12-18T10:30:00+01:00", all_day: false, tz: "Europe/London", rrule: "FREQ=WEEKLY;INTERVAL=2",
        reminders: [{ kind: "before", minutes: 15 }, { kind: "before", minutes: 120 }],
        created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z", deleted_at: null, done_at: null, rev: 40 };
    const form = plain(L.itemForm(item));
    assert.deepEqual(form, { title: "Zápočet - matematika", day: "2026-12-18", minutes: 540, endDay: "2026-12-18", endMinutes: 630,
        keptMinutes: -1, keptEndMinutes: -1, rrule: "FREQ=WEEKLY;INTERVAL=2", reminder: "15", notes: "Místnost B005\ndruhý řádek" });
    assert.equal(L.repeatText(item.rrule, "cs"), "Každý 2. týden");
    assert.equal(L.repeatText(null, "en"), "Never");
    assert.equal(L.repeatText("FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20261130", "cs"), "Týdně · po, st · do 30. 11. 2026");
    assert.equal(L.repeatLabel("RRULE:FREQ=WEEKLY", "cs"), "Týdně");

    // Only the title and the description change: the rest stays as it was
    let saved = plain(L.editedItem(item, { ...form, title: "Zápočet matematika ", notes: "B005" }, NOW));
    assert.equal(saved.title, "Zápočet matematika");
    assert.equal(saved.notes, "B005");
    for (const key of ["start", "end", "all_day", "tz", "rrule", "reminders", "created_at"])
        assert.deepEqual(saved[key], item[key], key);
    assert.equal(saved.updated_at, "2026-11-24T11:00:00Z");
    assert.equal(L.forServer(saved).rev, undefined);

    // A new time keeps the length; a new reminder replaces only the one shown
    saved = plain(L.editedItem(item, { ...L.formWithStart(form, form.day, 14 * 60), reminder: "30" }, NOW));
    assert.equal(saved.start, "2026-12-18T14:00:00+01:00");
    assert.equal(saved.end, "2026-12-18T15:30:00+01:00");
    assert.deepEqual(saved.reminders, [{ kind: "before", minutes: 30 }, { kind: "before", minutes: 120 }]);
    assert.equal(saved.rrule, item.rrule);

    // All day now: reminders that need a time go; without a date none stay
    saved = plain(L.editedItem(item, { ...L.formWithStart(form, form.day, -1), reminder: "day1" }, NOW));
    assert.deepEqual([saved.start, saved.all_day, saved.end], ["2026-12-18", true, "2026-12-18"]);
    assert.deepEqual(saved.reminders, [{ kind: "day", days_before: 1, at: "09:00" }]);
    saved = plain(L.editedItem(item, L.formWithStart(form, "", -1), NOW));
    assert.deepEqual([saved.start, saved.end, saved.rrule, saved.reminders], [null, null, null, []]);

    // A reminder the window can't show stays
    const odd = { ...item, reminders: [{ kind: "before", minutes: 7 }] };
    assert.equal(L.itemForm(odd).reminder, "other");
    assert.deepEqual(plain(L.editedItem(odd, { ...L.itemForm(odd), title: "Jinak" }, NOW)).reminders, odd.reminders);

    const gone = plain(L.deletedVersion(item, NOW));
    assert.equal(gone.deleted_at, "2026-11-24T11:00:00Z");
    assert.equal(gone.rrule, item.rrule);
});

// ── background calendars ──

const TEAL = "#2FA39A", ORANGE = "#E08A3C";
const CALENDARS = {
    r: { id: "r", name: "Rozvrh", color: TEAL, events_rev: 3, hidden: false, deleted_at: null },
    s: { id: "s", name: "Směny", color: ORANGE, events_rev: 1, hidden: false, deleted_at: null },
    h: { id: "h", name: "Skrytý", color: "#C26ACF", events_rev: 1, hidden: true, deleted_at: null },
    d: { id: "d", name: "Smazaný", color: "#5BB8E8", events_rev: 1, hidden: false, deleted_at: "2026-11-20T10:00:00Z" },
};
const ev = (uid, start, extra = {}) => ({ uid, occurrence: start, title: uid, notes: "", location: "", start,
                                          end: null, all_day: false, tz: "Europe/Prague", rrule: null, ...extra });
const EVENTS = {
    r: { events_rev: 3, events: [
        ev("Ráno", "2026-11-24T09:15:00+01:00", { end: "2026-11-24T10:45:00+01:00" }),       // over at 12:00
        ev("Matematika", "2026-11-24T14:30:00+01:00", { end: "2026-11-24T16:00:00+01:00",
            location: "B005", notes: "Přednáška", rrule: "FREQ=WEEKLY;BYDAY=TU" }),
        ev("Běží", "2026-11-24T11:00:00+01:00", { end: "2026-11-24T13:00:00+01:00" }),       // under way
        ev("Svátek", "2026-11-24", { all_day: true }),                                       // all day today
        ev("Daleko", "2026-12-10T10:00:00+01:00"),                                           // later: left out
        ev("", "2026-11-27T08:00:00+01:00"),                                                 // no title
    ] },
    s: { events_rev: 1, events: [ev("Směna", "2026-11-25T07:00:00+01:00", { end: "2026-11-25T15:00:00+01:00" })] },
    h: { events_rev: 1, events: [ev("Neukázat", "2026-11-24T15:00:00+01:00")] },
    d: { events_rev: 1, events: [ev("Pryč", "2026-11-24T15:00:00+01:00")] },
};

test("background events still to come join the day groups with their colour", () => {
    const rows = plain(L.backgroundRows(CALENDARS, EVENTS, NOW, "cs", "week"));
    const brief = rows.map((r) => [r.title, r.group, r.date, r.stripe]).sort((a, b) => a[0].localeCompare(b[0]));
    assert.deepEqual(brief, [
        ["bez názvu", "week", "pá 8:00", TEAL],
        ["Běží", "today", "13:00", TEAL],  // under way: until its end, as items
        ["Matematika", "today", "14:30", TEAL],
        ["Směna", "tomorrow", "Zítra 7:00", ORANGE],
        ["Svátek", "today", "Dnes", TEAL],
    ]);
    assert.ok(rows.every((r) => r.note === "" && r.taskId.startsWith("bg|")));
});

test("a background event is over at its end, an all-day one at midnight", () => {
    const at = (start, extra) => L.eventItem("r", ev("x", start, extra), "cs");
    assert.equal(L.isOver(at("2026-11-24T09:15:00+01:00", { end: "2026-11-24T12:00:00+01:00" }), NOW), true);
    assert.equal(L.isOver(at("2026-11-24T09:15:00+01:00", { end: "2026-11-24T12:01:00+01:00" }), NOW), false);
    assert.equal(L.isOver(at("2026-11-24T11:59:00+01:00"), NOW), true);
    assert.equal(L.isOver(at("2026-11-24", { all_day: true }), new Date(2026, 10, 24, 23, 59)), false);
    assert.equal(L.isOver(at("2026-11-24", { all_day: true }), new Date(2026, 10, 25, 0, 0)), true);
    assert.equal(L.isOver(at("2026-11-22", { all_day: true, end: "2026-11-24" }), NOW), false);
});

test("the list mixes items and events; the counts are the items only", () => {
    const items = {
        a: { id: "a", title: "Konzultace", start: "2026-11-24T13:30:00+01:00" },
        b: { id: "b", title: "Prošlé", start: "2026-11-22", all_day: true },
    };
    const rows = plain(L.listRows(items, CALENDARS, EVENTS, NOW, "cs", "all", "week"));
    assert.deepEqual(rows.filter((r) => r.group === "today").map((r) => [r.title, r.stripe]), [
        ["Svátek", TEAL], ["Běží", TEAL], ["Konzultace", ""], ["Matematika", TEAL],
    ]);
    assert.equal(rows[0].title, "Prošlé");
    const counts = plain(L.groupCounts(rows));
    assert.deepEqual([counts.overdue, counts.today, counts.tomorrow, counts.week], [1, 1, 0, 0]);
    assert.equal(L.summary(counts, "cs"), "Prošlé 1 · Dnes 1");
    // Switched off in the settings: only the items
    assert.deepEqual(plain(L.listRows(items, CALENDARS, EVENTS, NOW, "cs", "all", "none")).map((r) => r.title), ["Prošlé", "Konzultace"]);
    // A folded group keeps its stand-in, a shown row keeps its stripe
    const shown = plain(L.visibleRows(rows, { today: true }));
    assert.equal(shown.filter((r) => r.group === "today").length, 1);
    assert.equal(shown.find((r) => r.title === "Směna").stripe, ORANGE);
    assert.ok(shown.every((r) => typeof r.stripe === "string"));
});

test("which calendars' events to download, and which to forget", () => {
    assert.deepEqual(plain(L.calendarsToFetch(CALENDARS, {})), ["h", "r", "s"]);
    assert.deepEqual(plain(L.calendarsToFetch(CALENDARS, { r: { events_rev: 3 }, s: { events_rev: 0 }, h: { events_rev: 1 } })), ["s"]);
    assert.deepEqual(Object.keys(L.keptEvents(CALENDARS, EVENTS)).sort(), ["h", "r", "s"]);
    assert.deepEqual(Object.keys(L.keptEvents({}, EVENTS)), []);
});

test("calendars come with the sync and an older copy downloads everything once", () => {
    let cache = L.upgradeCache({ rev: 50, items: {}, countdowns: {}, data: 2 });
    assert.equal(L.sinceOf(cache), 0);
    cache = L.mergeChanges(cache, { rev: 60, items: [], countdowns: [], calendars: [CALENDARS.r] }, []);
    assert.equal(cache.calendars.r.name, "Rozvrh");
    assert.equal(L.sinceOf(cache), 60);
    cache = L.mergeChanges(cache, { rev: 61, items: [] }, []);
    assert.equal(cache.calendars.r.name, "Rozvrh");
    assert.deepEqual(plain(L.restart([], [])).calendars, {});
});

test("the read-only detail of an event", () => {
    const key = (cal, uid) => L.eventKey(cal, EVENTS[cal].events.find((e) => e.uid === uid));
    assert.deepEqual(plain(L.eventDetail(CALENDARS, EVENTS, key("r", "Matematika"), "cs")), {
        calendarId: "r", calendarName: "Rozvrh", color: TEAL, title: "Matematika", label: "Rozvrh · pouze pro čtení",
        when: "Úterý 24. listopadu · 14:30–16:00", location: "B005", repeat: "Týdně", notes: "Přednáška",
    });
    const en = plain(L.eventDetail(CALENDARS, EVENTS, key("r", "Svátek"), "en"));
    assert.deepEqual([en.label, en.when, en.repeat, en.location], ["Rozvrh · read-only", "Tuesday 24 November · all day", "", ""]);
    assert.equal(L.eventDetail(CALENDARS, EVENTS, key("d", "Pryč"), "cs"), null);
    assert.equal(L.eventDetail(CALENDARS, EVENTS, "bg|r|nope|nope", "cs"), null);
    const item = (start, extra) => L.eventItem("r", ev("x", start, extra), "cs");
    assert.equal(L.eventWhen(item("2026-12-24", { all_day: true, end: "2026-12-26" }), "cs"), "čtvrtek 24. prosince – sobota 26. prosince");
    assert.equal(L.eventWhen(item("2026-11-28T08:00:00+01:00", { end: "2026-11-29T16:00:00+01:00" }), "cs"),
        "sobota 28. listopadu 8:00 → neděle 29. listopadu 16:00");
    assert.equal(L.eventWhen(item("2026-11-28T08:00:00+01:00"), "en"), "Saturday 28 November · 8:00");
});

test("taking a change back gives the item as it was, later than the change", () => {
    const item = { id: "u", title: "Týdně", start: "2026-11-24", all_day: true, rrule: "FREQ=WEEKLY;COUNT=3", done_at: null,
        updated_at: "2026-11-20T10:00:00Z", deleted_at: null, rev: 4 };
    for (const after of [L.doneVersion(item, NOW), L.deletedVersion(item, NOW), L.doneVersion({ ...item, rrule: null }, NOW)]) {
        const back = plain(L.undoneVersion(item, after, NOW));
        assert.deepEqual({ ...back, updated_at: item.updated_at }, item);
        assert.ok(Date.parse(back.updated_at) > Date.parse(after.updated_at));
    }
});

test("ticked-off items stay in the local copy, off the list, and in the calendar", () => {
    const items = {};
    for (let i = 0; i < 5000; i++)
        items["d" + i] = { id: "d" + i, title: "Hotová " + i, start: "2026-11-" + (i % 28 + 1 < 10 ? "0" : "") + (i % 28 + 1), end: null,
            all_day: true, done_at: "2026-11-24T10:00:00Z", deleted_at: null };
    const cache = L.mergeChanges(null, { rev: 9, items: Object.values(items), countdowns: [], calendars: [] }, [], []);
    assert.equal(Object.keys(cache.items).length, 5000);
    assert.equal(L.openTasks(cache.items, NOW, "cs").length, 0);
    const day = L.daysWith(cache.items, {}, {}, "2026-11-24", "2026-11-24", NOW, "cs")["2026-11-24"];
    assert.ok(day.length > 100 && day.every(e => e.done && e.dim));
});

test("every language's example is recognised", () => {
    const words = JSON.parse(JSON.stringify(L.TEXTS));
    for (const code of Object.keys(words)) {
        const example = JSON.parse(readFileSync(new URL("../../shared/i18n/" + code + ".json", import.meta.url), "utf8")).app.whatAndWhenExample;
        const found = L.recognize(example, NOW, code);
        assert.ok(found.day !== "" && found.minutes >= 0, code + ": " + example);
    }
});

test("a list becomes another by the changes, and one that moved is one change", () => {
    const apply = (before, after) => {
        const now = [...before];
        for (const { op, at, to } of L.listChanges(before, after)) {
            if (op === "remove") now.splice(at, 1);
            else if (op === "insert") now.splice(at, 0, after[at]);
            else now.splice(to, 0, now.splice(at, 1)[0]);
        }
        return now;
    };
    let seed = 7;
    const random = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
    const some = () => {
        const left = [..."abcdefghij"], list = [];
        for (let n = random(11); n > 0; n--) list.push(left.splice(random(left.length), 1)[0]);
        return list;
    };
    for (let i = 0; i < 2000; i++) {
        const [before, after] = [some(), some()];
        assert.deepEqual(apply(before, after), after);
    }
    assert.equal(L.listChanges([..."abcdef"], [..."bcdeaf"]).length, 1);
    assert.equal(L.listChanges([..."abcdef"], [..."eabcdf"]).length, 1);
});
