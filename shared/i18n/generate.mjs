// Writes every app's texts from the translations in shared/i18n/<language>.json:
//
//   node shared/i18n/generate.mjs           write them
//   node shared/i18n/generate.mjs --check   only check (exits 1 when a file is out of date
//                                           or a translation is incomplete; the tests run this)
//
// What it writes:
//   desktop/plasmoid/contents/code/logic.js   LANGUAGES and TEXTS (between the generated markers);
//                                             the GNOME extension and the Cinnamon desklet use them too
//   desktop/plasmoid/metadata.json            the widget's description in every language
//   desktop/cinnamon/settings-schema.json     the desklet's language picker
//   windows/CheckThat.Core/Texts.g.cs         the same texts for the Windows widget
//   android/…/logic/TextTables.g.kt           the Android app's texts
//   android/…/res/values-*/strings.xml        what Android itself shows (launcher, widget picker)
//   android/…/res/xml/locales_config.xml      the languages Android offers for the app
//
// en.json is the reference: every other language has the same keys, the same kind of value
// (text, list of the same length, or plural forms) and the same {placeholders}.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PLURAL_RULES, ORDINAL_RULES, categories } from "./rules.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const check = process.argv.includes("--check");

// ── reading and checking ──────────────────────────────────────
const codes = JSON.parse(readFileSync(join(here, "languages.json"), "utf8"));
const read = (code) => JSON.parse(readFileSync(join(here, `${code}.json`), "utf8"));
const en = read("en");
const languages = codes.map((code) => ({ code, ...read(code) }));
const problems = [];

const placeholders = (text) => [...new Set([...String(text).matchAll(/\{[A-Za-z0-9]+\}/g)].map((m) => m[0]))].sort().join(" ");
const isPlural = (v) => v && typeof v === "object" && !Array.isArray(v);

// Templates with ordinals: one text, or one per weekday (Monday first) where the weekday's
// gender changes the words; {nth}, {nthF}, {nthN} (the ordinal forms) or {n} instead of en's {nth}
const ORDINAL_TEMPLATES = { nthWeekday: ["{weekday}"], lastWeekday: ["{weekday}"], monthDay: [] };

function checkOrdinalTemplate(where, key, value) {
    const list = Array.isArray(value) ? value : [value];
    if (Array.isArray(value) && (key === "monthDay" || value.length !== 7))
        return problems.push(`${where}: one text${key === "monthDay" ? "" : " or 7, one per weekday"}`);
    for (const text of list) {
        if (typeof text !== "string" || !text.trim())
            return problems.push(`${where}: should be a text`);
        const used = placeholders(text).split(" ").filter(Boolean);
        const allowed = [...ORDINAL_TEMPLATES[key], ...(key === "lastWeekday" ? [] : ["{nth}", "{nthF}", "{nthN}", "{n}"])];
        if (used.some((p) => !allowed.includes(p)) || ORDINAL_TEMPLATES[key].some((p) => !used.includes(p))
            || (key !== "lastWeekday" && !used.some((p) => ["{nth}", "{nthF}", "{nthN}", "{n}"].includes(p))))
            problems.push(`${where}: placeholders ${used.join(" ") || "none"}`);
    }
}

function checkValue(where, ref, value, rule) {
    if (value === undefined)
        return problems.push(`${where}: missing`);
    const key = where.split(".").pop();
    if (where.includes(".app.") && key in ORDINAL_TEMPLATES)
        return checkOrdinalTemplate(where, key, value);
    if (Array.isArray(ref)) {
        if (!Array.isArray(value) || value.length !== ref.length)
            problems.push(`${where}: should be a list of ${ref.length}`);
        else if (value.some((x) => typeof x !== "string" || !x.trim()))
            problems.push(`${where}: an empty item`);
        return;
    }
    // {nth} (the ordinal of {n}) may stand for {n}
    const plain = (text) => placeholders(String(text).replace(/\{nth\}/g, "{n}"));
    const want = placeholders(isPlural(ref) ? ref.other : ref);
    if (isPlural(value)) {
        for (const category of categories(PLURAL_RULES, rule))
            if (typeof value[category] !== "string")
                problems.push(`${where}: plural form "${category}" missing`);
        for (const [category, text] of Object.entries(value)) {
            if (!categories(PLURAL_RULES, rule).includes(category))
                problems.push(`${where}: plural form "${category}" is not used by this language`);
            const got = plain(text);
            if (got !== want && !(want.split(" ").includes("{n}") && got === want.split(" ").filter((p) => p !== "{n}").join(" ")))
                problems.push(`${where}.${category}: placeholders ${got || "none"}, should be ${want || "none"}`);
        }
    } else if (typeof value !== "string") {
        problems.push(`${where}: should be a text or plural forms`);
    } else if (plain(value) !== want) {
        problems.push(`${where}: placeholders ${placeholders(value) || "none"}, should be ${want || "none"}`);
    } else if (!value.trim() && ref.trim()) {
        problems.push(`${where}: empty`);
    }
}

