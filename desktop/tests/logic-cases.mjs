// Shared cases for the widget's rules: logic.js computes them, and every other
// widget that rewrote the rules in its own language (windows/, C#) must give the
// same answers. Regenerate after changing logic.js on purpose:
//
//   node desktop/tests/logic-cases.mjs > shared/logic-cases.json
//
// logic-cases.test.mjs checks that the file still matches logic.js.
process.env.TZ = "Europe/Prague";

import { readFileSync } from "node:fs";
import vm from "node:vm";

export function loadLogic() {
    const source = readFileSync(new URL("../plasmoid/contents/code/logic.js", import.meta.url), "utf8")
        .replace(/^\.pragma library\s*$/m, "");
    const L = {};
    vm.runInNewContext(source, L);
    return L;
}

// Dates travel as {"$date": "<instant>"}; the C# side reads them in Europe/Prague too
const D = (iso) => ({ $date: iso });
const NOW = D("2026-11-24T12:00:00+01:00");            // Tuesday 24 November 2026, 12:00
const EVENING = D("2026-11-24T23:30:00+01:00");
const SUNDAY = D("2026-11-29T10:00:00+01:00");
const SUMMER = D("2026-07-01T08:00:00+02:00");

const item = (id, title, start, extra = {}) => ({
    id, title, notes: "", start, end: null, all_day: false, tz: "Europe/Prague", rrule: null, reminders: [],
    done_at: null, created_at: "2026-11-20T10:00:00Z", updated_at: "2026-11-20T10:00:00Z", deleted_at: null, rev: 3,
    ...extra
});

const ITEMS = {
    a: item("a", "Vrátit knihy", "2026-11-23", { all_day: true }),
    b: item("b", "Konzultace", "2026-11-24T14:00:00+01:00", { notes: "místnost B-201\ndruhý řádek" }),
    c: item("c", "Zkouška", "2026-11-25T09:00:00+01:00"),
    d: item("d", "Víkendová akce", "2026-11-28T08:00:00+01:00", { end: "2026-11-29T16:00:00+01:00" }),
    e: item("e", "Dovolená", "2026-11-22", { all_day: true, end: "2026-11-30" }),
    f: item("f", "Bez data", null),
    g: item("g", "Daleko", "2027-01-15T10:00:00+01:00"),
    h: item("h", "Hotové", "2026-11-24T08:00:00+01:00", { done_at: "2026-11-24T08:30:00Z" }),
    i: item("i", "Smazané", "2026-11-24T08:00:00+01:00", { deleted_at: "2026-11-24T08:30:00Z" }),
    j: item("j", "Ráno", "2026-11-24T07:00:00+01:00"),
    k: item("k", "Pondělí", "2026-11-30", { all_day: true }),
    l: item("l", "Probíhá", "2026-11-24T11:00:00+01:00", { end: "2026-11-24T13:00:00+01:00" }),
    m: item("m", "Týdenní", "2026-11-26T18:00:00+01:00", { end: "2026-11-27T02:00:00+01:00" })
};

const CALENDARS = {
    cal1: { id: "cal1", name: "Rozvrh", color: "#2FA39A", hidden: false, events_rev: 5, position: 2, deleted_at: null },
    cal2: { id: "cal2", name: "Svátky", color: "#B8466F", hidden: true, events_rev: 2, deleted_at: null },
    cal3: { id: "cal3", name: "Staré", color: "#123456", hidden: false, events_rev: 1, deleted_at: "2026-11-01T00:00:00Z" },
    cal4: { id: "cal4", name: "Nový", color: "", hidden: false, events_rev: 1, position: 1, deleted_at: null }
};

const event = (uid, title, start, extra = {}) => ({
    uid, occurrence: start, title, notes: "", location: "", start, end: null, all_day: false, tz: "Europe/Prague", rrule: null,
    ...extra
});

const EVENTS = {
    cal1: { events_rev: 5, events: [
        event("p1", "Přednáška – Dynamika", "2026-11-24T10:00:00+01:00", { end: "2026-11-24T11:40:00+01:00" }),
        event("p2", "Cvičení – Statika", "2026-11-24T12:30:00+01:00", { end: "2026-11-24T14:00:00+01:00",
            location: "T-105", notes: "Přinést kalkulačku", rrule: "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU" }),
        event("p3", "", "2026-11-25T08:00:00+01:00", { end: "2026-11-25T09:00:00+01:00" }),
        event("p4", "Exkurze", "2026-11-27", { all_day: true, end: "2026-11-28" }),
        event("p5", "Prosinec", "2026-12-10T10:00:00+01:00"),
        event("p6", "Včera", "2026-11-23", { all_day: true }),
        event("p7", "Dnes celý den", "2026-11-24", { all_day: true })
    ] },
    cal2: { events_rev: 2, events: [event("s1", "Skrytý", "2026-11-25", { all_day: true })] },
    cal3: { events_rev: 1, events: [event("o1", "Ze smazaného", "2026-11-25", { all_day: true })] },
    // At the same time as in cal1: the calendar's position decides before the title
    cal4: { events_rev: 1, events: [event("n1", "Zkouška", "2026-11-24T12:30:00+01:00", { end: "2026-11-24T13:00:00+01:00" })] }
};

const COUNTDOWNS = {
    x1: { id: "x1", name: "Jana", date: "2006-01-06", year_known: true, kind: "birthday", reminders: [], deleted_at: null },
    x2: { id: "x2", name: "Výročí", date: "2000-11-24", year_known: false, kind: "other", reminders: [], deleted_at: null },
    x3: { id: "x3", name: "Petr", date: "2000-11-25", year_known: false, kind: "birthday", reminders: [], deleted_at: null },
    x4: { id: "x4", name: "Přestupný", date: "2004-02-29", year_known: true, kind: "birthday", reminders: [], deleted_at: null },
    x5: { id: "x5", name: "Smazaný", date: "2000-11-26", year_known: false, kind: "birthday", reminders: [], deleted_at: "2026-01-01T00:00:00Z" },
    x6: { id: "x6", name: "Svatba", date: "2027-06-12", year_known: true, kind: "other", reminders: [], deleted_at: null },
    x8: { id: "x8", name: "Založení firmy", date: "2021-12-01", year_known: true, kind: "other", reminders: [], deleted_at: null },
    x7: { id: "x7", name: "Rozbitý", date: "", year_known: false, kind: "birthday", reminders: [], deleted_at: null }
};

const RULES = [
    "FREQ=DAILY", "FREQ=WEEKLY;INTERVAL=2", "FREQ=MONTHLY", "FREQ=YEARLY", "RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR",
    "FREQ=MONTHLY;BYDAY=-1FR", "FREQ=MONTHLY;BYMONTHDAY=31", "FREQ=DAILY;COUNT=3", "FREQ=DAILY;COUNT=1",
    "FREQ=WEEKLY;UNTIL=20261130", "FREQ=WEEKLY;UNTIL=20261201T225959Z", "FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=29",
    "FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1", "FREQ=HOURLY", "FREQ=DAILY;INTERVAL=3;BYDAY=SA,SU", "",
    "FREQ=MONTHLY;INTERVAL=2;BYDAY=2TU"
];

