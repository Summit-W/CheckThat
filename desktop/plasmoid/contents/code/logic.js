.pragma library
// Everything the widget computes, without QML: texts in every language, date
// labels and groups, the new item built from the quick-add field, and the local
// copy with its outbox. tests/logic.test.mjs runs this file under Node.

// ── texts (generated from shared/i18n by shared/i18n/generate.mjs – edit the .json files) ──

// [code, name], in the order the language pickers show them
var LANGUAGES = [["cs","Čeština"],["en","English"]];
var TEXTS = {
    en: {
        title: "Tasks",
        add_placeholder: "Add a task…",
        date: "Date",
        time: "Time",
        reminder: "Reminder",
        reminder_needs_date: "Reminder – pick a date first",
        needs_date: "pick a date first",
        refresh: "Refresh",
        more: "More options",
        updated: "Refresh · updated {time}",
        today: "Today",
        tomorrow: "Tomorrow",
        next_monday: "Next Monday",
        no_date: "No date",
        no_time: "No time",
        other_time: "Other time",
        ok: "OK",
        clear: "Clear",
        add_hint: "Enter adds the task · Esc cancels",
        yesterday: "Yesterday",
        empty: "No open tasks",
        nothing_soon: "Nothing today or tomorrow",
        offline: "Can't reach the server",
        waiting: "waiting to be sent: {n}",
        error: "The server answered with an error: {error}",
        refused: "The server refused the task: {title}",
        not_configured: "The widget doesn't know your server yet",
        not_configured_help: "Fill in the server address and the token in the widget's settings.",
        configure: "Configure…",
        mark_done: "Mark as done",
        until: "until {when}",
        group_overdue: "Overdue",
        group_today: "Today",
        group_tomorrow: "Tomorrow",
        group_week: "Next 7 days",
        group_later: "Later",
        group_nodate: "No date",
        reminder_none: "No reminder",
        reminder_at: "At start",
        reminder_minutes: "{n} min before",
        reminder_hour: "1 h before",
        reminder_day: "1 day before",
        reminder_day0: "On the day at 9:00",
        reminder_day1: "Day before at 9:00",
        reminder_day2: "2 days before at 9:00",
        title_countdowns: "Countdowns",
        add_countdown_placeholder: "Add a countdown…",
        countdowns_empty: "No countdowns",
        add_countdown: "Add a countdown",
        edit_countdown: "Edit countdown",
        edit_task: "Edit task",
        name: "Title",
        birthday: "Birthday",
        year_known: "Year known",
        give_year: "Include the year",
        reminders: "Reminders",
        countdown_reminders: "3 days before and on the day",
        countdown_hint: "Enter adds · Esc cancels",
        pick_date: "Pick a date",
        will_be: "turns {n}",
        every_year: "every year",
        days_0: "today",
        days: {"one":"day","other":"days"},
        repeat: "Repeat",
        repeat_shown: "{rule} (view only)",
        repeat_never: "Never",
        repeat_DAILY: "Daily",
        repeat_WEEKLY: "Weekly",
        repeat_MONTHLY: "Monthly",
        repeat_YEARLY: "Yearly",
        repeat_every_DAILY: {"one":"Every {n} day","other":"Every {n} days"},
        repeat_every_WEEKLY: {"one":"Every {n} week","other":"Every {n} weeks"},
        repeat_every_MONTHLY: {"one":"Every {n} month","other":"Every {n} months"},
        repeat_every_YEARLY: {"one":"Every {n} year","other":"Every {n} years"},
        repeat_custom: "Custom",
        notes: "Description",
        delete: "Delete",
        cancel: "Cancel",
        save: "Save",
        reminder_other: "Other (from TickTick)",
        untitled: "untitled",
        all_day: "all day",
        read_only: "{calendar} · read-only",
        hide_calendar: "Hide calendar {name}",
        hide_failed: "Couldn't hide the calendar: {error}",
        close: "Close",
        settings: "Settings",
        server: "Server",
        server_url: "Server address",
        server_url_tooltip: "The CheckThat server, e.g. http://server:16384",
        token: "Device token",
        token_help: "Create one on the server: checkthat token create <device name>",
        look: "Look",
        language: "Language",
        language_system: "System language",
        background: "Background calendars",
        background_help: "Events of background calendars between the tasks (today and the next 7 days)",
        show_background: "Show background calendars",
        opacity: "Card opacity (%)",
        in_corner: "On the desktop",
        in_corner_text: "Top right, also after a screen change",
        size: "Size",
        start_at_login: "Start when I sign in",
        quit: "Quit",
        version: "Version {version}",
        custom_time: "Other time",
        form_label: "{label}:",
        plasma_description: "Open tasks from your CheckThat server",
        weekdays: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],
        weekdays_long: ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],
        months: ["January","February","March","April","May","June","July","August","September","October","November","December"],
        months_of: ["January","February","March","April","May","June","July","August","September","October","November","December"],
        months_short: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{weekday} {d} {monthOf}",
        fmt_month_title: "{month} {y}",
        plural: "one"
    },
    cs: {
        title: "Úkoly",
        add_placeholder: "Přidat úkol…",
        date: "Datum",
        time: "Čas",
        reminder: "Připomínka",
        reminder_needs_date: "Připomínka – nejdřív vyber datum",
        needs_date: "nejdřív datum",
        refresh: "Obnovit",
        more: "Další možnosti",
        updated: "Obnovit · aktualizováno {time}",
        today: "Dnes",
        tomorrow: "Zítra",
        next_monday: "Příští pondělí",
        no_date: "Bez data",
        no_time: "Bez času",
        other_time: "Jiný čas",
        ok: "OK",
        clear: "Zrušit",
        add_hint: "Enter přidá úkol · Esc zruší",
        yesterday: "Včera",
        empty: "Žádné otevřené položky",
        nothing_soon: "Na dnes ani zítra nic",
        offline: "Bez spojení se serverem",
        waiting: "čeká na odeslání: {n}",
        error: "Server odpověděl chybou: {error}",
        refused: "Server položku nepřijal: {title}",
        not_configured: "Widget ještě nezná server",
        not_configured_help: "Doplň adresu serveru a token v nastavení widgetu.",
        configure: "Nastavit…",
        mark_done: "Označit jako hotové",
        until: "do {when}",
        group_overdue: "Prošlé",
        group_today: "Dnes",
        group_tomorrow: "Zítra",
        group_week: "Příštích 7 dní",
        group_later: "Později",
        group_nodate: "Bez data",
        reminder_none: "Bez připomínky",
        reminder_at: "V čas",
        reminder_minutes: "{n} min předem",
        reminder_hour: "1 h předem",
        reminder_day: "1 den předem",
        reminder_day0: "V den v 9:00",
        reminder_day1: "Den předem v 9:00",
        reminder_day2: "2 dny předem v 9:00",
        title_countdowns: "Odpočty",
        add_countdown_placeholder: "Přidat odpočet…",
        countdowns_empty: "Žádné odpočty",
        add_countdown: "Přidat odpočet",
        edit_countdown: "Upravit odpočet",
        edit_task: "Upravit úkol",
        name: "Název",
        birthday: "Narozeniny",
        year_known: "Známý rok",
        give_year: "Uvést rok",
        reminders: "Připomínky",
        countdown_reminders: "3 dny předem a v den",
        countdown_hint: "Enter přidá · Esc zruší",
        pick_date: "Vyber datum",
        will_be: "bude {n}",
        every_year: "každý rok",
        days_0: "dnes",
        days: {"one":"den","few":"dny","other":"dní"},
        repeat: "Opakování",
        repeat_shown: "{rule} (jen zobrazené)",
        repeat_never: "Nikdy",
        repeat_DAILY: "Denně",
        repeat_WEEKLY: "Týdně",
        repeat_MONTHLY: "Měsíčně",
        repeat_YEARLY: "Ročně",
        repeat_every_DAILY: "Každý {n}. den",
        repeat_every_WEEKLY: "Každý {n}. týden",
        repeat_every_MONTHLY: "Každý {n}. měsíc",
        repeat_every_YEARLY: "Každý {n}. rok",
        repeat_custom: "Vlastní",
        notes: "Popisek",
        delete: "Smazat",
        cancel: "Zrušit",
        save: "Uložit",
        reminder_other: "Jiná (z TickTicku)",
        untitled: "bez názvu",
        all_day: "celý den",
        read_only: "{calendar} · jen pro čtení",
        hide_calendar: "Skrýt kalendář {name}",
        hide_failed: "Kalendář se nepodařilo skrýt: {error}",
        close: "Zavřít",
        settings: "Nastavení",
        server: "Server",
        server_url: "Adresa serveru",
        server_url_tooltip: "Server CheckThat, např. http://server:16384",
        token: "Token zařízení",
        token_help: "Token vytvoříš na serveru: checkthat token create <název zařízení>",
        look: "Vzhled",
        language: "Jazyk",
        language_system: "Podle systému",
        background: "Podkladové kalendáře",
        background_help: "Události podkladových kalendářů mezi úkoly (dnes a příštích 7 dní)",
        show_background: "Zobrazovat podkladové kalendáře",
        opacity: "Krytí karty (%)",
        in_corner: "Na ploše",
        in_corner_text: "Vpravo nahoře, i po změně obrazovky",
        size: "Velikost",
        start_at_login: "Spouštět po přihlášení",
        quit: "Ukončit",
        version: "Verze {version}",
        custom_time: "Jiný čas",
        form_label: "{label}:",
        plasma_description: "Otevřené úkoly z tvého CheckThat serveru",
        weekdays: ["po","út","st","čt","pá","so","ne"],
        weekdays_long: ["pondělí","úterý","středa","čtvrtek","pátek","sobota","neděle"],
        months: ["leden","únor","březen","duben","květen","červen","červenec","srpen","září","říjen","listopad","prosinec"],
        months_of: ["ledna","února","března","dubna","května","června","července","srpna","září","října","listopadu","prosince"],
        months_short: ["led","úno","bře","dub","kvě","čvn","čvc","srp","zář","říj","lis","pro"],
        fmt_date: "{d}. {m}.",
        fmt_date_year: "{d}. {m}. {y}",
        fmt_long_date: "{weekday} {d}. {monthOf}",
        fmt_month_title: "{month} {y}",
        plural: "cs"
    }
};
// ── end of the generated texts ──
var GROUPS = ["overdue", "today", "tomorrow", "week", "later", "nodate"];
// key → minutes before the start
var TIMED_REMINDERS = [["none", null], ["at", 0], ["5", 5], ["15", 15], ["30", 30], ["60", 60], ["1440", 1440]];
// key → days before, always at 9:00
var DAY_REMINDERS = [["none", null], ["day0", 0], ["day1", 1], ["day2", 2]];
var COMMON_TIMES = [8 * 60, 9 * 60, 10 * 60, 12 * 60, 14 * 60, 16 * 60, 18 * 60, 20 * 60];