for (const lang of languages) {
    if (!lang.name)
        problems.push(`${lang.code}: no name`);
    const rule = lang.locale?.plural;
    if (!PLURAL_RULES[rule])
        problems.push(`${lang.code}.locale.plural: unknown rule ${rule}`);
    if (!ORDINAL_RULES[lang.locale?.ordinal])
        problems.push(`${lang.code}.locale.ordinal: unknown rule ${lang.locale?.ordinal}`);
    else
        for (const forms of ["ordinalForms", "ordinalFormsF", "ordinalFormsN"])
            if (forms === "ordinalForms" || lang.locale[forms])
                for (const category of categories(ORDINAL_RULES, lang.locale.ordinal))
                    if (typeof lang.locale[forms]?.[category] !== "string" || !lang.locale[forms][category].trim())
                        problems.push(`${lang.code}.locale.${forms}: "${category}" missing`);
    for (const key of ["weekdays", "weekdaysShort", "months", "monthsOf", "monthsShort", "weekNumber", "tag"])
        checkValue(`${lang.code}.locale.${key}`, en.locale[key], lang.locale[key], rule);
    // Date patterns: any of these, in any order
    const tokens = ["{d}", "{d1}", "{m}", "{mon}", "{month}", "{monthOf}", "{y}", "{weekday}", "{wd}"];
    for (const key of ["date", "dateYear", "dayRange", "longDate", "monthTitle"]) {
        const pattern = lang.locale[key];
        const used = typeof pattern === "string" ? placeholders(pattern).split(" ").filter(Boolean) : null;
        if (!used || used.some((p) => !tokens.includes(p)))
            problems.push(`${lang.code}.locale.${key}: a pattern of ${tokens.join(" ")}`);
    }
    for (const key of ["today", "tomorrow", "afterTomorrow"])
        if (!Array.isArray(lang.recognize?.[key]) || !lang.recognize[key].length)
            problems.push(`${lang.code}.recognize.${key}: no words`);
    if (!Array.isArray(lang.recognize?.before))
        problems.push(`${lang.code}.recognize.before: a list of the words before a day or time (may be empty)`);
    // The example of the new item's field has to be recognised
    const example = String(lang.app?.whatAndWhenExample || "").toLowerCase();
    if (![...(lang.recognize?.tomorrow || []), ...(lang.recognize?.today || []), ...(lang.recognize?.afterTomorrow || [])]
        .some((word) => example.includes(word.toLowerCase())))
        problems.push(`${lang.code}.app.whatAndWhenExample: has none of the recognised words`);
    for (const section of ["widget", "app"]) {
        for (const key of Object.keys(en[section]))
            checkValue(`${lang.code}.${section}.${key}`, en[section][key], lang[section]?.[key], rule);
        for (const key of Object.keys(lang[section] || {}))
            if (!(key in en[section]))
                problems.push(`${lang.code}.${section}.${key}: not in en.json`);
    }
}

// ── the outputs ───────────────────────────────────────────────
const outputs = [];
const out = (path, text) => outputs.push({ path: join(root, path), text });
const q = (s) => JSON.stringify(s);
// Plasma's .pragma library, GJS and Node all read plain JSON as a JavaScript value
const pickers = [...languages].sort((a, b) => a.name.localeCompare(b.name, "en"));