const RANGES = ["none", "short", "week", "month", "all"];

function cases() {
    const list = [];
    const add = (fn, ...args) => list.push({ fn, args: JSON.parse(JSON.stringify(args.map((a) => a === undefined ? null : a))) });

    for (const lang of ["cs", "en"]) {
        for (const id of Object.keys(ITEMS))
            for (const now of [NOW, EVENING, SUNDAY])
                add("shortLabel", ITEMS[id], now, lang);
        add("listRows", ITEMS, CALENDARS, EVENTS, NOW, lang, "all", "week");
        add("listRows", ITEMS, CALENDARS, EVENTS, NOW, lang, "week", "none");
        add("listRows", ITEMS, CALENDARS, EVENTS, SUNDAY, lang, "short", "all");
        add("listRows", ITEMS, CALENDARS, EVENTS, NOW, lang, "month", "month");
        add("listRows", ITEMS, CALENDARS, EVENTS, NOW, lang, "all", "short");
        for (const range of RANGES)
            add("rangeText", range, lang);
        add("countdownRows", COUNTDOWNS, NOW, lang);
        add("countdownRows", COUNTDOWNS, SUMMER, lang);
        for (const key of ["p1", "p2", "p3", "p4", "p7"])
            add("eventDetail", CALENDARS, EVENTS, "bg|cal1|" + EVENTS.cal1.events.find(e => e.uid === key).occurrence + "|" + key, lang);
        add("eventDetail", CALENDARS, EVENTS, "bg|cal3|2026-11-25|o1", lang);
        for (const rule of RULES)
            add("repeatLabel", rule || null, lang);
        for (const rule of [...RULES, "FREQ=WEEKLY;BYDAY=WE,MO;COUNT=5", "FREQ=DAILY;UNTIL=20270105", "FREQ=HOURLY"])
            add("repeatText", rule || null, lang);
        for (const key of ["none", "at", "5", "15", "30", "60", "1440", "day0", "day1", "day2", "other"])
            add("reminderLabel", key, lang);
        for (const day of ["2026-11-24", "2026-11-25", "2026-11-27", "2027-01-02"]) {
            add("pickedLabel", day, -1, NOW, lang);
            add("pickedLabel", day, 14 * 60 + 5, NOW, lang);
        }
        add("pickedLabel", "", 600, NOW, lang);
        for (const day of ["", "2026-01-06", "2026-12-24"])
            for (const withYear of [true, false])
                add("countdownDayLabel", day, withYear, lang);
        for (const id of ["a", "b", "d", "e", "f"])
            add("itemForm", ITEMS[id]);
        add("itemForm", item("r1", "S připomínkou", "2026-11-24T14:00:00+01:00",
            { reminders: [{ kind: "before", minutes: 7 }, { kind: "before", minutes: 15 }], rrule: "FREQ=WEEKLY" }));
        add("itemForm", item("r2", "Jiná", "2026-11-24", { all_day: true, reminders: [{ kind: "day", days_before: 1, at: "08:00" }] }));
        add("summary", { overdue: 1, today: 2, tomorrow: 0, week: 3, later: 0, nodate: 0 }, lang);
        add("summary", { overdue: 0, today: 0, tomorrow: 0, week: 3, later: 0, nodate: 0 }, lang);
        add("summary", { overdue: 0, today: 0, tomorrow: 0, week: 0, later: 0, nodate: 0 }, lang);
        add("summary", { overdue: 0, today: 0, tomorrow: 4, week: 0, later: 0, nodate: 0 }, lang);
        for (const key of ["undo_deleted", "times_more", "waiting", "error", "refused", "until", "hide_calendar"])
            add("t", lang, key, { time: "9:05", n: 3, error: "500 boom", title: "A, B", when: "30. 12.", name: "Rozvrh" });
        for (const n of [0, 1, 2, 4, 5, 21])
            add("daysWord", n, lang);
    }

    for (const now of [NOW, EVENING, SUNDAY]) {
        for (const id of Object.keys(ITEMS))
            add("groupOf", ITEMS[id], now);
        for (const minutes of [0, 12 * 60, 12 * 60 + 1, 23 * 60 + 59])
            add("dayForClock", minutes, now);
    }
    add("groupCounts", [{ group: "today", stripe: "" }, { group: "today", stripe: "#fff" }, { group: "overdue", stripe: "" }, { group: "nodate" }]);
    add("visibleRows", [
        { key: "a", taskId: "a", title: "A", date: "1", tone: "overdue", note: "", group: "overdue", order: 1, stripe: "" },
        { key: "b", taskId: "b", title: "B", date: "2", tone: "today", note: "n", group: "today", order: 2, stripe: "" },
        { key: "c", taskId: "c", title: "C", date: "3", tone: "today", note: "", group: "today", order: 3, stripe: "#2FA39A" },
        { key: "d", taskId: "d", title: "D", date: "4", tone: "", note: "", group: "later", order: 4 }
    ], { today: true, later: false });

    for (const text of ["14", "14:30", "1430", "9.05", "9,05", "9 05", "24", "12:60", "abc", " 7 ", "123", "07:5"])
        add("parseClock", text);
    for (const hasTime of [true, false]) {
        add("reminderOptions", hasTime);
        for (const key of ["none", "at", "15", "day1", "other"])
            add("validReminder", key, hasTime);
    }

    add("buildFields", "  Nákup  ", "", -1, "none", "Europe/Prague");
    add("buildFields", "Celý den", "2026-11-26", -1, "day1", "Europe/Prague");
    add("buildFields", "Celý den bez", "2026-11-26", -1, "15", "Europe/Prague");
    add("buildFields", "S časem", "2026-11-26", 14 * 60 + 30, "15", "Europe/Prague");
    add("buildFields", "V čas", "2026-11-26", 9 * 60, "at", "Europe/Prague");
    add("buildFields", "Léto", "2026-07-01", 8 * 60, "1440", "Europe/Prague");
    add("buildFields", "Přechod", "2026-10-25", 2 * 60 + 30, "none", "Europe/Prague");

    // Repeating items moving on when ticked
    const repeating = [
        item("r", "Denně", "2026-11-24T08:00:00+01:00", { rrule: "FREQ=DAILY" }),
        item("r", "Týdně celý den", "2026-11-24", { all_day: true, rrule: "FREQ=WEEKLY;BYDAY=TU,TH" }),
        item("r", "Konec měsíce", "2026-10-31T18:00:00+01:00", { rrule: "FREQ=MONTHLY" }),
        item("r", "Konec měsíce 31", "2026-10-31", { all_day: true, rrule: "FREQ=MONTHLY;BYMONTHDAY=-1" }),
        item("r", "Počet", "2026-11-24T08:00:00+01:00", { rrule: "FREQ=DAILY;COUNT=3", end: "2026-11-24T09:30:00+01:00" }),
        item("r", "Poslední", "2026-11-24T08:00:00+01:00", { rrule: "FREQ=DAILY;COUNT=1" }),
        item("r", "Do", "2026-11-24", { all_day: true, end: "2026-11-25", rrule: "FREQ=WEEKLY;UNTIL=20261130" }),
        item("r", "Přes změnu času", "2026-10-24T08:00:00+02:00", { rrule: "FREQ=DAILY" }),
        item("r", "Narozeniny", "2028-02-29", { all_day: true, rrule: "FREQ=YEARLY" }),
        item("r", "Druhé úterý", "2026-11-10T17:00:00+01:00", { rrule: "FREQ=MONTHLY;INTERVAL=2;BYDAY=2TU" }),
        item("r", "Pracovní dny", "2026-11-27T07:00:00+01:00", { rrule: "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR" }),
        item("r", "Neznámé", "2026-11-24T08:00:00+01:00", { rrule: "FREQ=HOURLY" }),
        item("r", "Bez data", null, { rrule: "FREQ=DAILY" }),
        item("r", "Obyčejné", "2026-11-24T08:00:00+01:00"),
        // Made in another time zone: the repeat follows this device's zone, as everywhere
        // (Plasma's JavaScript has no time zones but its own), so Monday 23:00 in New York
        // is a Tuesday here
        item("r", "Z New Yorku", "2026-11-23T23:00:00-05:00", { tz: "America/New_York", rrule: "FREQ=WEEKLY;BYDAY=MO" })
    ];
    for (const r of repeating) {
        add("doneVersion", r, NOW);
        add("nextOccurrence", r);
    }

    // Edits from the window
    const timed = item("t1", "Schůzka", "2026-11-24T14:00:00+01:00", { end: "2026-11-24T15:30:00+01:00",
        reminders: [{ kind: "before", minutes: 15 }, { kind: "before", minutes: 7 }], rrule: "FREQ=WEEKLY", notes: "staré" });
    const allDay = item("t2", "Výlet", "2026-11-26", { all_day: true, end: "2026-11-28",
        reminders: [{ kind: "day", days_before: 1, at: "09:00" }] });
    const forms = [
        { title: "Schůzka", day: "2026-11-24", minutes: 14 * 60, reminder: "15", notes: "staré" },
        { title: " Nový název ", day: "2026-11-24", minutes: 14 * 60, reminder: "15", notes: "nové" },
        { title: "Schůzka", day: "2026-11-25", minutes: 16 * 60, reminder: "15", notes: "staré" },
        { title: "Schůzka", day: "2026-11-24", minutes: 14 * 60, reminder: "60", notes: "staré" },
        { title: "Schůzka", day: "2026-11-24", minutes: 14 * 60, reminder: "none", notes: "staré" },
        { title: "Schůzka", day: "2026-11-27", minutes: -1, reminder: "day0", notes: "" },
        { title: "Schůzka", day: "", minutes: -1, reminder: "none", notes: "" },
        { title: "Schůzka", day: "2026-11-24", minutes: 14 * 60, reminder: "other", notes: "" }
    ];
    // (the end and the repeat the item has)
    const formOf = (it, form) => ({ endDay: it.end ? it.end.substring(0, 10) : "", endMinutes: !it.end || it.all_day ? -1
        : Number(it.end.substring(11, 13)) * 60 + Number(it.end.substring(14, 16)), rrule: it.rrule || "", ...form });
    for (const form of forms) {
        add("editedItem", timed, formOf(timed, form), NOW);
        add("editedItem", allDay, formOf(allDay, form), NOW);
    }
    add("editedItem", item("t3", "Bez data", null), formOf({}, { title: "Bez data", day: "2026-11-30", minutes: 600, reminder: "at", notes: "" }), NOW);
    add("editedItem", item("t4", "Jiná připomínka", "2026-11-24T14:00:00+01:00", { reminders: [{ kind: "before", minutes: 7 }] }),
        formOf({}, { title: "Jiná připomínka", day: "2026-11-24", minutes: 14 * 60, reminder: "other", notes: "" }), NOW);
    add("editedItem", item("t5", "Léto", "2026-10-24T14:00:00+02:00", { end: "2026-10-24T16:00:00+02:00" }),
        { title: "Léto", day: "2026-10-26", minutes: 14 * 60, endDay: "2026-10-26", endMinutes: 16 * 60, rrule: "", reminder: "none", notes: "" }, NOW);

    add("deletedVersion", ITEMS.b, NOW);

    // The whole form: an end over days, the repeat and its end
    const whole = (extra) => ({ title: "Schůzka", day: "2026-11-24", minutes: 14 * 60, endDay: "2026-11-24", endMinutes: 15 * 60 + 30,
        keptMinutes: -1, keptEndMinutes: -1, rrule: "FREQ=WEEKLY", reminder: "15", notes: "staré", ...extra });
    for (const form of [whole({}), whole({ endDay: "2026-11-26", endMinutes: 60 }), whole({ endDay: "", endMinutes: -1 }),
        whole({ endMinutes: 13 * 60 }), whole({ endDay: "2026-11-23" }), whole({ rrule: "" }), whole({ rrule: "FREQ=HOURLY" }),
        whole({ rrule: "FREQ=DAILY;UNTIL=20261120" }), whole({ rrule: "FREQ=DAILY;COUNT=4", notes: " nové " }),
        whole({ minutes: -1, endDay: "2026-11-25", endMinutes: -1, reminder: "day1" }), whole({ title: "Jiný název" })]) {
        add("editedItem", timed, form, NOW);
        add("editedItem", allDay, form, NOW);
        add("buildFields", form.title, form.day, form.minutes, form.reminder, "Europe/Prague", form);
        add("formProblem", form);
        for (const [day, minutes] of [["2026-11-24", 23 * 60], ["2026-12-01", 14 * 60], ["2026-11-20", -1], ["", -1]])
            add("formWithStart", form, day, minutes);
        add("formWithAllDay", form, true, NOW);
        add("formWithAllDay", form, false, NOW);
        add("formWithEnd", form, true);
        add("formWithEnd", form, false);
    }
    add("formWithAllDay", whole({ minutes: -1, endDay: "2026-11-25", endMinutes: -1, keptMinutes: 600, keptEndMinutes: 660 }), false, NOW);
    add("formWithAllDay", whole({ minutes: -1, endMinutes: -1, keptMinutes: 600, keptEndMinutes: 540 }), false, NOW);
    add("formWithAllDay", whole({ day: "", minutes: -1, endDay: "", endMinutes: -1 }), false, EVENING);
    // (an end before the start, picked while it was all day, doesn't stay before it)
    add("formWithAllDay", whole({ day: "2026-12-30", minutes: -1, endDay: "2026-12-28", endMinutes: -1 }), false, NOW);
    add("formWithEnd", whole({ minutes: 23 * 60 + 30, endDay: "" }), true);
    add("formWithEnd", whole({ day: "", minutes: -1, endDay: "" }), true);
    add("formProblem", whole({ title: "  " }));
    add("formProblem", whole({ minutes: -1, endDay: "2026-11-24", endMinutes: -1 }));
    // An unchanged moment keeps the way it was written
    add("editedItem", item("t6", "Z Londýna", "2026-11-24T13:00:30Z", { end: "2026-11-24T14:00:30Z", rrule: "FREQ=WEEKLY;UNTIL=20261231T225959Z" }),
        whole({ endMinutes: 15 * 60, rrule: "FREQ=WEEKLY;UNTIL=20261231T225959Z", title: "Přejmenovaná" }), NOW);
    for (const args of [["2026-11-24", 600, "2026-11-24", 660, "2026-11-25", 1410], ["2026-11-24", -1, "2026-11-26", -1, "2026-12-01", -1],
        ["2026-11-24", 600, "2026-11-26", 60, "2026-12-01", 0], ["2026-11-24", 600, "2026-11-24", 540, "2026-11-24", 660],
        ["2026-11-24", -1, "2026-11-25", -1, "2026-11-24", 540], ["2026-11-24", 540, "2026-11-25", 600, "2026-11-28", -1],
        ["2026-10-24", 600, "2026-10-24", 660, "2026-10-25", 600]])
        add("movedEnd", ...args);

    // The repeat and its end
    for (const rule of [...RULES, "FREQ=WEEKLY;INTERVAL=1;WKST=MO", "FREQ=WEEKLY;INTERVAL=2;BYDAY=WE,MO;COUNT=5", "FREQ=MONTHLY;UNTIL=20270101"]) {
        add("repeatForm", rule || null);
        for (const [until, count] of [["2026-12-31", 0], ["", 10], ["", 0]])
            add("withRuleEnd", rule || null, until, count);
    }
    add("customRule", "WEEKLY", 2, [4, 0]);
    add("customRule", "WEEKLY", 1, []);
    add("customRule", "MONTHLY", 3, [1]);

    // The day and time in the text
    for (const text of ["Konzultace – projekt zítra v 13:30", "Úklid dnes", "Výlet pozítří 8:00", "Trip the day after tomorrow",
        "Dentist tomorrow at 9am", "Schůzka 14:00–15:30", "Směna zítra 22:00 - 6:00", "Réunion 14h30", "Porada ve středu 14h",
        "Vstát 7:00", "Oběd 12:00", "Oběd 12:01", "Call 2.30 p.m. dnes", "Call 9 a.m.", "Zavolat zítra a pozítří", "Od 14:00 → 15:00 zítra",
        "Kurz 9am–11am", "Kurz 14h-16h", "Tři časy 9:00 10:00 – 11:00", "ZÍTRA 9:00 úklid", "dnes", "14:00", "  Dvě   mezery  zítra ",
        "Zkouška zítra v 13.30, B005",
        // What isn't a date or a time stays
        "Koupit 3 rohlíky", "Odevzdat úkol do pátku", "Prázdniny 27.–31. 12.", "Exam Jan 8", "Zavolat po obědě", "Konzultace – projekt",
        "Verze 1.10.2", "Skóre 113:30", "Pozítřek", "zítřejší úkol", "Koupit 2 hrníčky", "Poměr 25:10", "Vlak 14h305", "Model 3pmx", "", "   "]) {
        add("recognize", text, NOW, "cs");
    }
    for (const [text, lang] of [["Treffen morgen um 14h", "de"], ["Treffen übermorgen 9:00", "de"], ["İş yarın 9:00", "tr"], ["İİİ yarın", "tr"],
        ["Réunion après-demain à 14h30", "fr"], ["Συνάντηση αύριο στις 13:30", "el"], ["Встреча завтра в 13:30", "ru"],
        ["Meeting zítra", "en"], ["Meeting 9:00 tomorrow", "en"]])
        add("recognize", text, NOW, lang);

    // A new item: the form follows the text until a date is picked by hand
    const TEXTS = ["Zubař zítra 9:00", "Směna zítra 22:00 - 6:00", "Schůzka 14:00–15:30", "Koupit 3 rohlíky", "zítra", "", "  Úklid  dnes "];
    const picked = { title: "", day: "2026-12-05", minutes: 480, endDay: "2026-12-05", endMinutes: 540, keptMinutes: -1, keptEndMinutes: -1,
        rrule: "FREQ=WEEKLY;UNTIL=20261124", reminder: "15", notes: "poznámka", defaultDay: "", manual: true, plain: false };
    for (const text of TEXTS) {
        add("newForm", text, "", NOW, "cs");
        add("newForm", text, "2026-12-01", NOW, "cs");
        add("formWithText", picked, text, NOW, "cs");
        add("formWithText", { ...picked, manual: false }, text, NOW, "cs");
        add("typedTitle", text, NOW, "cs");
        add("recognizedLabel", text, NOW, "cs");
        add("recognizedLabel", text, NOW, "cs", "2026-12-01");
        add("newFields", { ...picked, title: text }, "Europe/Prague", NOW, "cs");
        add("newFields", { ...picked, title: text, plain: true }, "Europe/Prague", NOW, "cs");
        add("formRecognized", { ...picked, title: text, defaultDay: "2026-12-01" }, NOW, "cs");
        add("formRecognized", { ...picked, title: text, plain: true }, NOW, "cs");
    }

    for (const [first, minutes] of [["other", 60], ["other", -1], ["15", 60]])
        add("reminderChoices", { ...picked, minutes }, { ...picked, reminder: first });

    // The panel of the repeat (24 November is a Tuesday)
    for (const rule of [...RULES, "FREQ=WEEKLY;BYDAY=WE,MO;COUNT=5", "FREQ=WEEKLY;INTERVAL=1;BYDAY=TU;UNTIL=20261224", "FREQ=WEEKLY;BYDAY=1MO",
        "FREQ=WEEKLY;INTERVAL=2;WKST=SU;BYDAY=TU,SU", "FREQ=MONTHLY;UNTIL=20270101", "FREQ=HOURLY;COUNT=3"])
        add("repeatPanel", rule || null, "2026-11-24");
    const panel = { choice: "custom", freq: "MONTHLY", interval: 1, weekdays: [1], until: "", count: 0, kept: "FREQ=MONTHLY;BYDAY=-1FR" };
    add("panelWith", panel, { choice: "DAILY" });
    add("panelWith", panel, { interval: 3 });
    add("panelWith", panel, { until: "2026-12-24", count: 0 });
    add("panelWithWeekday", panel, 1);
    add("panelWithWeekday", panel, 0);
    add("panelWithWeekday", { ...panel, weekdays: [0, 1, 4] }, 1);
    for (const choice of ["never", "DAILY", "WEEKLY", "MONTHLY", "YEARLY", "custom"])
        for (const extra of [{}, { kept: "", freq: "WEEKLY", interval: 2, weekdays: [0, 2] }, { count: 4 }, { until: "2026-11-01", weekdays: [1, 3] }])
            add("panelRule", { ...panel, choice, ...extra }, "2026-11-24");

    // Taking a change back
    for (const lang of ["cs", "en"]) {
        add("undoLabel", ITEMS.b, lang);
        add("undoLabel", { ...ITEMS.a, title: "" }, lang);
        add("undoLabel", COUNTDOWNS.c1 || Object.values(COUNTDOWNS)[0], lang);
        add("nextText", { ...ITEMS.b, done_at: "2026-11-24T11:00:00Z" }, NOW, lang);
        add("nextText", { ...repeating[0], start: "2026-11-30T08:00:00+01:00" }, NOW, lang);
        add("nextText", { ...ITEMS.a, start: "2026-12-23" }, NOW, lang);
        const state = { configured: true, busy: false, offline: false, error: "", waiting: 0, lastSync: D("2026-11-24T09:05:00+01:00") };
        for (const extra of [{}, { configured: false }, { busy: true }, { offline: true }, { offline: true, waiting: 2 }, { error: "Chyba serveru: 500" },
            { lastSync: null }, { lastSync: D("2026-11-21T18:30:00+01:00") }])
            add("syncText", { ...state, ...extra }, NOW, lang);
    }
    add("canUndo", ITEMS.b, ITEMS.b);
    add("canUndo", { ...ITEMS.b, updated_at: "2026-11-24T10:00:00Z" }, ITEMS.b);
    add("canUndo", { ...ITEMS.b, title: "Jinak" }, ITEMS.b);
    add("canUndo", { ...ITEMS.b, done_at: "2026-11-24T10:00:00Z" }, ITEMS.b);
    add("canUndo", { ...ITEMS.b, reminders: [{ kind: "before", minutes: 45 }] }, ITEMS.b);
    add("canUndo", { ...ITEMS.b, reminders: [{ minutes: 45, kind: "before" }] }, { ...ITEMS.b, reminders: [{ kind: "before", minutes: 45 }] });
    add("canUndo", null, ITEMS.b);
    add("canUndo", null, ITEMS.i);
    add("undoneVersion", ITEMS.b, { ...ITEMS.b, done_at: "2026-11-24T11:00:00Z", updated_at: "2026-11-24T11:00:00Z" }, NOW);
    add("undoneVersion", repeating[0], { ...repeating[0], start: "2026-11-25T08:00:00+01:00", updated_at: "2026-11-24T10:00:00Z" }, NOW);

    // The calendar
    const month = { ...ITEMS,
        r1: item("r1", "Týdně", "2026-11-04", { all_day: true, rrule: "FREQ=WEEKLY" }),
        r2: item("r2", "Denně s koncem", "2026-11-24T07:00:00+01:00", { end: "2026-11-24T08:00:00+01:00", rrule: "FREQ=DAILY;COUNT=4" }),
        r3: item("r3", "Přes půlnoc", "2026-11-20T22:00:00+01:00", { end: "2026-11-21T06:00:00+01:00", rrule: "FREQ=WEEKLY;UNTIL=20261204" }),
        r4: item("r4", "Hotová řada", "2026-11-25", { all_day: true, rrule: "FREQ=DAILY", done_at: "2026-11-25T10:00:00Z" }),
        r5: item("r5", "Konec před začátkem", "2026-11-26T10:00:00+01:00", { end: "2026-11-25T10:00:00+01:00" }),
        r6: item("r6", "Po konci", "2026-11-27", { all_day: true, rrule: "FREQ=DAILY;UNTIL=20261101" }),
        r7: item("r7", "Smazaná", "2026-11-26", { all_day: true, deleted_at: "2026-11-25T10:00:00Z" }),
        z1: item("z1", "Jiná zóna", "2026-11-22T23:30:00-05:00", { tz: "America/New_York" }),
        z2: item("z2", "Do půlnoci", "2026-11-24T20:00:00+01:00", { end: "2026-11-25T00:00:00+01:00" })
    };
    add("daysWith", month, CALENDARS, EVENTS, "2026-10-26", "2026-12-06", NOW, "cs");
    add("daysWith", month, CALENDARS, EVENTS, "2026-11-24", "2026-11-24", NOW, "cs");
    add("daysWith", {}, {}, {}, "2026-11-24", "2026-11-24", NOW, "cs");
    for (const day of ["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-30", "2026-12-01"])
        for (const lang of ["cs", "de"])
            add("dayRows", month, CALENDARS, EVENTS, day, NOW, lang);
    for (const today of ["2027-01-01", "2026-12-28", "2027-01-03"]) {
        for (const index of [0, 53, 54, 106])
            add("weekAt", today, index);
        for (const day of ["2026-12-27", "2027-01-04", "2020-01-01", "2030-01-01"])
            add("weekIndex", today, day);
    }
    for (const monday of ["2026-12-28", "2027-01-04", "2026-08-31", "2027-02-01", "2020-12-28", "2021-01-04"]) {
        add("weekMonth", monday);
        for (const by of [-1, 1, 12])
            add("monthJump", monday, by);
        for (const lang of ["cs", "en", "fi"])
            add("weekLabel", monday, lang);
    }
    for (const lang of ["cs", "de", "el", "fr"])
        for (const m of [1, 5, 12])
            add("monthLabel", m, lang);
    for (const [width, height] of [[348, 490], [348, 320], [348, 305], [254, 230], [200, 500], [348, 40]])
        add("weeksIn", width, height, 50, 18, 42, 39.6);
    for (const [top, index, room] of [[53, 53, 4], [53, 52, 4], [53, 56, 4], [53, 57, 4.9], [53, 55, 0.5]])
        add("weekInView", top, index, room);
    for (const [at, speed, goal, dt] of [[53, 0, 54, 0.016], [53.4, 3.5, 54, 0.016], [0.2, -40, 0, 0.05], [106, 9, 106, 0.033]])
        add("springStep", at, speed, goal, dt, 16);
    for (const [at, speed] of [[53.4, 0], [53.4, 1], [53.5, 0], [53.2, -12], [0.3, -9], [105.8, 9]])
        add("pushedTo", at, speed);
    for (const [at, goal] of [[10, 53], [57, 53], [90, 53]])
        add("glideFrom", at, goal);
    add("monthTitle", 2027, 1, "cs");
    for (const color of ["#2FA39A", "#8F889B", "#101014", "#FFFFFF", "#1E3A8A", "#C00000", "#767676", "#0000FF"])
        add("textOn", color);
    add("monthTitle", 2027, 1, "hu");
    for (const lang of ["cs", "en", "de", "hu", "fi"])
        for (const day of ["2026-11-24", "2026-12-02", "2026-11-28"]) {
            add("addOnText", day, lang);
            add("dayTitle", day, NOW, lang);
        }
    for (const event of EVENTS.cal1.events)
        add("eventForm", CALENDARS, EVENTS, "bg|cal1|" + event.occurrence + "|" + event.uid, "cs");
    add("eventForm", CALENDARS, EVENTS, "bg|cal1|x|gone", "cs");
    add("reopenedVersion", { ...ITEMS.a, done_at: "2026-11-24T09:00:00Z", updated_at: "2026-11-24T09:00:00Z" }, NOW);
    // Every day for twenty years
    add("daysWith", { o: item("o", "Dávno", "2006-01-01", { all_day: true, rrule: "FREQ=DAILY" }) }, {}, {}, "2026-11-23", "2026-11-25", NOW, "cs");
    const L = loadLogic();
    for (const monday of ["2026-10-26", "2026-11-16", "2026-11-23", "2026-11-30"]) {
        add("weekBars", month, CALENDARS, EVENTS, monday, NOW, "cs");
        for (const range of RANGES)
            add("weekBars", month, CALENDARS, EVENTS, monday, NOW, "cs", range);
        const bars = JSON.parse(JSON.stringify(L.weekBars(month, CALENDARS, EVENTS, monday, new Date(NOW.$date), "cs")));
        add("weekDots", bars);
        for (const rows of [1, 3, 5, 20])
            add("fitWeek", bars, rows);
    }

    // A restored server (new data_id) or an older database (rev back): everything again
    add("mustRestart", { rev: 40, data_id: "aaaa" }, 40, { rev: 41, data_id: "aaaa" });
    add("mustRestart", { rev: 40, data_id: "aaaa" }, 40, { rev: 52, data_id: "bbbb" });
    add("mustRestart", { rev: 40 }, 40, { rev: 41, data_id: "bbbb" });
    add("mustRestart", { rev: 40, data_id: "aaaa" }, 40, { rev: 12, data_id: "aaaa" });
    add("mustRestart", { rev: 40, data_id: "aaaa" }, 40, { rev: 12 });
    add("mustRestart", { rev: 40, data_id: "aaaa" }, 0, { rev: 52, data_id: "bbbb" });
    add("mergeChanges", { rev: 40, data: 4, items: {}, countdowns: {}, calendars: {}, data_id: "aaaa" }, { rev: 52, data_id: "bbbb", items: [], countdowns: [], calendars: [] }, [], []);

    // The local copy keeps only open records; one ticked off or deleted goes unless it waits to be sent
    const openOne = item("o1", "Otevřená", "2026-11-25T10:00:00+01:00");
    const doneOne = item("d1", "Hotová", "2026-11-23T10:00:00+01:00", { done_at: "2026-11-23T12:00:00Z" });
    const goneOne = item("g1", "Smazaná", "2026-11-23T10:00:00+01:00", { deleted_at: "2026-11-23T12:00:00Z" });
    const waitingDone = item("w1", "Čeká", "2026-11-23T10:00:00+01:00", { done_at: "2026-11-24T10:00:00Z" });
    add("mergeChanges", { rev: 5, data: 4, data_id: "aaaa", items: { o1: openOne, g1: goneOne, w1: waitingDone }, countdowns: { c9: { id: "c9", name: "Pryč", date: "2026-01-01", deleted_at: "2026-11-01T10:00:00Z" } }, calendars: {} },
        { rev: 8, data_id: "aaaa", items: [doneOne], countdowns: [{ id: "c1", name: "Jana", date: "2006-01-06", year_known: true, kind: "birthday", deleted_at: null }], calendars: [] }, [waitingDone], []);
    add("upgradeCache", { rev: 4, data: 4, data_id: "aaaa", items: {}, countdowns: {}, calendars: {} });
    // Whether a download brings anything to save
    add("brings", { rev: 5, data: 4, data_id: "aaaa" }, { rev: 5, data_id: "aaaa", items: [], countdowns: [], calendars: [] });
    add("brings", { rev: 5, data: 4, data_id: "aaaa" }, { rev: 6, data_id: "aaaa", items: [], countdowns: [], calendars: [] });
    add("brings", { rev: 5, data: 4, data_id: "aaaa" }, { rev: 5, data_id: "aaaa", items: [openOne], countdowns: [], calendars: [] });
    add("brings", { rev: 5, data: 3 }, { rev: 5, items: [], countdowns: [], calendars: [] });
    add("brings", { rev: 5, data: 4 }, { rev: 5, data_id: "aaaa", items: [], countdowns: [], calendars: [] });

    // A second change within the same second still gets a later stamp
    const justNow = item("s1", "Právě změněno", "2026-11-24T14:00:00+01:00", { updated_at: "2026-11-24T11:00:00Z" });
    const ahead = item("s2", "Už o vteřinu napřed", "2026-11-24T14:00:00+01:00", { updated_at: "2026-11-24T11:00:01Z" });
    add("stampAfter", "2026-11-20T10:00:00Z", NOW);
    add("stampAfter", "2026-11-24T11:00:00Z", NOW);
    add("stampAfter", "2026-11-24T11:00:03Z", NOW);
    add("stampAfter", "2026-11-24T12:00:00+01:00", NOW);
    add("stampAfter", null, NOW);
    add("stampAfter", "nesmysl", NOW);
    add("doneVersion", justNow, NOW);
    add("doneVersion", ahead, NOW);
    add("deletedVersion", justNow, NOW);
    add("editedItem", justNow, formOf({}, { title: "Znovu", day: "2026-11-24", minutes: 14 * 60, reminder: "none", notes: "" }), NOW);
    add("editedCountdown", { id: "x1", name: "J", date: "2026-12-24", updated_at: "2026-11-24T11:00:00Z" }, { name: "Ježíšek" }, NOW);

    // The local copy and the outbox
    add("upgradeCache", null);
    add("upgradeCache", { rev: 7, items: { a: ITEMS.a } });
    add("sinceOf", { rev: 7, data: 4 });
    add("sinceOf", { rev: 7, data: 3 });
    add("sinceOf", { rev: 7 });
    add("uploadBody", [{ id: "a" }], undefined);
    add("afterSent", [{ id: "a", updated_at: "1" }, { id: "b", updated_at: "2" }, { id: "c", updated_at: "3" }],
        [{ id: "a", updated_at: "1" }, { id: "b", updated_at: "1" }]);
    add("restart", [{ id: "a", title: "A" }], [{ id: "x", name: "X" }]);
    add("mergeChanges", { rev: 4, items: { a: ITEMS.a, b: ITEMS.b }, countdowns: {}, calendars: {}, data: 3 },
        { rev: 9, items: [{ id: "a", title: "ze serveru" }, { id: "n", title: "nová" }], countdowns: [{ id: "x1", name: "J" }],
          calendars: [{ id: "cal1", name: "Rozvrh" }] },
        [{ id: "a", title: "místní" }], []);
    add("applyLocal", { items: { a: ITEMS.a }, countdowns: {} }, [{ id: "a" }, { id: "b" }], ITEMS.c, undefined);
    add("applyLocal", { items: {}, countdowns: {} }, [], COUNTDOWNS.x1, "countdowns");
    add("forServer", ITEMS.b);

    // Countdowns
    for (const id of Object.keys(COUNTDOWNS)) {
        add("countdownForm", COUNTDOWNS[id]);
        add("nextCountdownDay", COUNTDOWNS[id], NOW);
    }
    add("countdownsToday", COUNTDOWNS, NOW);
    add("countdownFields", { name: " Jana ", day: "2006-01-06", birthday: true, yearKnown: true, reminders: true }, null);
    add("countdownFields", { name: "Petr", day: "2026-02-29", birthday: true, yearKnown: false, reminders: false }, null);
    add("countdownFields", { name: "Výročí", day: "2026-05-01", birthday: false, yearKnown: false, reminders: true },
        { reminders: [{ kind: "day", days_before: 7, at: "09:00" }] });
    add("countdownFields", { name: "", day: "2026-05-01", birthday: true, yearKnown: true, reminders: true }, null);
    add("countdownFields", { name: "Bez data", day: "", birthday: true, yearKnown: true, reminders: true }, null);
    add("editedCountdown", { ...COUNTDOWNS.x1, rev: 4, created_at: "2026-01-01T00:00:00Z" },
        { name: "Jana N.", date: "2006-01-07", year_known: true, kind: "birthday", reminders: [] }, NOW);

    // Background calendars
    add("calendarsToFetch", CALENDARS, { cal1: { events_rev: 5 }, cal2: { events_rev: 1 } });
    add("calendarsToFetch", CALENDARS, {});
    add("keptEvents", CALENDARS, { cal1: { events_rev: 5 }, cal3: { events_rev: 1 }, gone: { events_rev: 1 } });

    // Managing them
    const url = { id: "u", name: "Hokej", color: "#e08a3c", source: "url", url: "https://example.com/hokej.ics", hidden: false, position: 2,
                  palette: null, last_fetch_at: "2026-11-24T09:48:00Z", error_code: null, deleted_at: null };
    const MANAGED = {
        u: url,
        f: { ...url, id: "f", name: "Svátky", color: "#2FA39A", source: "file", url: null, hidden: true, position: 3, last_fetch_at: "2026-11-10T08:00:00Z" },
        w: { ...url, id: "w", name: "Rozvrh", color: "#7FA0C8", palette: 5, position: 1, error_code: "unreachable" },
        gone: { ...url, id: "gone", position: 0, deleted_at: "2026-11-01T00:00:00Z" }
    };
    for (const lang of ["cs", "en", "pl"]) {
        add("calendarRows", MANAGED, NOW, lang);
        add("calendarsShown", MANAGED, lang);
        add("calendarsShown", {}, lang);
        add("calendarColors", MANAGED.w, lang);
    }
    for (const at of ["2026-11-24T10:59:40Z", "2026-11-24T06:00:00Z", "2026-11-24T01:00:00Z", "2026-11-23T10:00:00Z", "2026-11-20T10:00:00Z", null])
        add("calendarRows", { u: { ...url, last_fetch_at: at } }, NOW, "cs");
    add("calendarRows", { u: { ...url, error_code: "something_new" } }, NOW, "en");
    add("movedCalendar", MANAGED, "f", 0);
    add("movedCalendar", MANAGED, "w", 1);
    add("movedCalendar", MANAGED, "w", -1);
    add("movedCalendar", MANAGED, "w", 0);
    add("freeColor", MANAGED);
    add("freeColor", {});
    for (const id of ["", "u", "f", "w"])
        add("calendarForm", MANAGED, id);
    add("calendarColors", null, "de");
    const typed = { id: "", fromFile: false, url: " https://example.com/a.ics ", name: " Rozvrh ", color: "#5C7FD6", palette: null, fileName: "" };
    for (const form of [typed, { ...typed, url: " " }, { ...typed, fromFile: true }, { ...typed, fromFile: true, fileName: "a.ics", name: "" }]) {
        add("calendarFormReady", form);
        add("newCalendarFields", form);
    }
    const edited = { id: "w", fromFile: false, url: url.url, name: "Rozvrh", color: "#7fa0c8", palette: 5, fileName: "" };
    for (const change of [{}, { name: " " }, { name: "Škola" }, { color: "#E08A3C", palette: null }, { url: "https://example.com/novy.ics" }])
        add("calendarChanges", { ...edited, ...change }, MANAGED.w);
    for (const [status, code] of [[0, ""], [422, "invalid_color"], [409, "name_taken"], [422, "not_ical"], [404, "not_found"], [500, ""]])
        add("calendarProblem", { status, text: status === 500 ? "oops" : "", code }, "cs");
    add("problemCode", '{"detail":"x","code":"name_taken"}');
    add("problemCode", "<html>");
    add("calendarNameOf", "BEGIN:VCALENDAR\r\nX-WR-CALNAME;VALUE=TEXT:Rozvrh\\, zimní\r\n  semestr\r\nEND:VCALENDAR\r\n", "a.ics");
    add("calendarNameOf", "BEGIN:VCALENDAR\nEND:VCALENDAR\n", "Státní svátky.ICS");

    for (const width of [400, 270, 262, 200, 100, 0])
        add("fitTabs", width, 240, 18, 8, 20, 14);
    add("fitTabs", 100, 0, 18, 8, 20, 14);
    for (const card of [300, 413, 414, 560, 905])
        for (const content of [199.2, 700])
            add("sheetHeight", content, card, 18);
    for (const card of [180, 300, 414, 660])
        add("dayHeight", card, 18);

    // Ticked off and not gone yet: the row stays where it was, the next occurrence beside it
    const daily = item("r", "Cvičení", "2026-11-24T18:00:00+01:00", { rrule: "FREQ=DAILY", notes: "doma" });
    const moved = { ...daily, start: "2026-11-25T18:00:00+01:00", updated_at: "2026-11-24T11:00:00Z" };
    const doneB = { ...ITEMS.b, done_at: "2026-11-24T11:00:00Z", updated_at: "2026-11-24T11:00:00Z" };
    const ticks = [{ key: "b", before: ITEMS.b, after: doneB }, { key: "r@2026-11-24", before: daily, after: moved }];
    const again = [...ticks, { key: "r@2026-11-25", before: moved, after: { ...moved, start: "2026-11-26T18:00:00+01:00" } }];
    const tickedItems = { ...ITEMS, b: doneB, r: moved };
    for (const lang of ["cs", "en"]) {
        add("listRows", tickedItems, CALENDARS, EVENTS, NOW, lang, "all", "week", ticks);
        add("listRows", { ...ITEMS, r: daily }, CALENDARS, EVENTS, NOW, lang, "short", "none", ticks);
        add("dayRows", tickedItems, CALENDARS, EVENTS, "2026-11-24", NOW, lang, "all", ticks);
        add("dayRows", { ...ITEMS, r: daily }, CALENDARS, EVENTS, "2026-11-24", NOW, lang, "none", ticks);
    }
    add("groupCounts", [{ group: "today", stripe: "", done: true }, { group: "today", stripe: "", done: false }]);
    for (const [one, day] of [[ITEMS.b], [daily], [daily, "2026-11-27"], [{ ...daily, start: null }]])
        add("rowKey", one, ...(day ? [day] : []));
    add("tickOff", ticks.slice(0, 1), daily, moved);
    for (const key of ["b", "r@2026-11-24", "r@2026-11-25", "x"])
        add("tickBack", again, key);

    // The motion of ticking off: the picture, one box, the waiting and the leaving
    for (const t of [0, 30, 60, 110, 165, 200, 290, 329, 330, 331, 340, 370, 400, 450, 510, 550, 650, 790, 800, 5000])
        add("tickFrame", t);
    for (const [t, from] of [[0, 800], [50, 800], [100, 800], [199, 800], [200, 800], [0, 150], [100, 150], [60, 330], [60, 400]])
        add("untickFrame", t, from);
    for (const k of [0, 0.2, 0.5, 1])
        add("quietTickFrame", k);
    const box = (done, kind = "", at = 0, from = 0) => ({ done, kind, at, from });
    for (const still of [false, true]) {
        for (const [one, now] of [[box(false), 1000], [box(true), 1000], [box(true, "tick", 900), 1000], [box(true, "tick", 100), 5000], [box(false, "untick", 950, 800), 1000]])
            add("boxTap", one, now, still);
        add("boxFollow", box(true, "tick", 900), true, 1000, still);
        add("boxFollow", box(true, "tick", 900), false, 1000, still);
    }
    for (const [one, now] of [[box(false), 50], [box(true), 50], [box(true, "tick", 100), 440], [box(true, "tick", 100), 900], [box(false, "untick", 100, 800), 150],
                              [box(false, "untick", 100, 800), 300], [box(true, "quiet", 100), 190], [box(false, "quiet", 100), 160], [box(false, "quiet", 100), 290]]) {
        add("boxFrame", one, now);
        add("boxMoves", one, now);
    }
    const empty = { rows: {}, due: 0 };
    const waits = { rows: { a: { was: 1, reset: 1000 }, b: { was: 0.4, reset: 3000 } }, due: 8330 };
    for (const still of [false, true]) {
        add("waitTicked", empty, "a", 1000, still);
        add("waitTicked", waits, "c", 4000, still);
        add("waitTicked", waits, "a", 3100, still);
    }
    add("waitBack", waits, ["a"]);
    add("waitBack", waits, ["a", "b"]);
    for (const now of [3000, 3050, 3460, 4330, 4331, 4400, 6000, 7329, 7330, 8329, 8330, 9000]) {
        add("waitLeft", waits, "b", now);
        add("waitLeftBySeconds", waits, "b", now);
        add("waitNextSecond", waits, now);
        add("waitBeat", waits, now);
    }
    add("waitLeft", waits, "x", 3000);
    add("waitBeat", empty, 0);
    const line = (key) => key.startsWith("group:") ? { key, heading: key.slice(6), row: null } : { key, heading: "", row: {} };
    const grouped = ["group:overdue", "a", "b", "group:today", "c", "d", "group:week", "group:later", "e"].map(line);
    for (const keys of [[], ["b"], ["a", "b"], ["a", "c", "d", "e"], ["x"], ["e"]])
        add("leavingPlaces", grouped, keys);
    for (const [t, i] of [[0, 0], [130, 0], [130, 2], [260, 0], [300, 1], [500, 1]]) {
        add("rowAway", t, i);
        add("gapShut", t, i);
    }
    for (const rows of [0, 1, 4])
        add("leavingLength", rows);

    // The logo as the sync button: its picture through every kind of run, and the button itself
    const logoRun = (kind, answer = -1, problem = false, was = false) => ({ kind, was, answer, problem });
    for (const [run, times] of [
        [logoRun("rest"), [0]], [logoRun("rest", -1, true), [0]], [logoRun("cross", 0, true), [100, 340]], [logoRun("cross", 0, false, true), [100]],
        [logoRun("tap", -1, false, true), [0, 100, 700, 1500, 2000, 2180, 4000]],
        [logoRun("tap", 2100), [2100, 2160, 2400, 3000, 3500, 3800]],
        [logoRun("tap", 2600, true), [2600, 2700, 3300, 4100, 4300, 4540]],
        [logoRun("quiet", 1500, true), [100, 1200, 2000, 3000, 3200]],
        [logoRun("still", 400), [100, 500]], [logoRun("still", 400, true, true), [100, 500]]
    ])
        for (const t of times)
            add("logoFrame", run, t);
    const syncIs = (busy, finished, problem = false) => ({ configured: true, busy, finished, problem });
    const button = (run, at, more = {}) => ({ run, at, before: 1, problem: false, since: -1, ...more });
    const rest = button(null, 0, { before: 0 });
    for (const still of [false, true]) {
        add("logoTap", { ...rest, problem: true }, 1, 50, still);
        add("logoTap", button(logoRun("quiet"), 0), 1, 50, still);
        for (const [logo, sync, now] of [
            [button(logoRun("tap"), 0), syncIs(true, 1), 3000], [button(logoRun("tap"), 0), syncIs(false, 2), 2000],
            [button(logoRun("tap"), 0), syncIs(false, 2), 2110], [button(logoRun("tap"), 0), syncIs(false, 2, true), 5000],
            [button(logoRun("tap", 2100, true), 0), syncIs(false, 2, true), 9000], [button(logoRun("still"), 0), syncIs(false, 2), 300],
            [button(logoRun("still", 300), 0), syncIs(false, 2), 1539], [button(logoRun("still", 300), 0), syncIs(false, 2), 1540],
            [rest, syncIs(true, 1), 100], [{ ...rest, since: 100 }, syncIs(true, 1), 900], [{ ...rest, since: 100 }, syncIs(true, 1), 1100],
            [{ ...rest, since: 100 }, syncIs(false, 2), 900], [button(logoRun("quiet"), 0), syncIs(false, 2), 1008],
            [rest, syncIs(false, 2, true), 100], [{ ...rest, problem: true }, syncIs(false, 2), 100], [rest, syncIs(false, 1), 100],
            [button(logoRun("tap"), 0), { configured: false, busy: false, finished: 1, problem: false }, 100]
        ])
            add("logoNext", logo, sync, now, still);
    }
    for (const [before, after] of [["", ""], ["", "abc"], ["abc", ""], ["abcde", "bcde"], ["abcde", "acde"], ["abcde", "bcdae"], ["abcde", "bcdea"],
                                   ["abcde", "eabcd"], ["abcde", "axbcye"], ["abcde", "edcba"], ["abcdef", "cxaf"], ["ab", "ba"], ["abc", "bca"], ["aba", "ab"], ["ab", "aab"]])
        add("listChanges", [...before], [...after]);
    for (const logo of [rest, { ...rest, since: 100 }, button(logoRun("tap"), 0), button(logoRun("still"), 0), button(logoRun("still", 300), 50),
                        button(logoRun("still", 300, true), 50)]) {
        add("logoWake", logo);
        add("logoTells", logo);
    }
    return list;
}

// Turns {"$date"} into Dates of logic.js's realm
function revive(value, L) {
    if (value === null || typeof value !== "object")
        return value;
    if (value.$date)
        return new Date(value.$date);
    if (Array.isArray(value))
        return value.map((v) => revive(v, L));
    const out = {};
    for (const key in value)
        out[key] = revive(value[key], L);
    return out;
}

// Like JSON.stringify: Dates become ISO strings in UTC, Infinity null, undefined keys gone
export function compute(L, c) {
    const args = c.args.map((a) => revive(a, L));
    const value = L[c.fn](...args);
    return value === undefined ? null : JSON.parse(JSON.stringify(value));
}

export function build() {
    const L = loadLogic();
    return { zone: "Europe/Prague", cases: cases().map((c) => ({ fn: c.fn, args: c.args, result: compute(L, c) })) };
}

if (import.meta.url === `file://${process.argv[1]}`)
    {
    const data = build();
    process.stdout.write('{"zone":' + JSON.stringify(data.zone) + ',"cases":[\n'
        + data.cases.map((c) => JSON.stringify(c)).join(",\n") + "\n]}\n");
}