// ── texts ──────────────────────────────────────────────────────

// The computer's time zone name (e.g. "Europe/Prague") where the JavaScript engine
// knows it; empty otherwise, and the server then uses its own (TZ).
function systemZone() {
    try {
        var zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        return zone && zone !== "Etc/Unknown" ? String(zone) : "";
    } catch (e) {
        return "";
    }
}

// The language the widget speaks: the one picked in its settings, else the system's
// ("de_DE.UTF-8", "sr-Latn-RS", "nb"…), else English
function language(configured, localeName) {
    if (configured && TEXTS[configured])
        return configured;
    var code = String(localeName || "").toLowerCase().split(/[-_.@]/)[0];
    if (code === "no" || code === "nn")
        code = "nb";
    return TEXTS[code] ? code : "en";
}

// The CLDR plural category of a whole number (the same rules as shared/i18n/rules.mjs)
function pluralCategory(rule, n) {
    n = Math.abs(Math.round(Number(n) || 0));
    var n10 = n % 10, n100 = n % 100;
    var teen = n100 >= 12 && n100 <= 14;
    switch (rule) {
    case "fr": return n === 0 || n === 1 ? "one" : "other";
    case "cs": return n === 1 ? "one" : n >= 2 && n <= 4 ? "few" : "other";
    case "pl": return n === 1 ? "one" : n10 >= 2 && n10 <= 4 && !teen ? "few" : "many";
    case "ru": return n10 === 1 && n100 !== 11 ? "one" : n10 >= 2 && n10 <= 4 && !teen ? "few" : "many";
    case "hr": return n10 === 1 && n100 !== 11 ? "one" : n10 >= 2 && n10 <= 4 && !teen ? "few" : "other";
    case "sl": return n100 === 1 ? "one" : n100 === 2 ? "two" : n100 === 3 || n100 === 4 ? "few" : "other";
    case "lt": return n100 >= 11 && n100 <= 19 ? "other" : n10 === 1 ? "one" : n10 >= 2 ? "few" : "other";
    case "lv": return n10 === 0 || (n100 >= 11 && n100 <= 19) ? "zero" : n10 === 1 ? "one" : "other";
    case "ro": return n === 1 ? "one" : n === 0 || (n100 >= 1 && n100 <= 19) ? "few" : "other";
    case "mk": return n10 === 1 && n100 !== 11 ? "one" : "other";
    case "ga": return n === 1 ? "one" : n === 2 ? "two" : n >= 3 && n <= 6 ? "few" : n >= 7 && n <= 10 ? "many" : "other";
    default: return n === 1 ? "one" : "other";
    }
}

// A text in the language, {name} filled in; plural forms are chosen by {n} (or by count)
function t(lang, key, values, count) {
    var texts = TEXTS[lang] || TEXTS.en;
    var text = texts[key];
    if (text === undefined)
        text = TEXTS.en[key];
    if (text && typeof text === "object" && !(text instanceof Array)) {
        var n = count !== undefined ? count : values ? values.n : 0;
        text = text[pluralCategory(texts.plural, n)] || text.other;
    }
    if (values)
        for (var name in values)
            text = text.split("{" + name + "}").join(String(values[name]));
    return text;
}

// A date by the language's pattern: {d} day, {m} month number, {mon} short month name,
// {month} its name, {monthOf} its name in a date, {y} year, {weekday}, {wd} short weekday
function formatDate(pattern, date, lang) {
    var texts = TEXTS[lang] || TEXTS.en;
    var weekday = (date.getDay() + 6) % 7;
    var values = {
        d: date.getDate(), m: date.getMonth() + 1, y: date.getFullYear(),
        mon: texts.months_short[date.getMonth()], month: texts.months[date.getMonth()],
        monthOf: texts.months_of[date.getMonth()],
        weekday: texts.weekdays_long[weekday], wd: texts.weekdays[weekday]
    };
    return pattern.replace(/\{(\w+)\}/g, function (all, name) {
        return values[name] !== undefined ? String(values[name]) : all;
    });
}