const APP_TEXTS = [
    ["start", "start"], ["end", "end"], ["add", "add"], ["remove_end", "removeEnd"], ["end_before_start", "endBeforeStart"],
    ["recognized", "recognized"], ["note", "note"], ["back", "back"], ["undo", "undo"], ["sync", "sync"], ["syncing", "syncing"],
    ["synced", "synced"], ["title_calendar", "calendar"], ["nothing_planned", "nothingPlanned"], ["done_lower", "doneLower"],
    ["over", "over"], ["create_task", "createTask"], ["hide_calendar", "hideCalendar"], ["times_more", "timesMore"],
    ["title", "tasks"], ["agenda", "agenda"], ["visibility", "visibility"], ["tab_named", "tabNamed"],
    ...["Off", "Short", "Week", "Month", "All"].map((range) => ["range" + range, "range" + range]),
    // managing the background calendars
    ["calendars_shown", "calendarsShown"], ["no_calendars", "noCalendars"], ["connect_calendar", "connectCalendar"],
    ["background_intro", "backgroundIntro"], ["add_calendar", "addCalendar"], ["edit_calendar", "editCalendar"],
    ["from_address", "fromAddress"], ["from_file", "fromFile"], ["calendar_url", "calendarUrl"], ["calendar_url_hint", "calendarUrlHint"],
    ["pick_file", "pickFile"], ["file_hint", "fileHint"], ["name_from_calendar", "nameFromCalendar"], ["color_names", "colorNames"],
    ["wallpaper_color", "wallpaperColor"], ["sample_event", "sampleEvent"], ["upload_newer", "uploadNewer"], ["refresh_now", "refreshNow"],
    ["delete_calendars", "deleteCalendars"], ["delete_calendars_hint", "deleteCalendarsHint"], ["move_up", "moveUp"], ["move_down", "moveDown"],
    ["show_calendar", "showCalendar"], ["uploaded_file", "uploadedFile"], ["updated", "updated"], ["just_now", "justNow"],
    ["minutes_ago", "minutesAgo"], ["hours_ago", "hoursAgo"], ["today_lower", "todayLower"], ["yesterday_lower", "yesterdayLower"],
    ["retry_in_an_hour", "retryInAnHour"], ["needs_server", "needsServer"],
    ...["invalid_url", "unreachable", "http_status", "not_ical", "too_large", "too_many_events", "invalid_name", "name_taken", "other"]
        .map((code) => [`calendar_error_${code}`, `calendarError_${code}`]),
    ["after_interval", "afterInterval"],
    ...[["DAILY", "Day"], ["WEEKLY", "Week"], ["MONTHLY", "Month"], ["YEARLY", "Year"]]
        .flatMap(([freq, unit]) => [[`every_${freq}`, `everyWord${unit}`], [`unit_${freq}`, `unit${unit}`]]),
];

// The widget's texts: its own keys and the date words, the same for the desktops and Windows
function widgetTexts(lang) {
    const l = lang.locale;
    return {
        ...lang.widget,
        // One text for the app and the widgets
        ...Object.fromEntries(APP_TEXTS.map(([key, name]) => [key, lang.app[name]])),
        weekdays: l.weekdaysShort,
        weekdays_long: l.weekdays,
        months: l.months,
        months_of: l.monthsOf,
        months_short: l.monthsShort,
        fmt_date: l.date,
        fmt_date_year: l.dateYear,
        fmt_long_date: l.longDate,
        fmt_month_title: l.monthTitle,
        fmt_week: l.weekNumber,
        plural: l.plural,
        ordinal: l.ordinal,
        ordinal_forms: l.ordinalForms,
        rec_today: lang.recognize.today,
        rec_tomorrow: lang.recognize.tomorrow,
        rec_after_tomorrow: lang.recognize.afterTomorrow,
        rec_before: lang.recognize.before,
    };
}

// logic.js
{
    const path = "desktop/plasmoid/contents/code/logic.js";
    const source = readFileSync(join(root, path), "utf8");
    const start = "// ── texts (generated from shared/i18n by shared/i18n/generate.mjs – edit the .json files) ──\n";
    const end = "// ── end of the generated texts ──\n";
    const a = source.indexOf(start), b = source.indexOf(end);
    if (a < 0 || b < a)
        throw new Error(`${path}: the generated markers are missing`);
    const lines = [start,
        "// [code, name], in the order the language pickers show them",
        `var LANGUAGES = ${q(pickers.map((x) => [x.code, x.name]))};`,
        "var TEXTS = {"];
    languages.forEach((lang, i) => {
        lines.push(`    ${lang.code}: {`);
        const entries = Object.entries(widgetTexts(lang));
        entries.forEach(([key, value], j) => lines.push(`        ${key}: ${q(value)}${j < entries.length - 1 ? "," : ""}`));
        lines.push(`    }${i < languages.length - 1 ? "," : ""}`);
    });
    lines.push("};", "");
    out(path, source.slice(0, a) + lines.join("\n") + source.slice(b));
}

// The Plasma widget's description
{
    const path = "desktop/plasmoid/metadata.json";
    const meta = JSON.parse(readFileSync(join(root, path), "utf8"));
    const plugin = {};
    for (const [key, value] of Object.entries(meta.KPlugin))
        if (!key.startsWith("Description["))
            plugin[key] = value;
    const ordered = {};
    for (const [key, value] of Object.entries(plugin)) {
        ordered[key] = value;
        if (key === "Description") {
            ordered.Description = en.widget.plasma_description;
            for (const lang of languages)
                if (lang.code !== "en")
                    ordered[`Description[${lang.code}]`] = lang.widget.plasma_description;
        }
    }
    meta.KPlugin = ordered;
    out(path, JSON.stringify(meta, null, 4) + "\n");
}