function capitalized(text) {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

// ── dates (all in the computer's own time zone) ────────────────

function pad(n) {
    return (n < 10 ? "0" : "") + n;
}

function isoDay(date) {
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
}

function parseDay(iso) {
    var p = iso.split("-");
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
}

function addDays(date, days) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function midnight(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function dayDiff(a, b) {
    return Math.round((midnight(a) - midnight(b)) / 86400000);
}

function clockText(minutes) {
    return Math.floor(minutes / 60) + ":" + pad(minutes % 60);
}

function clockOf(date) {
    return clockText(date.getHours() * 60 + date.getMinutes());
}

// 'st 25. 11.' / 'Wed 25 Nov'
function dateLabel(date, lang) {
    return t(lang, "weekdays")[(date.getDay() + 6) % 7] + " " + shortDate(date, lang);
}

// A local time with its offset, as the server wants it: 2026-11-27T14:00:00+01:00
function localIso(date) {
    var offset = -date.getTimezoneOffset();
    var sign = offset >= 0 ? "+" : "-";
    offset = Math.abs(offset);
    return isoDay(date) + "T" + pad(date.getHours()) + ":" + pad(date.getMinutes()) + ":" + pad(date.getSeconds())
        + sign + pad(Math.floor(offset / 60)) + ":" + pad(offset % 60);
}

function nowIso(now) {
    return now.toISOString().replace(/\.\d+Z$/, "Z");
}

// When a record changes again: always later than its last change, a second later
// when that was within this second. Stamps have whole seconds, and two versions
// with the same updated_at would be taken for one (afterSent, the server).
function stampAfter(previous, now) {
    var stamp = nowIso(now);
    var last = previous ? Date.parse(previous) : NaN;
    return !isNaN(last) && last >= Date.parse(stamp) ? nowIso(new Date(last + 1000)) : stamp;
}

// ── items ──────────────────────────────────────────────────────

function moments(item) {
    if (!item.start)
        return null;
    var allDay = !!item.all_day;
    return {
        allDay: allDay,
        start: allDay ? parseDay(item.start) : new Date(item.start),
        end: item.end ? (allDay ? parseDay(item.end) : new Date(item.end)) : null
    };
}

// The moment an item is filed under: its start, or its end once it has begun
function whenOf(item, now) {
    var m = moments(item);
    if (!m)
        return null;
    return m.end && m.start <= now ? m.end : m.start;
}

// The short date on the right of a row, as TickTick shows it:
// '24. 11.' (red), '16:00' (today), 'Zítra 10:00', 'po 14:00', '18. 12. 9:00', '27. 12. – 30. 12.'
function shortDate(date, lang) {
    return formatDate(t(lang, "fmt_date"), date, lang);
}

function shortPoint(when, now, allDay, lang) {
    var diff = dayDiff(when, now);
    var clock = allDay ? "" : clockOf(when);
    var withClock = function (text) { return clock ? text + " " + clock : text; };
    if (diff === -1)
        return { text: t(lang, "yesterday"), tone: "overdue" };
    if (diff < 0)
        return { text: shortDate(when, lang), tone: "overdue" };
    if (diff === 0)
        return { text: clock || t(lang, "today"), tone: "today" };
    if (diff === 1)
        return { text: withClock(t(lang, "tomorrow")), tone: "" };
    if (diff < 7) {
        // 'po 14:00' for a time; a day alone needs its date: 'st 2. 12.'
        var weekday = t(lang, "weekdays")[(when.getDay() + 6) % 7];
        return { text: clock ? weekday + " " + clock : weekday + " " + shortDate(when, lang), tone: "" };
    }
    return { text: withClock(shortDate(when, lang)), tone: "" };
}

function shortLabel(item, now, lang) {
    var m = moments(item);
    if (!m)
        return { text: "", tone: "" };
    if (m.end && isoDay(m.end) !== isoDay(m.start)) {
        if (now < m.start) {
            var first = shortPoint(m.start, now, true, lang);
            return { text: first.text + " – " + shortPoint(m.end, now, true, lang).text, tone: first.tone };
        }
        // Under way: until when ('do 30. 12.'; 'do Zítra' wouldn't read right)
        var last = shortPoint(m.end, now, m.allDay, lang);
        if (last.tone === "overdue")
            return last;
        var endText = shortDate(m.end, lang) + (m.allDay ? "" : " " + clockOf(m.end));
        return { text: t(lang, "until", { when: endText }), tone: last.tone };
    }
    return shortPoint(whenOf(item, now), now, m.allDay, lang);
}

function groupOf(item, now) {
    var when = whenOf(item, now);
    if (!when)
        return "nodate";
    var diff = dayDiff(when, now);
    return diff < 0 ? "overdue" : diff === 0 ? "today" : diff === 1 ? "tomorrow" : diff < 8 ? "week" : "later";
}

function isOpen(item) {
    return !item.done_at && !item.deleted_at;
}

// The rows of the list, in order: [{taskId, title, date, tone, note, group, stripe}]
// (stripe: the colour of a background event's calendar, "" for the user's own items)
function openTasks(items, now, lang) {
    var rows = [];
    for (var id in items) {
        var item = items[id];
        if (!isOpen(item))
            continue;
        var label = shortLabel(item, now, lang);
        var when = whenOf(item, now);
        rows.push({
            taskId: item.id,
            title: item.title,
            date: label.text,
            tone: label.tone,
            note: String(item.notes || "").split("\n")[0].trim(),
            group: groupOf(item, now),
            order: when ? when.getTime() : Infinity,
            stripe: ""
        });
    }
    return sortRows(rows);
}

function sortRows(rows) {
    rows.sort(function (a, b) {
        return GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group)
            || (a.order === b.order ? 0 : a.order < b.order ? -1 : 1)
            || a.title.localeCompare(b.title);
    });
    return rows;
}

// The list: the open items and, when shown, the background events still to come
function listRows(items, calendars, events, now, lang, showBackground) {
    var rows = openTasks(items, now, lang);
    return showBackground ? sortRows(rows.concat(backgroundRows(calendars, events, now, lang))) : rows;
}

// For the tooltip: 'Prošlé 1 · Dnes 2'
function summary(counts, lang) {
    var parts = [];
    for (var i = 0; i < 3; i++)
        if (counts[GROUPS[i]])
            parts.push(t(lang, "group_" + GROUPS[i]) + " " + counts[GROUPS[i]]);
    if (parts.length)
        return parts.join(" · ");
    return t(lang, counts.week + counts.later + counts.nodate ? "nothing_soon" : "empty");
}

// What the list shows: a collapsed group keeps only an empty stand-in row, so its heading stays
function visibleRows(rows, collapsed) {
    var shown = [];
    var standIn = {};
    for (var i = 0; i < rows.length; i++) {
        var row = rows[i];
        if (collapsed && collapsed[row.group]) {
            if (!standIn[row.group]) {
                standIn[row.group] = true;
                shown.push({ taskId: "", title: "", date: "", tone: "", note: "", group: row.group, stripe: "",
                             placeholder: true });
            }
            continue;
        }
        shown.push({ taskId: row.taskId, title: row.title, date: row.date, tone: row.tone, note: row.note,
                     group: row.group, stripe: row.stripe || "", placeholder: false });
    }
    return shown;
}

// The user's own items per group (background events don't count: not in the badge, not in the headings)
function groupCounts(rows) {
    var counts = { overdue: 0, today: 0, tomorrow: 0, week: 0, later: 0, nodate: 0 };
    for (var i = 0; i < rows.length; i++)
        if (!rows[i].stripe)
            counts[rows[i].group] += 1;
    return counts;
}

// ── the quick-add field ────────────────────────────────────────

function quickDays(today) {
    var nextMonday = addDays(today, 7 - (today.getDay() + 6) % 7);
    return [
        { key: "today", day: isoDay(today) },
        { key: "tomorrow", day: isoDay(addDays(today, 1)) },
        { key: "next_monday", day: isoDay(nextMonday) },
        { key: "no_date", day: "" }
    ];
}

function commonTimes() {
    return COMMON_TIMES.slice();
}

function reminderOptions(hasTime) {
    return (hasTime ? TIMED_REMINDERS : DAY_REMINDERS).map(function (option) { return option[0]; });
}

function validReminder(key, hasTime) {
    return reminderOptions(hasTime).indexOf(key) >= 0;
}

function reminderLabel(key, lang) {
    var named = { none: "reminder_none", at: "reminder_at", "60": "reminder_hour", "1440": "reminder_day",
                  day0: "reminder_day0", day1: "reminder_day1", day2: "reminder_day2", other: "reminder_other" };
    return named[key] ? t(lang, named[key]) : t(lang, "reminder_minutes", { n: key });
}

function pickedLabel(day, minutes, today, lang) {
    if (!day)
        return "";
    var label = dayLabel(day, today, lang);
    return minutes >= 0 ? label + " " + clockText(minutes) : label;
}

function dayLabel(day, today, lang) {
    var date = parseDay(day);
    var diff = dayDiff(date, today);
    if (diff === 0)
        return t(lang, "today");
    if (diff === 1)
        return t(lang, "tomorrow");
    return dateLabel(date, lang);
}

// "14", "14:30", "1430", "9.05" → minutes after midnight, or -1
function parseClock(text) {
    var match = String(text).trim().match(/^(\d{1,2})(?:[:.,\s]?(\d{2}))?$/);
    if (!match)
        return -1;
    var hours = Number(match[1]), minutes = match[2] ? Number(match[2]) : 0;
    return hours < 24 && minutes < 60 ? hours * 60 + minutes : -1;
}

// A time picked without a day: the next time it comes, today or tomorrow
function dayForClock(minutes, now) {
    var nowMinutes = now.getHours() * 60 + now.getMinutes();
    return isoDay(minutes > nowMinutes ? now : addDays(now, 1));
}

// The new item's fields: title, start, all_day, tz, reminders
function buildFields(title, day, minutes, reminder, zone) {
    var fields = { title: String(title).trim(), start: null, all_day: false, tz: zone || systemZone(), reminders: [] };
    if (!day)
        return fields;
    if (minutes < 0) {
        fields.start = day;
        fields.all_day = true;
        for (var i = 0; i < DAY_REMINDERS.length; i++)
            if (DAY_REMINDERS[i][0] === reminder && DAY_REMINDERS[i][1] !== null)
                fields.reminders = [{ kind: "day", days_before: DAY_REMINDERS[i][1], at: "09:00" }];
        return fields;
    }
    var date = parseDay(day);
    fields.start = localIso(new Date(date.getFullYear(), date.getMonth(), date.getDate(), Math.floor(minutes / 60), minutes % 60));
    for (var j = 0; j < TIMED_REMINDERS.length; j++)
        if (TIMED_REMINDERS[j][0] === reminder && TIMED_REMINDERS[j][1] !== null)
            fields.reminders = [{ kind: "before", minutes: TIMED_REMINDERS[j][1] }];
    return fields;
}

// ── the local copy and the outbox ──────────────────────────────

function uuid() {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
        var r = Math.random() * 16 | 0;
        return (c === "x" ? r : (r & 0x3 | 0x8)).toString(16);
    });
}

function newItem(fields, now) {
    var stamp = nowIso(now);
    var item = { id: uuid(), title: "", notes: "", start: null, end: null, all_day: false, tz: systemZone(),
                 rrule: null, reminders: [], done_at: null, created_at: stamp, updated_at: stamp, deleted_at: null };
    for (var key in fields)
        item[key] = fields[key];
    return item;
}

// Ticking off: a repeating item moves on to its next occurrence (as in TickTick and the
// Android app), only the last one closes it; anything else is done.
function doneVersion(item, now) {
    var done = {};
    for (var key in item)
        if (key !== "rev")
            done[key] = item[key];
    var next = nextOccurrence(item);
    if (next) {
        done.start = next.start;
        done.end = next.end;
        done.rrule = next.rrule;
        done.done_at = null;
        done.updated_at = stampAfter(item.updated_at, now);
        return done;
    }
    done.done_at = done.updated_at = stampAfter(item.updated_at, now);
    return done;
}

// ── repeating items (iCalendar RRULE), the same rules as android/…/logic/Repeat.kt ──

var DAY_CODES = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];

function ruleParts(text) {
    return String(text).replace(/^RRULE:/, "").split(";").filter(function (p) { return p.indexOf("=") > 0; })
        .map(function (p) { var i = p.indexOf("="); return [p.substring(0, i).toUpperCase(), p.substring(i + 1)]; });
}

// Null for rules that can't be repeated here (then ticking closes the item)
function parseRule(text) {
    if (!text)
        return null;
    var v = {};
    ruleParts(text).forEach(function (p) { v[p[0]] = p[1]; });
    var freqs = ["DAILY", "WEEKLY", "MONTHLY", "YEARLY"];
    if (freqs.indexOf(v.FREQ) < 0)
        return null;
    var ints = function (key) {
        return (v[key] || "").split(",").map(function (x) { return parseInt(x, 10); }).filter(function (x) { return !isNaN(x) && x !== 0; });
    };
    var until = null;
    if (v.UNTIL && /^\d{8}/.test(v.UNTIL)) {
        var u = v.UNTIL;
        until = new Date(Number(u.substring(0, 4)), Number(u.substring(4, 6)) - 1, Number(u.substring(6, 8)));
        if (/^\d{8}T\d{6}Z$/.test(u))
            until = midnight(new Date(Date.UTC(Number(u.substring(0, 4)), Number(u.substring(4, 6)) - 1, Number(u.substring(6, 8)),
                Number(u.substring(9, 11)), Number(u.substring(11, 13)))));
    }
    var byDay = (v.BYDAY || "").split(",").map(function (c) {
        c = c.trim().toUpperCase();
        var wd = DAY_CODES.indexOf(c.slice(-2));
        var nth = c.length > 2 ? parseInt(c.slice(0, -2), 10) : 0;
        return wd < 0 || isNaN(nth) ? null : { nth: nth, wd: wd };
    }).filter(function (x) { return x !== null; });
    return {
        freq: v.FREQ,
        interval: Math.max(1, parseInt(v.INTERVAL || "1", 10) || 1),
        count: v.COUNT ? parseInt(v.COUNT, 10) : null,
        until: until,
        byDay: byDay,
        byMonthDay: ints("BYMONTHDAY").filter(function (x) { return x >= -31 && x <= 31; }),
        byMonth: ints("BYMONTH").filter(function (x) { return x >= 1 && x <= 12; }),
        bySetPos: ints("BYSETPOS")
    };
}