// The Cinnamon desklet's settings: the language picker offers every language (in English;
// the desklet writes the labels of the others into settings-override.json itself)
{
    const path = "desktop/cinnamon/settings-schema.json";
    const schema = JSON.parse(readFileSync(join(root, path), "utf8"));
    const options = { [en.widget.language_system]: "" };
    for (const lang of pickers)
        options[lang.name] = lang.code;
    schema.language.options = options;
    out(path, JSON.stringify(schema, null, 4) + "\n");
}

// Windows
{
    const cs = (s) => JSON.stringify(s);   // C# string literals take JSON's escapes
    const lines = [
        "// Generated from shared/i18n by shared/i18n/generate.mjs – don't edit by hand.",
        "namespace CheckThat.Core;",
        "",
        "public static partial class Texts",
        "{",
        "    /// <summary>[code, name], in the order the language picker shows them</summary>",
        `    public static readonly (string Code, string Name)[] Languages = [${pickers.map((x) => `(${cs(x.code)}, ${cs(x.name)})`).join(", ")}];`,
        "",
        "    /// <summary>The BCP 47 tag for the date and time pickers</summary>",
        "    static readonly Dictionary<string, string> Tags = new()",
        "    {",
        ...languages.map((x) => `        [${cs(x.code)}] = ${cs(x.locale.tag)},`),
        "    };",
        "",
        "    static readonly Dictionary<string, Dictionary<string, string>> Strings = new()",
        "    {",
    ];
    for (const lang of languages) {
        lines.push(`        [${cs(lang.code)}] = new()`, "        {");
        for (const [key, value] of Object.entries(widgetTexts(lang)))
            if (typeof value === "string")
                lines.push(`            [${cs(key)}] = ${cs(value)},`);
        lines.push("        },");
    }
    lines.push("    };", "", "    static readonly Dictionary<string, Dictionary<string, string[]>> Lists = new()", "    {");
    for (const lang of languages) {
        lines.push(`        [${cs(lang.code)}] = new()`, "        {");
        for (const [key, value] of Object.entries(widgetTexts(lang)))
            if (Array.isArray(value))
                lines.push(`            [${cs(key)}] = [${value.map(cs).join(", ")}],`);
        lines.push("        },");
    }
    lines.push("    };", "", "    static readonly Dictionary<string, Dictionary<string, Dictionary<string, string>>> Plurals = new()", "    {");
    for (const lang of languages) {
        lines.push(`        [${cs(lang.code)}] = new()`, "        {");
        for (const [key, value] of Object.entries(widgetTexts(lang)))
            if (isPlural(value))
                lines.push(`            [${cs(key)}] = new() { ${Object.entries(value).map(([c, t]) => `[${cs(c)}] = ${cs(t)}`).join(", ")} },`);
        lines.push("        },");
    }
    lines.push("    };", "}", "");
    out("windows/CheckThat.Core/Texts.g.cs", lines.join("\n"));
}