function weekdayOf(date) {
    return (date.getDay() + 6) % 7;
}

function sortDays(days) {
    var seen = {};
    return days.filter(function (d) { var k = isoDay(d); if (seen[k]) return false; seen[k] = true; return true; })
        .sort(function (a, b) { return a - b; });
}

// The days of a month (month 0-based) that a rule picks
function daysOfMonth(year, month, rule, start) {
    var length = new Date(year, month + 1, 0).getDate();
    var monthDays = rule.byMonthDay.map(function (d) { return d < 0 ? length + 1 + d : d; })
        .filter(function (d) { return d >= 1 && d <= length; });
    var days = [];
    if (rule.byDay.length > 0) {
        rule.byDay.forEach(function (b) {
            var all = [];
            for (var d = 1; d <= length; d++)
                if (weekdayOf(new Date(year, month, d)) === b.wd)
                    all.push(new Date(year, month, d));
            if (b.nth === 0) days = days.concat(all);
            else if (b.nth > 0 && all[b.nth - 1]) days.push(all[b.nth - 1]);
            else if (b.nth < 0 && all[all.length + b.nth]) days.push(all[all.length + b.nth]);
        });
        if (monthDays.length > 0)
            days = days.filter(function (d) { return monthDays.indexOf(d.getDate()) >= 0; });
    } else if (monthDays.length > 0) {
        days = monthDays.map(function (d) { return new Date(year, month, d); });
    } else if (start.getDate() <= length) {
        days = [new Date(year, month, start.getDate())];
    }
    return sortDays(days);
}

function setPos(days, rule) {
    if (rule.bySetPos.length === 0)
        return days;
    return sortDays(rule.bySetPos.map(function (p) { return p > 0 ? days[p - 1] : days[days.length + p]; })
        .filter(function (d) { return !!d; }));
}

// The candidate days of the k-th period (day, week, month, year) from the start's
function periodDays(rule, start, k) {
    var step = k * rule.interval;
    var days;
    if (rule.freq === "DAILY") {
        var day = addDays(start, step);
        var ok = (rule.byDay.length === 0 || rule.byDay.some(function (b) { return b.wd === weekdayOf(day); }))
            && (rule.byMonthDay.length === 0 || daysOfMonth(day.getFullYear(), day.getMonth(),
                { byDay: [], byMonthDay: rule.byMonthDay }, start).some(function (d) { return d - day === 0; }));
        days = ok ? [day] : [];
    } else if (rule.freq === "WEEKLY") {
        var monday = addDays(start, -weekdayOf(start) + 7 * step);
        var wds = rule.byDay.length > 0 ? rule.byDay.map(function (b) { return b.wd; }) : [weekdayOf(start)];
        days = setPos(sortDays(wds.map(function (wd) { return addDays(monday, wd); })), rule);
    } else if (rule.freq === "MONTHLY") {
        var m = start.getMonth() + step;
        var first = new Date(start.getFullYear(), m, 1);
        days = setPos(daysOfMonth(first.getFullYear(), first.getMonth(), rule, start), rule);
    } else {
        var year = start.getFullYear() + step;
        var months = rule.byMonth.length > 0 ? rule.byMonth.slice().sort(function (a, b) { return a - b; }) : [start.getMonth() + 1];
        days = [];
        months.forEach(function (mo) { days = days.concat(daysOfMonth(year, mo - 1, rule, start)); });
        return setPos(days, rule);
    }
    if (rule.byMonth.length > 0)
        days = days.filter(function (d) { return rule.byMonth.indexOf(d.getMonth() + 1) >= 0; });
    return days;
}

// The first occurrence after the start: {day, used} (used = occurrences passed, for COUNT), or null
function nextRepeatDay(rule, start) {
    if (rule.count !== null && rule.count <= 1)
        return null;
    for (var k = 0, misses = 0; misses < 5000; k++) {
        var days = periodDays(rule, start, k).filter(function (d) { return d > start; });
        if (days.length === 0) {
            misses++;
            continue;
        }
        var day = days[0];
        if (rule.until && day > rule.until)
            return null;
        return day;
    }
    return null;
}

// The item moved to its next occurrence ({start, end, rrule}), or null when it doesn't repeat (any more)
function nextOccurrence(item) {
    var rule = parseRule(item.rrule);
    var m = moments(item);
    if (!rule || !m)
        return null;
    var startDay = midnight(m.start);
    var day = nextRepeatDay(rule, startDay);
    if (!day)
        return null;
    var shift = function (date) {
        if (m.allDay)
            return isoDay(addDays(day, dayDiff(date, startDay)));
        var d = addDays(day, dayDiff(date, startDay));
        return localIso(new Date(d.getFullYear(), d.getMonth(), d.getDate(), date.getHours(), date.getMinutes(), date.getSeconds()));
    };
    var rrule = item.rrule;
    if (rule.count !== null)
        rrule = ruleParts(item.rrule).map(function (p) { return p[0] + "=" + (p[0] === "COUNT" ? rule.count - 1 : p[1]); }).join(";");
    return { start: shift(m.start), end: m.end ? shift(m.end) : null, rrule: rrule };
}

// What travels to the server: the item without the server's own counter
function forServer(item) {
    var copy = {};
    for (var key in item)
        if (key !== "rev")
            copy[key] = item[key];
    return copy;
}

// A change made here: shown at once, sent with the next upload. Returns the new outbox.
// (kind: "items", or "countdowns" with the countdowns' own outbox)
function applyLocal(cache, outbox, item, kind) {
    cache[kind || "items"][item.id] = item;
    return outbox.filter(function (waiting) { return waiting.id !== item.id; }).concat([forServer(item)]);
}

// Grows when the local copy must be downloaded again in full, because older
// versions left something out (before 2, the countdowns were dropped; before 3, the background calendars)
var DATA_VERSION = 3;

// A copy as saved by any version, in today's shape
function upgradeCache(cache) {
    cache = cache || {};
    var upgraded = { rev: cache.rev || 0, items: cache.items || {}, countdowns: cache.countdowns || {},
                     calendars: cache.calendars || {}, data: cache.data || 0 };
    if (cache.data_id)
        upgraded.data_id = cache.data_id;
    return upgraded;
}

// Where the next download starts: everything once after an update that needs it
function sinceOf(cache) {
    return cache.data === DATA_VERSION ? cache.rev : 0;
}

// What goes up in one POST /api/v1/sync
function uploadBody(outbox, countdownOutbox) {
    return { items: outbox, countdowns: countdownOutbox || [] };
}

// Drops what the server took, unless it changed here again meanwhile
function afterSent(outbox, sent) {
    return outbox.filter(function (waiting) {
        return !sent.some(function (s) { return s.id === waiting.id && s.updated_at === waiting.updated_at; });
    });
}

// The server holds other data than this copy came from: restored from a backup
// (a new data_id) or started again from an older database (the rev went back).
// Then the copy is dropped and everything comes down again (restart).
function mustRestart(cache, since, changes) {
    // Downloading everything already: nothing to drop
    if (since === 0)
        return false;
    if (changes.data_id && cache.data_id && changes.data_id !== cache.data_id)
        return true;
    return changes.rev < since;
}

// A fresh local copy holding only what waits to be sent, for when the server holds
// other data (mustRestart) and everything must come down again
function restart(outbox, countdownOutbox) {
    var cache = { rev: 0, items: {}, countdowns: {}, calendars: {}, data: DATA_VERSION };
    for (var i = 0; i < outbox.length; i++)
        cache.items[outbox[i].id] = outbox[i];
    countdownOutbox = countdownOutbox || [];
    for (var j = 0; j < countdownOutbox.length; j++)
        cache.countdowns[countdownOutbox[j].id] = countdownOutbox[j];
    return cache;
}

function mergeInto(target, incoming, outbox) {
    (incoming || []).forEach(function (record) {
        // One changed here and not sent yet stays as it is here
        if (!outbox.some(function (waiting) { return waiting.id === record.id; }))
            target[record.id] = record;
    });
}

// The local copy keeps only what the widget shows: ticked-off and deleted records go
// once they don't wait to be sent (one opened again elsewhere comes back with the sync)
function dropClosed(target, outbox, closed) {
    for (var id in target) {
        if (closed(target[id]) && !outbox.some(function (waiting) { return waiting.id === id; }))
            delete target[id];
    }
}

function closedItem(item) {
    return !!(item.done_at || item.deleted_at);
}

function closedCountdown(cd) {
    return !!cd.deleted_at;
}

// Changes from GET /api/v1/sync into the local copy
function mergeChanges(cache, changes, outbox, countdownOutbox) {
    cache = upgradeCache(cache);
    countdownOutbox = countdownOutbox || [];
    mergeInto(cache.items, changes.items, outbox);
    mergeInto(cache.countdowns, changes.countdowns, countdownOutbox);
    dropClosed(cache.items, outbox, closedItem);
    dropClosed(cache.countdowns, countdownOutbox, closedCountdown);
    // The server's own: nothing waits to be sent
    mergeInto(cache.calendars, changes.calendars, []);
    cache.rev = changes.rev;
    cache.data = DATA_VERSION;
    if (changes.data_id)
        cache.data_id = changes.data_id;
    return cache;
}

// Whether a download brings anything for the local copy; without it nothing needs saving
function brings(cache, changes) {
    return changes.rev !== cache.rev || cache.data !== DATA_VERSION
        || (!!changes.data_id && changes.data_id !== cache.data_id)
        || (changes.items || []).length > 0 || (changes.countdowns || []).length > 0
        || (changes.calendars || []).length > 0;
}

// ── one sync with the server (Plasma, GNOME) ───────────────────

var MAX_BATCH = 1000; // records of each kind the server takes in one POST

// One sync: the outbox goes up (in batches the server takes), the changes come down,
// then the events of the background calendars that changed. The store `s` holds the
// state in s.cache, s.outbox, s.countdownOutbox, s.events and s.lang, and provides:
//   s.request(method, path, body, ok, fail)  fail({status, text}); status 0: no connection
//   s.persist(parts)    saves those parts of the state ("cache", "outbox", "countdownOutbox", "events")
//   s.notify(text)      a passing notice
//   s.synced(problem)   the end: problem null once the changes came down, else {status, text}
function syncWith(s) {
    sendBatches(s, s.outbox.slice(), s.countdownOutbox.slice(), 0, [], function (refused) {
        dropRefused(s, refused);
        pullChanges(s);
    });
}

function sendBatches(s, items, countdowns, start, refused, done) {
    var batchItems = items.slice(start, start + MAX_BATCH);
    var batchCountdowns = countdowns.slice(start, start + MAX_BATCH);
    if (batchItems.length === 0 && batchCountdowns.length === 0)
        return done(refused);
    var next = function (stillRefused) {
        afterUpload(s, batchItems, batchCountdowns);
        sendBatches(s, items, countdowns, start + MAX_BATCH, stillRefused, done);
    };
    s.request("POST", "/api/v1/sync", uploadBody(batchItems, batchCountdowns), function () {
        next(refused);
    }, function (problem) {
        if (problem.status !== 422)
            return s.synced(problem);
        // One the server refuses stops the whole batch: send them one by one
        var each = batchItems.map(function (record) { return { kind: "items", record: record }; })
            .concat(batchCountdowns.map(function (record) { return { kind: "countdowns", record: record }; }));
        sendEach(s, each, 0, refused, next);
    });
}

function sendEach(s, list, index, refused, done) {
    if (index >= list.length)
        return done(refused);
    var entry = list[index];
    var body = entry.kind === "items" ? uploadBody([entry.record], []) : uploadBody([], [entry.record]);
    s.request("POST", "/api/v1/sync", body, function () {
        sendEach(s, list, index + 1, refused, done);
    }, function (problem) {
        if (problem.status !== 422)
            return s.synced(problem);
        sendEach(s, list, index + 1, refused.concat([entry]), done);
    });
}

function afterUpload(s, items, countdowns) {
    s.outbox = afterSent(s.outbox, items);
    s.countdownOutbox = afterSent(s.countdownOutbox, countdowns);
    s.persist(["outbox", "countdownOutbox"]);
}

// What the server refused for good: never on the server, so off the list here too
function dropRefused(s, refused) {
    if (refused.length === 0)
        return;
    refused.forEach(function (e) {
        var kept = s.cache[e.kind][e.record.id];
        if (kept && kept.rev === undefined)
            delete s.cache[e.kind][e.record.id];
    });
    s.persist(["cache"]);
    s.notify(t(s.lang, "refused", { title: refused.map(function (e) { return e.record.title || e.record.name; }).join(", ") }));
}

function pullChanges(s) {
    // Once after an update that keeps more than before: everything from 0
    var since = sinceOf(s.cache);
    s.request("GET", "/api/v1/sync?since=" + since, undefined, function (changes) {
        if (mustRestart(s.cache, since, changes)) {
            // Restored from a backup or an older copy: download everything again
            s.cache = restart(s.outbox, s.countdownOutbox);
            return pullChanges(s);
        }
        var parts = brings(s.cache, changes) ? ["cache"] : [];
        s.cache = mergeChanges(s.cache, changes, s.outbox, s.countdownOutbox);
        var kept = keptEvents(s.cache.calendars, s.events);
        if (Object.keys(kept).length !== Object.keys(s.events).length) {
            s.events = kept;
            parts.push("events");
        }
        if (parts.length > 0)
            s.persist(parts);
        fetchEvents(s, calendarsToFetch(s.cache.calendars, s.events), 0);
    }, function (problem) { s.synced(problem); });
}

// The events of the calendars that changed, one calendar after another. One that
// fails is tried again with the next sync (its events_rev still differs).
function fetchEvents(s, ids, index) {
    if (index >= ids.length)
        return s.synced(null);
    s.request("GET", "/api/v1/calendars/" + encodeURIComponent(ids[index]) + "/events", undefined, function (answer) {
        var next = {};
        for (var key in s.events)
            next[key] = s.events[key];
        next[ids[index]] = { events_rev: answer.events_rev, events: answer.events || [] };
        s.events = next;
        s.persist(["events"]);
        fetchEvents(s, ids, index + 1);
    }, function (problem) {
        if (problem.status === 0)
            return s.synced(null);
        console.warn("CheckThat: downloading the events of a calendar failed: " + problem.status);
        fetchEvents(s, ids, index + 1);
    });
}

// ── editing and deleting ───────────────────────────────────────