// Android: the app's texts as Kotlin, one function per language (a JVM method has a size limit)
{
    const kt = (s) => JSON.stringify(s).replace(/\$/g, "\\$");
    const value = (v) => Array.isArray(v) ? `listOf<String>(${v.map(kt).join(", ")})`
        : isPlural(v) ? `mapOf(${Object.entries(v).map(([c, t]) => `${kt(c)} to ${kt(t)}`).join(", ")})`
        : kt(v);
    const name = (code) => code[0].toUpperCase() + code.slice(1);
    const lines = [
        "// Generated from shared/i18n by shared/i18n/generate.mjs – don't edit by hand.",
        "package cz.checkthat.logic",
        "",
        "internal object TextTables {",
        "    /** The languages with texts; the first is the one used for any other. */",
        `    val codes = listOf(${languages.map((x) => kt(x.code)).join(", ")})`,
        "",
        "    /** [code, name], in the order a language picker shows them */",
        `    val names = listOf(${pickers.map((x) => `${kt(x.code)} to ${kt(x.name)}`).join(", ")})`,
        "",
        "    fun table(code: String): Map<String, Any> = when (code) {",
        ...languages.map((x) => `        ${kt(x.code)} -> ${x.code}()`),
        "        else -> en()",
        "    }",
    ];
    for (const lang of languages) {
        const l = lang.locale;
        const entries = {
            ...lang.app,
            // One text for the widgets and the app
            server: lang.widget.server,
            securityTitle: lang.widget.security_title,
            securityText: lang.widget.security_text,
            repeat: lang.widget.repeat,
            repeatEnd: lang.widget.repeat_end,
            repeatUntil: lang.widget.repeat_until,
            repeatCount: lang.widget.repeat_count,
            "locale.plural": l.plural,
            "locale.ordinal": l.ordinal,
            "locale.ordinalForms": l.ordinalForms,
            ...(l.ordinalFormsF ? { "locale.ordinalFormsF": l.ordinalFormsF } : {}),
            ...(l.ordinalFormsN ? { "locale.ordinalFormsN": l.ordinalFormsN } : {}),
            "locale.clock12": l.clock12 ? "yes" : "",
            "locale.am": l.am || "",
            "locale.pm": l.pm || "",
        };
        for (const key of ["weekdays", "weekdaysShort", "months", "monthsOf", "monthsShort", "date", "dateYear", "dayRange",
            "longDate", "monthTitle", "weekNumber", "tag"])
            entries[`locale.${key}`] = l[key];
        for (const key of ["today", "tomorrow", "afterTomorrow", "before"])
            entries[`recognize.${key}`] = lang.recognize[key];
        lines.push("", `    private fun ${lang.code}(): Map<String, Any> = mapOf(`);
        for (const [key, v] of Object.entries(entries))
            lines.push(`        ${kt(key)} to ${value(v)},`);
        lines.push("    )");
    }
    lines.push("}", "");
    out("android/app/src/main/java/cz/checkthat/logic/TextTables.g.kt", lines.join("\n"));
    void name;
}

// Android: launcher and widget picker
{
    const xml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "\\'").replace(/"/g, '\\"');
    const folder = (code) => (code === "en" ? "values" : `values-${code}`);
    for (const lang of languages) {
        const a = lang.app, l = lang.locale;
        const strings = [
            ["app_name", "CheckThat"],
            ["widget_agenda", a.agenda],
            ["widget_agenda_description", a.widgetAgendaDescription],
            ["widget_countdowns", a.countdowns],
            ["widget_countdowns_description", a.widgetCountdownsDescription],
            ["widget_week", a.week],
            ["widget_week_description", a.widgetWeekDescription],
            ["preview_today", a.today],
            ["preview_item1", `☐  ${a.sampleItems[0]}`],
            ["preview_item2", `☐  ${a.sampleItems[1]}`],
            ["preview_countdown1", `🎂  ${a.sampleCountdowns[0]}`],
            ["preview_countdown2", `🎉  ${a.sampleCountdowns[1]}`],
            ["preview_month", l.months[10][0].toLocaleUpperCase(l.tag) + l.months[10].slice(1)],
            ["preview_weekdays", l.weekdaysShort.join("   ")],
        ].filter(([key]) => lang.code === "en" || key !== "app_name");
        const lines = [
            '<?xml version="1.0" encoding="utf-8"?>',
            "<!-- Generated from shared/i18n by shared/i18n/generate.mjs. Only what Android itself shows",
            "     (launcher, widget picker); the app's own texts are in logic/TextTables.g.kt. -->",
            "<resources>",
            ...strings.map(([key, text]) => `    <string name="${key}"${key === "app_name" ? ' translatable="false"' : ""}>${xml(text)}</string>`),
            "</resources>",
            "",
        ];
        out(`android/app/src/main/res/${folder(lang.code)}/strings.xml`, lines.join("\n"));
    }
    out("android/app/src/main/res/xml/locales_config.xml", [
        '<?xml version="1.0" encoding="utf-8"?>',
        "<!-- Generated from shared/i18n by shared/i18n/generate.mjs. Lets Android 13+ offer a per-app language. -->",
        '<locale-config xmlns:android="http://schemas.android.com/apk/res/android">',
        ...languages.map((x) => `    <locale android:name="${x.code === "sr" ? "sr-Cyrl" : x.code}" />`),
        "</locale-config>",
        "",
    ].join("\n"));
}

// ── write or check ────────────────────────────────────────────
const stale = [];
for (const { path, text } of outputs) {
    const now = existsSync(path) ? readFileSync(path, "utf8") : null;
    if (now === text)
        continue;
    if (check) {
        stale.push(path.slice(root.length + 1));
    } else {
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, text);
    }
}
for (const problem of problems)
    console.error(`  ✗ ${problem}`);
for (const path of stale)
    console.error(`  ✗ ${path} is out of date: node shared/i18n/generate.mjs`);
if (problems.length || stale.length)
    process.exit(1);
if (!check)
    console.log(`${languages.length} languages, ${outputs.length} files`);