function copyOf(record) {
    var copy = {};
    for (var key in record)
        if (key !== "rev")
            copy[key] = record[key];
    return copy;
}

// Gone for good: kept with deleted_at, so the deletion syncs
function deletedVersion(record, now) {
    var gone = copyOf(record);
    gone.deleted_at = gone.updated_at = stampAfter(record.updated_at, now);
    return gone;
}

// What the edit window shows for an item: {title, day, minutes, reminder, notes, repeat}
function itemForm(item, lang) {
    var form = { title: item.title || "", day: "", minutes: -1, reminder: "none", notes: item.notes || "",
                 repeat: t(lang, "repeat_shown", { rule: repeatLabel(item.rrule, lang) }) };
    var m = moments(item);
    if (m) {
        form.day = isoDay(m.start);
        form.minutes = m.allDay ? -1 : m.start.getHours() * 60 + m.start.getMinutes();
    }
    var first = firstKnownReminder(item.reminders || [], form.minutes >= 0);
    if (first)
        form.reminder = first.key;
    else if ((item.reminders || []).length > 0)
        form.reminder = "other";
    return form;
}

// The reminder the window can show and change: the first one matching a choice in its menu
function firstKnownReminder(reminders, hasTime) {
    for (var i = 0; i < reminders.length; i++) {
        var r = reminders[i];
        var list = hasTime ? TIMED_REMINDERS : DAY_REMINDERS;
        for (var j = 0; j < list.length; j++) {
            if (list[j][1] === null)
                continue;
            if (hasTime && r.kind === "before" && r.minutes === list[j][1])
                return { key: list[j][0], index: i };
            if (!hasTime && r.kind === "day" && r.days_before === list[j][1] && r.at === "09:00")
                return { key: list[j][0], index: i };
        }
    }
    return null;
}

// 'Týdně', 'Každý 2. týden', 'Nikdy'
function repeatLabel(rrule, lang) {
    if (!rrule)
        return t(lang, "repeat_never");
    var rule = parseRule(rrule);
    if (!rule)
        return t(lang, "repeat_custom");
    return rule.interval > 1 ? t(lang, "repeat_every_" + rule.freq, { n: rule.interval }) : t(lang, "repeat_" + rule.freq);
}

// The item saved from the edit window. Everything the window doesn't show stays
// as it was (created_at, rrule, tz, the other reminders from TickTick).
function editedItem(item, form, now) {
    var edited = copyOf(item);
    var before = moments(item);
    var built = buildFields(form.title, form.day, form.minutes, form.reminder === "other" ? "none" : form.reminder, item.tz);
    edited.title = built.title;
    edited.notes = String(form.notes || "");
    var sameMoment = before && built.start !== null && before.allDay === built.all_day
        && (built.all_day ? item.start === built.start : new Date(item.start).getTime() === new Date(built.start).getTime());
    if (!sameMoment) {
        edited.start = built.start;
        edited.all_day = built.all_day;
        edited.end = null;
        if (before && before.end && built.start !== null && before.allDay === built.all_day) {
            // The same length as before
            if (built.all_day)
                edited.end = isoDay(addDays(parseDay(built.start), dayDiff(before.end, before.start)));
            else
                edited.end = localIso(new Date(new Date(built.start).getTime() + (before.end - before.start)));
        }
    }
    // Reminders: only the one the window shows is replaced
    var hadTime = before ? !before.allDay : false;
    var hasTime = built.start !== null && !built.all_day;
    var reminders = (item.reminders || []).slice();
    if (built.start === null) {
        reminders = [];
    } else {
        if (before && hadTime !== hasTime)
            reminders = reminders.filter(function (r) { return r.kind === (hasTime ? "before" : "day"); });
        var old = before && hadTime === hasTime ? firstKnownReminder(reminders, hasTime) : null;
        var oldKey = old ? old.key : (reminders.length ? "other" : "none");
        if (form.reminder !== oldKey && form.reminder !== "other") {
            if (old)
                reminders.splice(old.index, 1);
            reminders = built.reminders.concat(reminders);
        }
    }
    edited.reminders = reminders;
    edited.updated_at = stampAfter(item.updated_at, now);
    return edited;
}

// ── countdowns, the same rules as android/…/logic/Countdowns.kt ──

// Set on new countdowns: 3 days before and on the day, at 9:00
var DEFAULT_COUNTDOWN_REMINDERS = [{ kind: "day", days_before: 3, at: "09:00" }, { kind: "day", days_before: 0, at: "09:00" }];
// The year kept in the date when the year isn't known (a leap year, so 29 February fits)
var UNKNOWN_YEAR = 2000;

function countdownDate(cd) {
    if (!/^\d{4}-\d{2}-\d{2}/.test(String(cd.date || "")))
        return null;
    return parseDay(String(cd.date).substring(0, 10));
}

// The date in another year; 29 February falls on the 28th outside leap years
function inYear(date, year) {
    var length = new Date(year, date.getMonth() + 1, 0).getDate();
    return new Date(year, date.getMonth(), Math.min(date.getDate(), length));
}

// The next time the date comes, today included. A later date with a known year is that date.
function nextCountdownDay(cd, today) {
    var date = countdownDate(cd);
    if (!date)
        return null;
    today = midnight(today);
    if (cd.year_known && date >= today)
        return date;
    var thisYear = inYear(date, today.getFullYear());
    return thisYear >= today ? thisYear : inYear(date, today.getFullYear() + 1);
}

// The age on that birthday, when the year is known
function ageAt(cd, on) {
    if (!cd.year_known || cd.kind === "other")
        return null;
    var date = countdownDate(cd);
    if (!date)
        return null;
    var age = on.getFullYear() - date.getFullYear();
    return age > 0 ? age : null;
}

// 'dnes', 'den', 'dny', 'dní' under the number
function daysWord(n, lang) {
    return n === 0 ? t(lang, "days_0") : t(lang, "days", null, n);
}

// The countdown list: [{countdownId, name, sub, days, word, birthday}], soonest first
function countdownRows(countdowns, now, lang) {
    var today = midnight(now);
    var rows = [];
    for (var id in countdowns) {
        var cd = countdowns[id];
        if (cd.deleted_at)
            continue;
        var next = nextCountdownDay(cd, today);
        if (!next)
            continue;
        var age = ageAt(cd, next);
        var parts = [shortDate(next, lang)];
        if (age !== null)
            parts.push(t(lang, "will_be", { n: age }));
        if (cd.kind === "other")
            parts.push(t(lang, "every_year"));
        var days = dayDiff(next, today);
        rows.push({ countdownId: cd.id, name: cd.name, sub: parts.join(" · "), days: days,
                    word: daysWord(days, lang), birthday: cd.kind !== "other" });
    }
    rows.sort(function (a, b) {
        return a.days - b.days || a.name.toLowerCase().localeCompare(b.name.toLowerCase());
    });
    return rows;
}

function countdownsToday(countdowns, now) {
    return countdownRows(countdowns, now, "cs").filter(function (row) { return row.days === 0; }).length;
}

// What the countdown window shows: {name, day, birthday, yearKnown, reminders}
function countdownForm(cd) {
    var date = countdownDate(cd);
    return { name: cd.name || "", day: date ? isoDay(date) : "", birthday: cd.kind !== "other",
             yearKnown: !!cd.year_known, reminders: (cd.reminders || []).length > 0 };
}

// The fields saved from the window; null without a name or a date. Reminders
// switched on keep what the countdown had, or get the usual two.
function countdownFields(form, previous) {
    var name = String(form.name || "").trim();
    if (!name || !form.day)
        return null;
    var date = parseDay(form.day);
    var reminders = [];
    if (form.reminders)
        reminders = previous && (previous.reminders || []).length > 0 ? previous.reminders
            : JSON.parse(JSON.stringify(DEFAULT_COUNTDOWN_REMINDERS));
    return {
        name: name,
        date: isoDay(form.yearKnown ? date : inYear(date, UNKNOWN_YEAR)),
        year_known: !!form.yearKnown,
        kind: form.birthday ? "birthday" : "other",
        reminders: reminders
    };
}

function newCountdown(fields, now) {
    var stamp = nowIso(now);
    var cd = { id: uuid(), name: "", date: "", year_known: false, kind: "birthday", reminders: [],
               created_at: stamp, updated_at: stamp, deleted_at: null };
    for (var key in fields)
        cd[key] = fields[key];
    return cd;
}

function editedCountdown(cd, fields, now) {
    var edited = copyOf(cd);
    for (var key in fields)
        edited[key] = fields[key];
    edited.updated_at = stampAfter(cd.updated_at, now);
    return edited;
}

// The date in the window: '6. 1. 2006', or '6. 1.' without the year
function countdownDayLabel(day, withYear, lang) {
    if (!day)
        return t(lang, "pick_date");
    var date = parseDay(day);
    return withYear ? formatDate(t(lang, "fmt_date_year"), date, lang) : shortDate(date, lang);
}

// ── background calendars (docs/archiv/podklady.md), the same rules as android/…/logic/Background.kt ──
//
// Events of someone else's .ics calendars, kept by the server. The widget shows the
// ones still to come beside the user's items, with a stripe in the calendar's colour;
// they are read-only and never ticked. The local copy of the events:
// {calendarId: {events_rev, events: [...]}}, downloaded again when events_rev changes.

// The calendars whose events must be downloaded: new ones and those whose events changed
function calendarsToFetch(calendars, events) {
    var ids = [];
    for (var id in calendars) {
        var calendar = calendars[id];
        if (calendar.deleted_at)
            continue;
        var kept = events[id];
        if (!kept || kept.events_rev !== calendar.events_rev)
            ids.push(id);
    }
    return ids.sort();
}

// The downloaded events without those of calendars that are gone
function keptEvents(calendars, events) {
    var kept = {};
    for (var id in events)
        if (calendars[id] && !calendars[id].deleted_at)
            kept[id] = events[id];
    return kept;
}

// Unique among the items and the other events; never sent anywhere
function eventKey(calendarId, event) {
    return "bg|" + calendarId + "|" + event.occurrence + "|" + event.uid;
}

// The event as an item, for the date rules shared with the user's own items
function eventItem(calendarId, event, lang) {
    return { id: eventKey(calendarId, event), title: String(event.title || "").trim() || t(lang, "untitled"),
             notes: event.notes || "", start: event.start || null, end: event.end || null, all_day: !!event.all_day };
}

// When something is over: its end; the end of its last day when all-day; its start when it has no end
function endsAt(m) {
    if (m.allDay)
        return addDays(m.end || m.start, 1);
    return m.end && m.end > m.start ? m.end : m.start;
}

function isOver(item, now) {
    var m = moments(item);
    return !m || endsAt(m) <= now;
}

function shownCalendars(calendars) {
    var shown = [];
    for (var id in calendars)
        if (!calendars[id].deleted_at && !calendars[id].hidden)
            shown.push(calendars[id]);
    return shown;
}

// The rows of the events still to come or under way. Only in the day groups (today,
// tomorrow, the next 7 days): never overdue, and a timetable mustn't flood 'Later'.
function backgroundRows(calendars, events, now, lang) {
    var rows = [];
    shownCalendars(calendars).forEach(function (calendar) {
        var list = events[calendar.id] ? events[calendar.id].events || [] : [];
        for (var i = 0; i < list.length; i++) {
            var item = eventItem(calendar.id, list[i], lang);
            if (isOver(item, now))
                continue;
            var group = groupOf(item, now);
            if (group !== "today" && group !== "tomorrow" && group !== "week")
                continue;
            var label = shortLabel(item, now, lang);
            rows.push({ taskId: item.id, title: item.title, date: label.text, tone: label.tone, note: "",
                        group: group, order: whenOf(item, now).getTime(), stripe: calendar.color || "#8F889B" });
        }
    });
    return rows;
}

// {calendar, event} for a row's key, or null when it is gone
function findEvent(calendars, events, key) {
    for (var id in events) {
        var calendar = calendars[id];
        if (!calendar || calendar.deleted_at)
            continue;
        var list = events[id].events || [];
        for (var i = 0; i < list.length; i++)
            if (eventKey(id, list[i]) === key)
                return { calendar: calendar, event: list[i] };
    }
    return null;
}

// 'pondělí 30. listopadu' / 'Monday 30 November'
function longDate(date, lang) {
    return formatDate(t(lang, "fmt_long_date"), date, lang);
}

// 'pondělí 30. listopadu · 9:15–10:45', 'čtvrtek 24. prosince – sobota 26. prosince', …
function eventWhen(item, lang) {
    var m = moments(item);
    if (!m)
        return "";
    var start = longDate(m.start, lang);
    var sameDay = m.end && isoDay(m.end) === isoDay(m.start);
    if (m.allDay)
        return m.end && !sameDay ? start + " – " + longDate(m.end, lang) : start + " · " + t(lang, "all_day");
    if (!m.end || m.end - m.start === 0)
        return start + " · " + clockOf(m.start);
    if (sameDay)
        return start + " · " + clockOf(m.start) + "–" + clockOf(m.end);
    return start + " " + clockOf(m.start) + " → " + longDate(m.end, lang) + " " + clockOf(m.end);
}

// What the read-only detail shows: {calendarId, calendarName, color, title, label, when, location, repeat, notes}
function eventDetail(calendars, events, key, lang) {
    var found = findEvent(calendars, events, key);
    if (!found)
        return null;
    var item = eventItem(found.calendar.id, found.event, lang);
    return {
        calendarId: found.calendar.id,
        calendarName: found.calendar.name || "",
        color: found.calendar.color || "#8F889B",
        title: item.title,
        label: t(lang, "read_only", { calendar: found.calendar.name || "" }),
        when: eventWhen(item, lang),
        location: String(found.event.location || "").trim(),
        repeat: found.event.rrule ? repeatLabel(found.event.rrule, lang) : "",
        notes: String(found.event.notes || "").trim()
    };
}

// ── the calendar ───────────────────────────────────────────────

// 42 days from the Monday on or before the 1st: [{day, number, inMonth}]
function monthDays(year, month) {
    var first = new Date(year, month - 1, 1);
    var start = addDays(first, -((first.getDay() + 6) % 7));
    var days = [];
    for (var i = 0; i < 42; i++) {
        var date = addDays(start, i);
        days.push({ day: isoDay(date), number: date.getDate(), inMonth: date.getMonth() === month - 1 });
    }
    return days;
}

function monthTitle(year, month, lang) {
    return capitalized(formatDate(t(lang, "fmt_month_title"), new Date(year, month - 1, 1), lang));
}
