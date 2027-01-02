using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using System.Text.Json.Nodes;

namespace CheckThat.Core;

/// <summary>
/// Everything the widget computes, rewritten from desktop/plasmoid/contents/code/logic.js
/// function by function (same names, same order), so the three clients follow the same
/// rules: date labels and groups, the new item from the add field, ticking off repeating
/// items, edits, countdowns, background calendars and the local copy with its outbox.
/// shared/logic-cases.json holds answers logic.js gave; the tests check
/// that these functions give the same.
///
/// Dates are local times (DateTime of kind Unspecified) in the computer's time zone, like
/// a JavaScript Date read with getHours(); the moment "now" comes in as a DateTimeOffset.
/// </summary>
public sealed partial class Rules(TimeZoneInfo zone, string zoneName)
{
    public static Rules ForThisComputer() => new(TimeZoneInfo.Local, SystemZoneName());

    public TimeZoneInfo Zone { get; } = zone;

    // The IANA name (e.g. "Europe/Prague") the server understands
    public string ZoneName { get; } = zoneName;

    public static readonly string[] Groups = ["overdue", "today", "tomorrow", "week", "later", "nodate"];
    // key → minutes before the start
    static readonly (string Key, int? Value)[] TimedReminders = [("none", null), ("at", 0), ("5", 5), ("15", 15), ("30", 30), ("60", 60), ("1440", 1440)];
    // key → days before, always at 9:00
    static readonly (string Key, int? Value)[] DayReminders = [("none", null), ("day0", 0), ("day1", 1), ("day2", 2)];
    public static readonly int[] CommonTimes = [8 * 60, 9 * 60, 10 * 60, 12 * 60, 14 * 60, 16 * 60, 18 * 60, 20 * 60];
    const string DefaultStripe = "#8F889B";

    static string SystemZoneName()
    {
        var id = TimeZoneInfo.Local.Id;
        if (TimeZoneInfo.TryConvertWindowsIdToIanaId(id, out var iana))
            return iana;
        return id.Contains('/') ? id : "";
    }

    static string T(string lang, string key, IReadOnlyDictionary<string, object>? values = null) => Texts.T(lang, key, values);
    static string T(string lang, string key, string name, object value) => Texts.T(lang, key, name, value);

    // ── dates (all in the computer's own time zone) ────────────────

    static string Pad(int n) => (n < 10 ? "0" : "") + n;

    public static string IsoDay(DateTime date) => date.Year + "-" + Pad(date.Month) + "-" + Pad(date.Day);

    public static DateTime ParseDay(string iso)
    {
        var p = iso.Split('-');
        return new DateTime(int.Parse(p[0], CultureInfo.InvariantCulture), 1, 1)
            .AddMonths(int.Parse(p[1], CultureInfo.InvariantCulture) - 1)
            .AddDays(int.Parse(p[2], CultureInfo.InvariantCulture) - 1);
    }

    public static DateTime AddDays(DateTime date, int days) => date.Date.AddDays(days);


    public static int DayDiff(DateTime a, DateTime b) => (int)Math.Round((a.Date - b.Date).TotalDays);

    public static string ClockText(int minutes) => minutes / 60 + ":" + Pad(minutes % 60);

    static string ClockOf(DateTime date) => ClockText(date.Hour * 60 + date.Minute);

    static int WeekdayOf(DateTime date) => ((int)date.DayOfWeek + 6) % 7;

    static string DateLabel(DateTime date, string lang) =>
        Texts.List(lang, "weekdays")[WeekdayOf(date)] + " " + ShortDate(date, lang);

    /// <summary>The local time of a moment.</summary>
    public DateTime Local(DateTimeOffset moment) => TimeZoneInfo.ConvertTime(moment, Zone).DateTime;

    /// <summary>The moment of a local time. As a JavaScript Date does: a time that comes twice
    /// (clocks going back) is the first one; one that doesn't exist (clocks going forward) is later.</summary>
    public DateTimeOffset Moment(DateTime local)
    {
        local = DateTime.SpecifyKind(local, DateTimeKind.Unspecified);
        if (Zone.IsInvalidTime(local))
        {
            var before = Zone.GetUtcOffset(local.AddHours(-3));
            return new DateTimeOffset(local, before).ToOffset(Zone.GetUtcOffset(local.AddHours(3)));
        }
        if (Zone.IsAmbiguousTime(local))
            return new DateTimeOffset(local, Zone.GetAmbiguousTimeOffsets(local).Max());
        return new DateTimeOffset(local, Zone.GetUtcOffset(local));
    }

    // A local time with its offset, as the server wants it: 2026-11-27T14:00:00+01:00
    public string LocalIso(DateTime date)
    {
        var moment = Moment(date);
        date = moment.DateTime;  // a time that doesn't exist moves on, as in JavaScript
        var offset = (int)moment.Offset.TotalMinutes;
        var sign = offset >= 0 ? "+" : "-";
        offset = Math.Abs(offset);
        return IsoDay(date) + "T" + Pad(date.Hour) + ":" + Pad(date.Minute) + ":" + Pad(date.Second)
            + sign + Pad(offset / 60) + ":" + Pad(offset % 60);
    }

    public static string NowIso(DateTimeOffset now) =>
        now.UtcDateTime.ToString("yyyy-MM-dd'T'HH:mm:ss'Z'", CultureInfo.InvariantCulture);

    /// <summary>
    /// When a record changes again: always later than its last change, a second later
    /// when that was within this second. Stamps have whole seconds, and two versions
    /// with the same updated_at would be taken for one (AfterSent, the server).
    /// </summary>
    public static string StampAfter(string? previous, DateTimeOffset now)
    {
        var stamp = NowIso(now);
        if (previous != null && DateTimeOffset.TryParse(previous, CultureInfo.InvariantCulture, DateTimeStyles.None, out var last)
            && last >= DateTimeOffset.Parse(stamp, CultureInfo.InvariantCulture))
            return NowIso(last.AddSeconds(1));
        return stamp;
    }

    /// <summary>JavaScript's getTime(): milliseconds since 1970.</summary>
    public double Time(DateTime local) => Moment(local).ToUnixTimeMilliseconds();

    // ── items ──────────────────────────────────────────────────────

    sealed record Moments(bool AllDay, DateTime Start, DateTime? End);

    Moments? MomentsOf(JsonObject item)
    {
        var start = J.Str(item["start"]);
        if (string.IsNullOrEmpty(start))
            return null;
        var allDay = J.Truthy(item["all_day"]);
        var end = J.Str(item["end"]);
        // (unreadable dates, which logic.js would show as 'NaN', count as none)
        var from = allDay ? TryDay(start) : TryMoment(start);
        if (from == null)
            return null;
        return new Moments(allDay, from.Value, string.IsNullOrEmpty(end) ? null : allDay ? TryDay(end) : TryMoment(end));
    }

    static readonly Regex IsoDayPattern = new("^[0-9]{4}-[0-9]{2}-[0-9]{2}$");

    static DateTime? TryDay(string text) => IsoDayPattern.IsMatch(text) ? InRange(() => ParseDay(text)) : null;

    DateTime? TryMoment(string text) =>
        DateTimeOffset.TryParse(text, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var moment) ? InRange(() => Local(moment)) : null;

    // Null for a date outside the years .NET knows (1–9999)
    static DateTime? InRange(Func<DateTime> date)
    {
        try
        {
            return date();
        }
        catch (ArgumentOutOfRangeException)
        {
            return null;
        }
    }

    // The moment an item is filed under: its start, or its end once it has begun
    DateTime? WhenOf(JsonObject item, DateTime now)
    {
        var m = MomentsOf(item);
        if (m == null)
            return null;
        return m.End != null && m.Start <= now ? m.End : m.Start;
    }

    static string ShortDate(DateTime date, string lang) => Texts.FormatDate(T(lang, "fmt_date"), date, lang);

    static Label ShortPoint(DateTime when, DateTime now, bool allDay, string lang)
    {
        var diff = DayDiff(when, now);
        var clock = allDay ? "" : ClockOf(when);
        string WithClock(string text) => clock != "" ? text + " " + clock : text;
        if (diff == -1)
            return new Label(T(lang, "yesterday"), "overdue");
        if (diff < 0)
            return new Label(ShortDate(when, lang), "overdue");
        if (diff == 0)
            return new Label(clock != "" ? clock : T(lang, "today"), "today");
        if (diff == 1)
            return new Label(WithClock(T(lang, "tomorrow")), "");
        if (diff < 7)
        {
            // 'po 14:00' for a time; a day alone needs its date: 'st 2. 12.'
            var weekday = Texts.List(lang, "weekdays")[WeekdayOf(when)];
            return new Label(clock != "" ? weekday + " " + clock : weekday + " " + ShortDate(when, lang), "");
        }
        return new Label(WithClock(ShortDate(when, lang)), "");
    }

    /// <summary>The short date on the right of a row: '24. 11.' (red), '16:00' (today), 'Zítra 10:00', 'po 14:00', …</summary>
    public Label ShortLabel(JsonObject item, DateTimeOffset now, string lang) => ShortLabel(item, Local(now), lang);

    Label ShortLabel(JsonObject item, DateTime now, string lang)
    {
        var m = MomentsOf(item);
        if (m == null)
            return new Label("", "");
        if (m.End is { } end && IsoDay(end) != IsoDay(m.Start))
        {
            if (now < m.Start)
            {
                var first = ShortPoint(m.Start, now, true, lang);
                return new Label(first.Text + " – " + ShortPoint(end, now, true, lang).Text, first.Tone);
            }
            // Under way: until when ('do 30. 12.'; 'do Zítra' wouldn't read right)
            var last = ShortPoint(end, now, m.AllDay, lang);
            if (last.Tone == "overdue")
                return last;
            var endText = ShortDate(end, lang) + (m.AllDay ? "" : " " + ClockOf(end));
            return new Label(T(lang, "until", "when", endText), last.Tone);
        }
        return ShortPoint(WhenOf(item, now)!.Value, now, m.AllDay, lang);
    }

    public string GroupOf(JsonObject item, DateTimeOffset now) => GroupOf(item, Local(now));

    string GroupOf(JsonObject item, DateTime now)
    {
        var when = WhenOf(item, now);
        if (when == null)
            return "nodate";
        var diff = DayDiff(when.Value, now);
        return diff < 0 ? "overdue" : diff == 0 ? "today" : diff == 1 ? "tomorrow" : diff < 8 ? "week" : "later";
    }

    static bool IsOpen(JsonObject item) => !J.Truthy(item["done_at"]) && !J.Truthy(item["deleted_at"]);

    // ── visibility: how far ahead the lists and the calendar show ──

    static readonly string[] AllRanges = ["short", "week", "month", "all"];

    /// <summary>Tasks: today and tomorrow, 7 days, 30 days, all; background calendars also "none".</summary>
    public static string[] Ranges(bool background) => background ? ["none", .. AllRanges] : AllRanges;

    public static string RangeText(string range, string lang) => T(lang, range switch
    {
        "none" => "rangeOff",
        "short" => "rangeShort",
        "week" => "rangeWeek",
        "month" => "rangeMonth",
        _ => "rangeAll"
    });

    /// <summary>The last day a range shows; null: no limit.</summary>
    static DateTime? RangeEnd(string range, DateTime now) => range switch
    {
        "short" => AddDays(now.Date, 1),
        "week" => AddDays(now.Date, 7),
        "month" => AddDays(now.Date, 30),
        _ => null
    };

    // Overdue ones always show, those without a date only in "all"
    List<Row> OpenTasks(Dictionary<string, JsonObject> items, DateTime now, string lang, string range, IReadOnlyList<Tick> ticks)
    {
        var last = RangeEnd(range, now);
        var rows = new List<Row>();
        void Add(JsonObject item, Tick? tick)
        {
            var when = WhenOf(item, now);
            if (last != null && (when == null || when.Value.Date > last))
                return;
            var label = ShortLabel(item, now, lang);
            var next = tick != null ? NextText(tick.After, now, lang) : "";
            rows.Add(new Row
            {
                Key = tick?.Key ?? RowKey(item),
                TaskId = J.Text(item["id"]),
                Title = J.Text(item["title"]),
                Date = next != "" ? next : label.Text,
                Tone = next != "" ? "" : label.Tone,
                Note = J.Text(item["notes"]).Split('\n')[0].Trim(),
                Group = GroupOf(item, now),
                Order = when != null ? Time(when.Value) : double.PositiveInfinity,
                Stripe = "",
                Done = tick != null
            });
        }
        // The ticked ones stay as they were; one reopened elsewhere meanwhile isn't there twice
        foreach (var tick in ticks)
            Add(tick.Before, tick);
        foreach (var item in items.Values)
            if (IsOpen(item) && ticks.All(tick => tick.Key != RowKey(item)))
                Add(item, null);
        return SortRows(rows);
    }

    static List<Row> SortRows(List<Row> rows) =>
        rows.OrderBy(r => Array.IndexOf(Groups, r.Group))
            .ThenBy(r => r.Order)
            .ThenBy(r => r.Place)
            .ThenBy(r => r.Title, StringComparer.InvariantCulture)
            .ToList();

    /// <summary>The list: the open items and, when shown, the background events still to come.</summary>
    /// <param name="ticks">What was ticked off here and can still be taken back, see <see cref="TickOff"/>.</param>
    public List<Row> ListRows(Dictionary<string, JsonObject> items, Dictionary<string, JsonObject> calendars,
                              Dictionary<string, CalendarEvents> events, DateTimeOffset now, string lang, string taskRange, string backgroundRange,
                              IReadOnlyList<Tick>? ticks = null)
    {
        var local = Local(now);
        var rows = OpenTasks(items, local, lang, taskRange, ticks ?? []);
        return backgroundRange == "none" ? rows : SortRows(rows.Concat(BackgroundRows(calendars, events, local, lang, backgroundRange)).ToList());
    }

    /// <summary>For the tooltip: 'Prošlé 1 · Dnes 2'.</summary>
    public static string Summary(IReadOnlyDictionary<string, int> counts, string lang)
    {
        var parts = new List<string>();
        for (var i = 0; i < 3; i++)
            if (counts.GetValueOrDefault(Groups[i]) != 0)
                parts.Add(T(lang, "group_" + Groups[i]) + " " + counts[Groups[i]]);
        if (parts.Count > 0)
            return string.Join(" · ", parts);
        return T(lang, counts.GetValueOrDefault("week") + counts.GetValueOrDefault("later") + counts.GetValueOrDefault("nodate") != 0
            ? "nothing_soon" : "empty");
    }

    /// <summary>What the list shows: a folded group keeps only an empty stand-in row, so its heading stays.</summary>
    public static List<Row> VisibleRows(IEnumerable<Row> rows, IReadOnlyDictionary<string, bool>? collapsed)
    {
        var shown = new List<Row>();
        var standIn = new HashSet<string>();
        foreach (var row in rows)
        {
            if (collapsed != null && collapsed.GetValueOrDefault(row.Group))
            {
                if (standIn.Add(row.Group))
                    shown.Add(new Row { Group = row.Group, Placeholder = true });
                continue;
            }
            shown.Add(row with { Placeholder = false });
        }
        return shown;
    }

    /// <summary>The rows with one for every heading before its group (a folded group has only that): the heading's
    /// group or "", the row or null, and what tells them apart between two fillings.</summary>
    public static List<(string Key, string Heading, Row? Row)> Listed(IEnumerable<Row> rows)
    {
        var all = new List<(string, string, Row?)>();
        var group = "";
        foreach (var row in rows)
        {
            if (row.Group != group)
            {
                group = row.Group;
                all.Add(("group:" + group, group, null));
            }
            if (!row.Placeholder)
                all.Add((row.Key, "", row));
        }
        return all;
    }

    /// <summary>How a list becomes another, so that only what changed moves: "remove" at, "insert" at, "move" at → to,
    /// in the order to be done. Keys, each at most once.</summary>
    public static List<(string Op, int At, int To)> ListChanges(IEnumerable<string> before, IEnumerable<string> after)
    {
        var changes = new List<(string, int, int)>();
        var wanted = after.ToList();
        var places = new Dictionary<string, int>();
        for (var i = 0; i < wanted.Count; i++)
            places[wanted[i]] = i;
        var now = before.ToList();
        for (var i = now.Count - 1; i >= 0; i--)
        {
            if (places.ContainsKey(now[i]))
                continue;
            changes.Add(("remove", i, 0));
            now.RemoveAt(i);
        }
        for (var i = 0; i < wanted.Count;)
        {
            if (i < now.Count && now[i] == wanted[i])
            {
                i++;
                continue;
            }
            var at = i < now.Count ? now.IndexOf(wanted[i], i) : -1;
            if (at < 0)
            {
                changes.Add(("insert", i, 0));
                now.Insert(i, wanted[i]);
                continue;
            }
            // (when the one before it goes further down, one row moves, not all under it)
            var (from, to) = at == i + 1 && now.Count > i + 2 ? (i, Math.Max(i + 1, Math.Min(places[now[i]], now.Count - 1))) : (at, i);
            changes.Add(("move", from, to));
            var key = now[from];
            now.RemoveAt(from);
            now.Insert(to, key);
        }
        // (left only when a key was there twice)
        for (var i = now.Count - 1; i >= wanted.Count; i--)
            changes.Add(("remove", i, 0));
        return changes;
    }

    /// <summary>The user's own open items per group (background events don't count: not in the badge, not in the headings).</summary>
    public static Dictionary<string, int> GroupCounts(IEnumerable<Row> rows)
    {
        var counts = Groups.ToDictionary(g => g, _ => 0);
        foreach (var row in rows)
            if (string.IsNullOrEmpty(row.Stripe) && !row.Done)
                counts[row.Group] += 1;
        return counts;
    }

    // ── the add field ──────────────────────────────────────────────

    public static List<string> ReminderOptions(bool hasTime) =>
        (hasTime ? TimedReminders : DayReminders).Select(o => o.Key).ToList();

    public static bool ValidReminder(string key, bool hasTime) => ReminderOptions(hasTime).Contains(key);

    /// <summary>The choices for a form that opened as <paramref name="first"/>: its reminder from TickTick ("other")
    /// is one of them while the item keeps the kind of time it came with.</summary>
    public static List<string> ReminderChoices(ItemForm form, ItemForm first)
    {
        var keys = ReminderOptions(form.Minutes >= 0);
        if (first.Reminder == "other" && first.Minutes >= 0 == form.Minutes >= 0)
            keys.Add("other");
        return keys;
    }

    public static string ReminderLabel(string key, string lang) => key switch
    {
        "none" => T(lang, "reminder_none"),
        "at" => T(lang, "reminder_at"),
        "60" => T(lang, "reminder_hour"),
        "1440" => T(lang, "reminder_day"),
        "day0" => T(lang, "reminder_day0"),
        "day1" => T(lang, "reminder_day1"),
        "day2" => T(lang, "reminder_day2"),
        "other" => T(lang, "reminder_other"),
        _ => T(lang, "reminder_minutes", "n", key)
    };

    public string PickedLabel(string day, int minutes, DateTimeOffset today, string lang)
    {
        if (string.IsNullOrEmpty(day))
            return "";
        var label = DayLabel(day, today, lang);
        return minutes >= 0 ? label + " " + ClockText(minutes) : label;
    }

    public string DayLabel(string day, DateTimeOffset today, string lang)
    {
        var date = ParseDay(day);
        var diff = DayDiff(date, Local(today));
        if (diff == 0)
            return T(lang, "today");
        if (diff == 1)
            return T(lang, "tomorrow");
        return DateLabel(date, lang);
    }

    /// <summary>A time picked without a day: the next time it comes, today or tomorrow.</summary>
    public string DayForClock(int minutes, DateTimeOffset now)
    {
        var local = Local(now);
        var nowMinutes = local.Hour * 60 + local.Minute;
        return IsoDay(minutes > nowMinutes ? local : AddDays(local, 1));
    }

    /// <summary>The new item's fields: title, start, all_day, tz, reminders. With <paramref name="more"/>
    /// (the form) also what only the form has: end, rrule, notes.</summary>
    public JsonObject BuildFields(string title, string day, int minutes, string reminder, string? zoneName = null, ItemForm? more = null)
    {
        var fields = StartFields(title, day, minutes, reminder, zoneName);
        if (more == null)
            return fields;
        var dated = !string.IsNullOrEmpty(day);
        fields["end"] = null;
        if (dated && more.EndDay != "")
        {
            // Never before the start
            var (endDay, endMinutes) = EndBeforeStart(day, minutes, more.EndDay, more.EndMinutes) ? (day, minutes) : (more.EndDay, more.EndMinutes);
            fields["end"] = minutes < 0 ? endDay : PointIso(endDay, Math.Max(0, endMinutes));
        }
        fields["rrule"] = dated && more.Rrule != "" ? RuleFrom(more.Rrule, day) : null;
        fields["notes"] = more.Notes.Trim();
        return fields;
    }

    string PointIso(string day, int minutes) => LocalIso(ParseDay(day).AddMinutes(minutes));

    JsonObject StartFields(string title, string day, int minutes, string reminder, string? zoneName)
    {
        var fields = new JsonObject
        {
            ["title"] = title.Trim(),
            ["start"] = null,
            ["all_day"] = false,
            ["tz"] = string.IsNullOrEmpty(zoneName) ? ZoneName : zoneName,
            ["reminders"] = new JsonArray()
        };
        if (string.IsNullOrEmpty(day))
            return fields;
        if (minutes < 0)
        {
            fields["start"] = day;
            fields["all_day"] = true;
            foreach (var (key, value) in DayReminders)
                if (key == reminder && value != null)
                    fields["reminders"] = new JsonArray(new JsonObject { ["kind"] = "day", ["days_before"] = value, ["at"] = "09:00" });
            return fields;
        }
        fields["start"] = PointIso(day, minutes);
        foreach (var (key, value) in TimedReminders)
            if (key == reminder && value != null)
                fields["reminders"] = new JsonArray(new JsonObject { ["kind"] = "before", ["minutes"] = value });
        return fields;
    }

    // ── the day and time in the text, the same rules as android/…/logic/Recognize.kt ──

    sealed record Token(int From, int To, int? Days, int Minutes);

    // Lower case letter by letter, so that places in it are places in the text
    static string Lowered(string text) => string.Concat(text.Select(c => c == 'İ' ? 'i' : char.ToLowerInvariant(c)));

    static List<string> RecognizeWords(string lang, string key) =>
        Texts.List(lang, key).Concat(Texts.List("en", key)).Select(Lowered).Distinct().ToList();

    const string NotInNumber = @"(?<![0-9.:])";
    const string WordEnd = @"(?![\p{L}0-9])";
    static readonly Regex AmPm = new(NotInNumber + @"(1[0-2]|0?[1-9])(?:[.:]([0-5][0-9]))?\s?([ap])\.?m\.?" + WordEnd);
    static readonly Regex Clock = new(NotInNumber + @"([01]?[0-9]|2[0-3])[.:]([0-5][0-9])(?![0-9.:])");
    static readonly Regex Hours = new(@"(?<![0-9.:\p{L}])([01]?[0-9]|2[0-3])\s?h([0-5][0-9])?" + WordEnd);
    static readonly Regex Dash = new(@"^\s*[–—→-]\s*$");

    /// <summary>
    /// The day (today, tomorrow, the day after; in the widget's language and in English) and the time or
    /// a range of times in the text. What was recognised is left out of the title.
    /// </summary>
    /// <param name="onDay">The day of a time that stands alone (the day open in the calendar); else the next time it comes.</param>
    public Recognized Recognize(string text, DateTimeOffset now, string lang, string onDay = "")
    {
        var low = Lowered(text);
        var tokens = new List<Token>();
        void Add(int from, int length, int? days, int minutes)
        {
            var to = from + length;
            if (!tokens.Any(t => t.From < to && from < t.To))
                tokens.Add(new Token(from, to, days, minutes));
        }

        // The words, the longest first: 'day after tomorrow' before 'tomorrow'
        var words = new List<(string Word, int Days)>();
        foreach (var (key, days) in new[] { ("rec_today", 0), ("rec_tomorrow", 1), ("rec_after_tomorrow", 2) })
            words.AddRange(RecognizeWords(lang, key).Select(w => (w, days)));
        words = words.OrderByDescending(w => w.Word.Length).ThenBy(w => w.Days).ToList();
        for (var i = 0; i < low.Length; i++)
        {
            if (i > 0 && char.IsLetterOrDigit(low[i - 1]))
                continue;
            foreach (var (word, days) in words)
            {
                var end = i + word.Length;
                if (string.CompareOrdinal(low, i, word, 0, word.Length) != 0 || (end < low.Length && char.IsLetterOrDigit(low[end])))
                    continue;
                Add(i, word.Length, days, -1);
                i = end - 1;
                break;
            }
        }
        static int N(Match m, int group) => m.Groups[group].Success ? int.Parse(m.Groups[group].Value, CultureInfo.InvariantCulture) : 0;
        foreach (Match m in AmPm.Matches(low))
            Add(m.Index, m.Length, null, (N(m, 1) % 12 + (m.Groups[3].Value == "p" ? 12 : 0)) * 60 + N(m, 2));
        foreach (Match m in Clock.Matches(low))
            Add(m.Index, m.Length, null, N(m, 1) * 60 + N(m, 2));
        foreach (Match m in Hours.Matches(low))
            Add(m.Index, m.Length, null, N(m, 1) * 60 + N(m, 2));
        tokens = tokens.OrderBy(t => t.From).ToList();

        // The first day word; the first time, and the end when a dash leads from it to the next one
        int dayWord = -1, start = -1, endAt = -1;
        var used = new List<Token>();
        for (var k = 0; k < tokens.Count; k++)
        {
            var token = tokens[k];
            if (token.Days != null)
            {
                if (dayWord < 0)
                {
                    dayWord = token.Days.Value;
                    used.Add(token);
                }
            }
            else if (start < 0)
            {
                start = token.Minutes;
                used.Add(token);
            }
            else if (endAt < 0 && ReferenceEquals(tokens[k - 1], used[^1]) && tokens[k - 1].Days == null
                     && Dash.IsMatch(low[tokens[k - 1].To..token.From]))
            {
                endAt = token.Minutes;
                used.Add(new Token(tokens[k - 1].To, token.From, null, -1));
                used.Add(token);
            }
        }

        var day = dayWord >= 0 ? IsoDay(AddDays(Local(now), dayWord)) : start < 0 ? "" : onDay != "" ? onDay : DayForClock(start, now);
        // An end before the start is the next morning (a night shift)
        var endDay = endAt < 0 ? "" : endAt < start ? IsoDay(AddDays(ParseDay(day), 1)) : day;
        return new Recognized(WithoutTokens(text, low, used, lang), day, start, endDay, endAt);
    }

    static string WithoutTokens(string text, string low, List<Token> used, string lang)
    {
        var kept = text.ToCharArray();
        var before = RecognizeWords(lang, "rec_before").OrderByDescending(w => w.Length).ToList();
        foreach (var token in used)
        {
            Array.Fill(kept, ' ', token.From, token.To - token.From);
            // 'v', 've', 'at', 'um', 'à'… right before what was recognised go with it
            var left = low[..token.From].TrimEnd();
            if (left.Length == token.From)
                continue;
            foreach (var word in before)
            {
                var from = left.Length - word.Length;
                if (from < 0 || !left.EndsWith(word, StringComparison.Ordinal) || (from > 0 && char.IsLetterOrDigit(left[from - 1])))
                    continue;
                Array.Fill(kept, ' ', from, word.Length);
                break;
            }
        }
        return Regex.Replace(new string(kept), @"\s+", " ").Trim().Trim('-', '–', '—', '→', ',', '·', ':').Trim();
    }

    // ── the local copy and the outbox ──────────────────────────────

    public JsonObject NewItem(JsonObject fields, DateTimeOffset now)
    {
        var stamp = NowIso(now);
        var item = new JsonObject
        {
            ["id"] = Guid.NewGuid().ToString(), ["title"] = "", ["notes"] = "", ["start"] = null, ["end"] = null,
            ["all_day"] = false, ["tz"] = ZoneName, ["rrule"] = null, ["reminders"] = new JsonArray(), ["done_at"] = null,
            ["created_at"] = stamp, ["updated_at"] = stamp, ["deleted_at"] = null
        };
        foreach (var (key, value) in fields)
            item[key] = value?.DeepClone();
        return item;
    }

    /// <summary>Ticking off: a repeating item moves on to its next occurrence, only the last one closes it.</summary>
    public JsonObject DoneVersion(JsonObject item, DateTimeOffset now)
    {
        var done = J.CopyOf(item);
        var next = NextOccurrence(item);
        if (next != null)
        {
            done["start"] = next["start"]?.DeepClone();
            done["end"] = next["end"]?.DeepClone();
            done["rrule"] = next["rrule"]?.DeepClone();
            done["done_at"] = null;
            done["updated_at"] = StampAfter(J.Str(item["updated_at"]), now);
            return done;
        }
        var stamp = StampAfter(J.Str(item["updated_at"]), now);
        done["done_at"] = stamp;
        done["updated_at"] = stamp;
        return done;
    }

    /// <summary>Not done after all: the tick of an item in the calendar taken off.</summary>
    public static JsonObject ReopenedVersion(JsonObject item, DateTimeOffset now)
    {
        var open = J.CopyOf(item);
        open["done_at"] = null;
        open["updated_at"] = StampAfter(J.Str(item["updated_at"]), now);
        return open;
    }

    // ── repeating items (iCalendar RRULE), the same rules as android/…/logic/Repeat.kt ──

    static readonly string[] DayCodes = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];

    sealed record ByDay(int Nth, int Wd);

    sealed record Rule(string Freq, int Interval, int? Count, DateTime? Until, List<ByDay> ByDay,
                       List<int> ByMonthDay, List<int> ByMonth, List<int> BySetPos);

    static List<(string Key, string Value)> RuleParts(string text)
    {
        if (text.StartsWith("RRULE:", StringComparison.Ordinal))
            text = text[6..];
        return text.Split(';').Where(p => p.IndexOf('=') > 0)
            .Select(p => { var i = p.IndexOf('='); return (p[..i].ToUpperInvariant(), p[(i + 1)..]); }).ToList();
    }

    // JavaScript's parseInt: the leading number (a huge one as the largest int), or null
    static int? ParseInt(string text)
    {
        var match = Regex.Match(text, @"^\s*([+-]?[0-9]+)");
        return match.Success && double.TryParse(match.Groups[1].Value, NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out var n)
            ? (int)Math.Clamp(n, -int.MaxValue, int.MaxValue) : null;
    }

    // Null for rules that can't be repeated here (then ticking closes the item)
    Rule? ParseRule(string? text)
    {
        if (string.IsNullOrEmpty(text))
            return null;
        var v = new Dictionary<string, string>();
        foreach (var (key, value) in RuleParts(text))
            v[key] = value;
        var freq = v.GetValueOrDefault("FREQ");
        if (freq is not ("DAILY" or "WEEKLY" or "MONTHLY" or "YEARLY"))
            return null;
        List<int> Ints(string key) => v.GetValueOrDefault(key, "").Split(',').Select(ParseInt)
            .Where(x => x is not null and not 0).Select(x => x!.Value).ToList();
        DateTime? until = null;
        var u = v.GetValueOrDefault("UNTIL", "");
        if (Regex.IsMatch(u, "^[0-9]{8}"))
        {
            int N(int from, int length) => int.Parse(u.Substring(from, length), CultureInfo.InvariantCulture);
            var utc = Regex.IsMatch(u, "^[0-9]{8}T[0-9]{6}Z$");
            until = InRange(() => utc
                ? Local(new DateTimeOffset(N(0, 4), 1, 1, 0, 0, 0, TimeSpan.Zero)
                    .AddMonths(N(4, 2) - 1).AddDays(N(6, 2) - 1).AddHours(N(9, 2)).AddMinutes(N(11, 2))).Date
                : new DateTime(N(0, 4), 1, 1).AddMonths(N(4, 2) - 1).AddDays(N(6, 2) - 1));
            if (until == null && N(0, 4) == 0)  // (the year 0 is over; one past 9999 never comes)
                until = DateTime.MinValue;
        }
        var byDay = v.GetValueOrDefault("BYDAY", "").Split(',').Select(c =>
        {
            c = c.Trim().ToUpperInvariant();
            var wd = c.Length >= 2 ? Array.IndexOf(DayCodes, c[^2..]) : -1;
            int? nth = c.Length > 2 ? ParseInt(c[..^2]) : 0;
            return wd < 0 || nth == null ? null : new ByDay(nth.Value, wd);
        }).OfType<ByDay>().ToList();
        int? count = null;
        if (!string.IsNullOrEmpty(v.GetValueOrDefault("COUNT")))
            count = ParseInt(v["COUNT"]);
        return new Rule(
            freq,
            Math.Max(1, ParseInt(v.GetValueOrDefault("INTERVAL", "1")) is { } interval and not 0 ? interval : 1),
            count,
            until,
            byDay,
            Ints("BYMONTHDAY").Where(x => x >= -31 && x <= 31).ToList(),
            Ints("BYMONTH").Where(x => x >= 1 && x <= 12).ToList(),
            Ints("BYSETPOS"));
    }

    static List<DateTime> SortDays(IEnumerable<DateTime> days) => days.Distinct().Order().ToList();

    static int DaysIn(int year, int month0) => DateTime.DaysInMonth(year, month0 + 1);

    // The days of a month (month 0-based) that a rule picks
    static List<DateTime> DaysOfMonth(int year, int month0, List<ByDay> byDayList, List<int> byMonthDay, DateTime start)
    {
        var length = DaysIn(year, month0);
        var monthDays = byMonthDay.Select(d => d < 0 ? length + 1 + d : d).Where(d => d >= 1 && d <= length).ToList();
        var days = new List<DateTime>();
        if (byDayList.Count > 0)
        {
            foreach (var b in byDayList)
            {
                var all = new List<DateTime>();
                for (var d = 1; d <= length; d++)
                    if (WeekdayOf(new DateTime(year, month0 + 1, d)) == b.Wd)
                        all.Add(new DateTime(year, month0 + 1, d));
                if (b.Nth == 0)
                    days.AddRange(all);
                else if (b.Nth > 0 && b.Nth - 1 < all.Count)
                    days.Add(all[b.Nth - 1]);
                else if (b.Nth < 0 && all.Count + b.Nth >= 0)
                    days.Add(all[all.Count + b.Nth]);
            }
            if (monthDays.Count > 0)
                days = days.Where(d => monthDays.Contains(d.Day)).ToList();
        }
        else if (monthDays.Count > 0)
        {
            days = monthDays.Select(d => new DateTime(year, month0 + 1, d)).ToList();
        }
        else if (start.Day <= length)
        {
            days = [new DateTime(year, month0 + 1, start.Day)];
        }
        return SortDays(days);
    }

    static List<DateTime> SetPos(List<DateTime> days, Rule rule)
    {
        if (rule.BySetPos.Count == 0)
            return days;
        return SortDays(rule.BySetPos
            .Select(p => p > 0 ? (p - 1 < days.Count ? days[p - 1] : (DateTime?)null) : (days.Count + p >= 0 ? days[days.Count + p] : null))
            .OfType<DateTime>());
    }

    // The candidate days of the k-th period (day, week, month, year) from the start's
    static List<DateTime> PeriodDays(Rule rule, DateTime start, int k)
    {
        var step = k * rule.Interval;
        List<DateTime> days;
        if (rule.Freq == "DAILY")
        {
            var day = AddDays(start, step);
            var ok = (rule.ByDay.Count == 0 || rule.ByDay.Any(b => b.Wd == WeekdayOf(day)))
                && (rule.ByMonthDay.Count == 0 || DaysOfMonth(day.Year, day.Month - 1, [], rule.ByMonthDay, start).Contains(day));
            days = ok ? [day] : [];
        }
        else if (rule.Freq == "WEEKLY")
        {
            var monday = AddDays(start, -WeekdayOf(start) + 7 * step);
            var wds = rule.ByDay.Count > 0 ? rule.ByDay.Select(b => b.Wd).ToList() : [WeekdayOf(start)];
            days = SetPos(SortDays(wds.Select(wd => AddDays(monday, wd))), rule);
        }
        else if (rule.Freq == "MONTHLY")
        {
            var first = new DateTime(start.Year, 1, 1).AddMonths(start.Month - 1 + step);
            days = SetPos(DaysOfMonth(first.Year, first.Month - 1, rule.ByDay, rule.ByMonthDay, start), rule);
        }
        else
        {
            var year = start.Year + step;
            var months = rule.ByMonth.Count > 0 ? rule.ByMonth.Order().ToList() : [start.Month];
            days = [];
            foreach (var mo in months)
                days.AddRange(DaysOfMonth(year, mo - 1, rule.ByDay, rule.ByMonthDay, start));
            return SetPos(days, rule);
        }
        if (rule.ByMonth.Count > 0)
            days = days.Where(d => rule.ByMonth.Contains(d.Month)).ToList();
        return days;
    }

    // The k-th period is past the years .NET can count with
    static bool OutOfYears(Rule rule, DateTime start, int k)
    {
        var days = rule.Freq switch { "DAILY" => 1, "WEEKLY" => 7, "MONTHLY" => 31, _ => 366 };
        return start.Year + (double)k * rule.Interval * days / 365 > 9000;
    }

    // The first occurrence after the start, or null
    static DateTime? NextRepeatDay(Rule rule, DateTime start)
    {
        if (rule.Count != null && rule.Count <= 1)
            return null;
        for (int k = 0, misses = 0; misses < 5000; k++)
        {
            if (OutOfYears(rule, start, k))
                return null;
            var days = PeriodDays(rule, start, k).Where(d => d > start).ToList();
            if (days.Count == 0)
            {
                misses++;
                continue;
            }
            var day = days[0];
            if (rule.Until != null && day > rule.Until)
                return null;
            return day;
        }
        return null;
    }

    /// <summary>The item moved to its next occurrence ({start, end, rrule}), or null when it doesn't repeat (any more).</summary>
    public JsonObject? NextOccurrence(JsonObject item)
    {
        var rrule = J.Str(item["rrule"]);
        var rule = ParseRule(rrule);
        var m = MomentsOf(item);
        if (rule == null || m == null)
            return null;
        var startDay = m.Start.Date;
        var found = NextRepeatDay(rule, startDay);
        if (found == null)
            return null;
        var day = found.Value;
        string Shift(DateTime date)
        {
            var d = AddDays(day, DayDiff(date, startDay));
            return m.AllDay ? IsoDay(d) : LocalIso(d.Add(date.TimeOfDay));
        }
        if (rule.Count != null)
            rrule = string.Join(";", RuleParts(rrule!).Select(p => p.Key + "=" + (p.Key == "COUNT" ? (rule.Count - 1)?.ToString(CultureInfo.InvariantCulture) : p.Value)));
        return new JsonObject { ["start"] = Shift(m.Start), ["end"] = m.End != null ? Shift(m.End.Value) : null, ["rrule"] = rrule };
    }

    // The moments moved to start on another day, at the same time and as long as before
    static Moments ShiftedTo(Moments m, DateTime day)
    {
        DateTime Shift(DateTime date) => AddDays(day, DayDiff(date, m.Start)).Add(date.TimeOfDay);
        return new Moments(m.AllDay, Shift(m.Start), m.End != null ? Shift(m.End.Value) : null);
    }

    // The days a rule repeats on up to `last`: the start's first (always, as in iCalendar)
    static List<DateTime> RepeatDays(Rule rule, DateTime start, DateTime last)
    {
        var days = new List<DateTime>();
        if (start > last)
            return days;
        days.Add(start);
        for (int k = 0, misses = 0; misses < 5000 && k < 50000; k++)
        {
            if (OutOfYears(rule, start, k))
                return days;
            var next = PeriodDays(rule, start, k).Where(d => d > start).ToList();
            misses = next.Count == 0 ? misses + 1 : 0;
            foreach (var day in next)
            {
                if (day > last || day > rule.Until || days.Count >= rule.Count)
                    return days;
                days.Add(day);
            }
        }
        return days;
    }

    // ── the repeat in the form ─────────────────────────────────────

    /// <summary>What the form shows for a rule.</summary>
    public RepeatForm RepeatForm(string? rrule)
    {
        var rule = ParseRule(rrule);
        if (rule == null)
            return new RepeatForm { Choice = string.IsNullOrEmpty(rrule) ? "never" : "custom" };
        var simple = RuleParts(rrule!).All(p => p.Key is "FREQ" or "WKST" or "UNTIL" or "COUNT" || p is ("INTERVAL", "1"));
        return new RepeatForm
        {
            Choice = simple ? rule.Freq : "custom",
            Freq = rule.Freq,
            Interval = rule.Interval,
            Weekdays = rule.ByDay.Where(b => b.Nth == 0).Select(b => b.Wd).Order().ToList(),
            Until = rule.Until != null ? IsoDay(rule.Until.Value) : "",
            Count = rule.Count ?? 0
        };
    }

    public static string? SimpleRule(string choice) =>
        choice is "DAILY" or "WEEKLY" or "MONTHLY" or "YEARLY" ? "FREQ=" + choice : null;

    /// <summary>Every <paramref name="interval"/> days, weeks, months or years; weeks on the weekdays (0 = Monday).</summary>
    public static string CustomRule(string freq, int interval, IEnumerable<int> weekdays)
    {
        var days = freq == "WEEKLY" ? weekdays.Order().Select(wd => DayCodes[wd]).ToList() : [];
        return "FREQ=" + freq + (interval > 1 ? ";INTERVAL=" + interval.ToString(CultureInfo.InvariantCulture) : "")
            + (days.Count > 0 ? ";BYDAY=" + string.Join(",", days) : "");
    }

    /// <summary>The rule ending on a day ("2026-11-30"), after <paramref name="count"/> occurrences, or never
    /// ("" and 0); the rest of it stays, also what the form doesn't know.</summary>
    public static string? WithRuleEnd(string? rrule, string until, int count)
    {
        if (string.IsNullOrEmpty(rrule))
            return null;
        var parts = RuleParts(rrule).Where(p => p.Key is not ("UNTIL" or "COUNT")).ToList();
        if (until != "")
            parts.Add(("UNTIL", until.Replace("-", "")));
        else if (count > 0)
            parts.Add(("COUNT", count.ToString(CultureInfo.InvariantCulture)));
        return string.Join(";", parts.Select(p => p.Key + "=" + p.Value));
    }

    // The rule for an item that starts on `day`: it doesn't end before that
    string RuleFrom(string rrule, string day)
    {
        var until = RepeatForm(rrule).Until;
        return until != "" && string.CompareOrdinal(until, day) < 0 ? WithRuleEnd(rrule, day, 0)! : rrule;
    }

    /// <summary>What the repeat panel shows for the rule of an item that starts on <paramref name="day"/>:
    /// RepeatForm's fields, only a week with picked days is "WEEKLY" here.</summary>
    public RepeatForm RepeatPanel(string? rrule, string day)
    {
        var panel = RepeatForm(rrule);
        if (panel.Choice == "custom")
        {
            var rule = ParseRule(rrule);
            var onlyDays = rule is { Freq: "WEEKLY", Interval: 1 } && panel.Weekdays.Count == rule.ByDay.Count
                && RuleParts(rrule!).All(p => p.Key is "FREQ" or "INTERVAL" or "BYDAY" or "WKST" or "UNTIL" or "COUNT");
            panel = onlyDays ? panel with { Choice = "WEEKLY" } : panel with { Kept = WithRuleEnd(rrule, "", 0)! };
        }
        return panel.Weekdays.Count > 0 ? panel : panel with { Weekdays = [WeekdayOf(ParseDay(day))] };
    }

    /// <summary>A weekday picked or left out; one always stays.</summary>
    public static RepeatForm PanelWithWeekday(RepeatForm panel, int weekday)
    {
        var others = panel.Weekdays.Where(wd => wd != weekday).ToList();
        if (others.Count == panel.Weekdays.Count)
            others = others.Append(weekday).Order().ToList();
        return others.Count == 0 ? panel : panel with { Weekdays = others, Kept = "" };
    }

    /// <summary>The rule the panel stands for, "" for none.</summary>
    public string PanelRule(RepeatForm panel, string day)
    {
        if (panel.Choice == "never")
            return "";
        var rule = panel.Choice switch
        {
            "custom" => panel.Kept != "" ? panel.Kept : CustomRule(panel.Freq, panel.Interval, panel.Weekdays),
            "WEEKLY" when !panel.Weekdays.SequenceEqual([WeekdayOf(ParseDay(day))]) => CustomRule("WEEKLY", 1, panel.Weekdays),
            _ => SimpleRule(panel.Choice)
        };
        return RuleFrom(WithRuleEnd(rule, panel.Until, panel.Count)!, day);
    }

    /// <summary>What travels to the server: the record without the server's own counter.</summary>
    public static JsonObject ForServer(JsonObject item) => J.WithoutRev(item);

    /// <summary>A change made here: shown at once, sent with the next upload. Returns the new outbox.</summary>
    public static List<JsonObject> ApplyLocal(Cache cache, List<JsonObject> outbox, JsonObject item, string kind = "items")
    {
        var id = J.Text(item["id"]);
        cache.Of(kind)[id] = item;
        return outbox.Where(w => J.Text(w["id"]) != id).Append(ForServer(item)).ToList();
    }

    // Grows when the local copy must be downloaded again in full (as in logic.js)
    public const int DataVersion = 4;

    public static Cache UpgradeCache(Cache? cache) => cache ?? new Cache();

    /// <summary>Where the next download starts: everything once after an update that needs it.</summary>
    public static long SinceOf(Cache cache) => cache.Data == DataVersion ? cache.Rev : 0;

    public static JsonObject UploadBody(List<JsonObject> outbox, List<JsonObject>? countdownOutbox) =>
        new() { ["items"] = J.Array(outbox), ["countdowns"] = J.Array(countdownOutbox ?? []) };

    /// <summary>Drops what the server took, unless it changed here again meanwhile.</summary>
    public static List<JsonObject> AfterSent(List<JsonObject> outbox, List<JsonObject> sent) =>
        outbox.Where(w => !sent.Any(s => J.Same(s["id"], w["id"]) && J.Same(s["updated_at"], w["updated_at"]))).ToList();

    /// <summary>
    /// The server holds other data than this copy came from: restored from a backup
    /// (a new data_id) or started again from an older database (the rev went back).
    /// Then the copy is dropped and everything comes down again (Restart).
    /// </summary>
    public static bool MustRestart(Cache cache, long since, JsonObject changes)
    {
        // Downloading everything already: nothing to drop
        if (since == 0)
            return false;
        var id = J.Str(changes["data_id"]);
        if (!string.IsNullOrEmpty(id) && !string.IsNullOrEmpty(cache.DataId) && id != cache.DataId)
            return true;
        return J.Long(changes["rev"]) < since;
    }

    /// <summary>A fresh local copy holding only what waits to be sent (the server went back in time).</summary>
    public static Cache Restart(List<JsonObject> outbox, List<JsonObject>? countdownOutbox)
    {
        var cache = new Cache { Data = DataVersion };
        foreach (var item in outbox)
            cache.Items[J.Text(item["id"])] = (JsonObject)item.DeepClone();
        foreach (var cd in countdownOutbox ?? [])
            cache.Countdowns[J.Text(cd["id"])] = (JsonObject)cd.DeepClone();
        return cache;
    }

    static void MergeInto(Dictionary<string, JsonObject> target, JsonNode? incoming, List<JsonObject> outbox)
    {
        foreach (var record in J.Objects(incoming))
            // One changed here and not sent yet stays as it is here
            if (!outbox.Any(w => J.Same(w["id"], record["id"])))
                target[J.Text(record["id"])] = (JsonObject)record.DeepClone();
    }

    /// <summary>
    /// Deleted records go once they don't wait to be sent; ticked-off items stay, for the
    /// history in the calendar.
    /// </summary>
    static void DropDeleted(Dictionary<string, JsonObject> target, List<JsonObject> outbox)
    {
        foreach (var (id, record) in target.ToList())
            if (J.Truthy(record["deleted_at"]) && !outbox.Any(w => J.Text(w["id"]) == id))
                target.Remove(id);
    }

    /// <summary>Changes from GET /api/v1/sync into the local copy.</summary>
    public static Cache MergeChanges(Cache? cache, JsonObject changes, List<JsonObject> outbox, List<JsonObject>? countdownOutbox)
    {
        cache = UpgradeCache(cache);
        MergeInto(cache.Items, changes["items"], outbox);
        MergeInto(cache.Countdowns, changes["countdowns"], countdownOutbox ?? []);
        DropDeleted(cache.Items, outbox);
        DropDeleted(cache.Countdowns, countdownOutbox ?? []);
        MergeInto(cache.Calendars, changes["calendars"], []);
        cache.Rev = J.Long(changes["rev"]);
        cache.Data = DataVersion;
        if (!string.IsNullOrEmpty(J.Str(changes["data_id"])))
            cache.DataId = J.Str(changes["data_id"]);
        return cache;
    }

    /// <summary>Whether a download brings anything for the local copy; without it nothing needs saving.</summary>
    public static bool Brings(Cache cache, JsonObject changes)
    {
        var id = J.Str(changes["data_id"]);
        return J.Long(changes["rev"]) != cache.Rev || cache.Data != DataVersion
            || (!string.IsNullOrEmpty(id) && id != cache.DataId)
            || J.Objects(changes["items"]).Any() || J.Objects(changes["countdowns"]).Any()
            || J.Objects(changes["calendars"]).Any();
    }

    /// <summary>Records of each kind the server takes in one POST.</summary>
    public const int MaxBatch = 1000;

    // ── editing and deleting ───────────────────────────────────────

    /// <summary>Gone for good: kept with deleted_at, so the deletion syncs.</summary>
    public static JsonObject DeletedVersion(JsonObject record, DateTimeOffset now)
    {
        var gone = J.CopyOf(record);
        var stamp = StampAfter(J.Str(record["updated_at"]), now);
        gone["deleted_at"] = stamp;
        gone["updated_at"] = stamp;
        return gone;
    }

    /// <summary>Taking a change back: the item exactly as it was <paramref name="before"/> it, later than what
    /// the change made of it (<paramref name="after"/>), so it wins on the server too.</summary>
    public static JsonObject UndoneVersion(JsonObject before, JsonObject after, DateTimeOffset now)
    {
        var back = J.CopyOf(before);
        back["updated_at"] = StampAfter(J.Str(after["updated_at"]), now);
        return back;
    }

    /// <summary>It can be taken back while nothing else changed the item since (a deleted one leaves the
    /// copy once the server has it). Not by updated_at: the server moves one ahead of its own clock.</summary>
    public static bool CanUndo(JsonObject? current, JsonObject after) =>
        current == null ? J.Truthy(after["deleted_at"])
        : new[] { "title", "name", "notes", "start", "end", "rrule", "date" }.All(key => J.Text(current[key]) == J.Text(after[key]))
            && new[] { "done_at", "deleted_at", "all_day", "year_known" }.All(key => J.Truthy(current[key]) == J.Truthy(after[key]))
            && ReminderKeys(current) == ReminderKeys(after);

    static string ReminderKeys(JsonObject record) => string.Join(",", J.Objects(record["reminders"])
        .Select(r => string.Join("|", J.Text(r["kind"]), J.Text(r["minutes"]), J.Text(r["days_before"]), J.Text(r["at"]))));

    /// <summary>The bar after deleting: 'Smazáno: Nákup'.</summary>
    public static string UndoLabel(JsonObject before, string lang)
    {
        var title = J.Text(before["title"]) is { Length: > 0 } name ? name : J.Text(before["name"]);
        return T(lang, "undo_deleted", "title", title != "" ? title : T(lang, "untitled"));
    }

    // ── what was ticked off and can still be taken back ────────────

    /// <summary>Tells the rows apart: an occurrence of a repeating item keeps its key when the item moves on, so the
    /// ticked one can stand beside the next one.</summary>
    /// <param name="day">Of the occurrence; its next one when not given.</param>
    public string RowKey(JsonObject item, string day = "")
    {
        var id = J.Text(item["id"]);
        var m = J.Truthy(item["rrule"]) ? MomentsOf(item) : null;
        return m != null ? id + "@" + (day != "" ? day : IsoDay(m.Start)) : id;
    }

    public List<Tick> TickOff(IReadOnlyList<Tick> ticks, JsonObject before, JsonObject after) => [.. ticks, new Tick(RowKey(before), before, after)];

    /// <summary>Taken back: this tick and the later ones of the same item go. Before: the item as it was, After: as the
    /// last of them left it (null when there is no such tick).</summary>
    public static (List<Tick> Ticks, List<string> Keys, JsonObject? Before, JsonObject? After) TickBack(IReadOnlyList<Tick> ticks, string key)
    {
        var at = ticks.ToList().FindIndex(tick => tick.Key == key);
        if (at < 0)
            return ([.. ticks], [], null, null);
        var id = J.Text(ticks[at].Before["id"]);
        var gone = ticks.Where((tick, i) => i >= at && J.Text(tick.Before["id"]) == id).ToList();
        return (ticks.Except(gone).ToList(), gone.Select(tick => tick.Key).ToList(), ticks[at].Before, gone[^1].After);
    }

    /// <summary>'Další termín: po 30. 11. 9:00' in the place of the date of a ticked repeating item, else "".</summary>
    public string NextText(JsonObject after, DateTimeOffset now, string lang) => NextText(after, Local(now), lang);

    string NextText(JsonObject after, DateTime now, string lang)
    {
        var m = J.Truthy(after["done_at"]) ? null : MomentsOf(after);
        return m == null ? "" : T(lang, "undo_next", "when", ShortPoint(m.Start, now, m.AllDay, lang).Text);
    }

    /// <summary>Under 'Synchronizovat': what went wrong or the time of the last sync.</summary>
    public string SyncText(bool configured, bool busy, bool offline, string error, int waiting, DateTimeOffset? lastSync, DateTimeOffset now, string lang)
    {
        if (!configured)
            return T(lang, "not_configured");
        if (busy)
            return T(lang, "syncing");
        if (offline)
            return T(lang, "offline") + (waiting > 0 ? " · " + T(lang, "waiting", "n", waiting) : "");
        if (error != "" || lastSync == null)
            return error;
        var last = Local(lastSync.Value);
        return T(lang, "synced") + " " + (DayDiff(last, Local(now)) == 0 ? "" : ShortDate(last, lang) + " ") + ClockOf(last);
    }

    public ItemForm ItemForm(JsonObject item)
    {
        var day = "";
        var minutes = -1;
        var endDay = "";
        var endMinutes = -1;
        var m = MomentsOf(item);
        if (m != null)
        {
            day = IsoDay(m.Start);
            minutes = m.AllDay ? -1 : m.Start.Hour * 60 + m.Start.Minute;
            if (m.End is { } end && (m.AllDay ? end >= m.Start : end > m.Start))
            {
                endDay = IsoDay(end);
                endMinutes = m.AllDay ? -1 : end.Hour * 60 + end.Minute;
            }
        }
        var reminders = J.Objects(item["reminders"]);
        var first = FirstKnownReminder(reminders, minutes >= 0);
        return new ItemForm
        {
            Title = J.Text(item["title"]),
            Day = day,
            Minutes = minutes,
            EndDay = endDay,
            EndMinutes = endMinutes,
            Rrule = J.Text(item["rrule"]),
            Reminder = first?.Key ?? (reminders.Count > 0 ? "other" : "none"),
            Notes = J.Text(item["notes"])
        };
    }

    static bool EndBeforeStart(string day, int minutes, string endDay, int endMinutes) =>
        string.CompareOrdinal(endDay, day) < 0 || (endDay == day && minutes >= 0 && endMinutes < minutes);

    /// <summary>The end when the start moves to another day and time: as long after it as before. Between all
    /// day and a time only the days are kept, and the end is an hour later.</summary>
    public static (string EndDay, int EndMinutes) MovedEnd(string day, int minutes, string endDay, int endMinutes, string newDay, int newMinutes)
    {
        if (day == "" || endDay == "" || newDay == "")
            return ("", -1);
        var between = DayDiff(ParseDay(endDay), ParseDay(day));
        var days = Math.Max(0, between);
        if (newMinutes < 0)
            return (IsoDay(AddDays(ParseDay(newDay), days)), -1);
        var length = minutes < 0 ? days * 1440 + 60 : Math.Max(0, between * 1440 + endMinutes - minutes);
        return PointAfter(newDay, newMinutes + length);
    }

    static (string EndDay, int EndMinutes) PointAfter(string day, int minutes) =>
        (IsoDay(AddDays(ParseDay(day), minutes / 1440)), minutes % 1440);

    /// <summary>The form with another start (day "": no date, minutes -1: all day): the end moves along,
    /// a reminder of the other kind goes and the repeat doesn't end before the start.</summary>
    public ItemForm FormWithStart(ItemForm form, string day, int minutes)
    {
        if (day == "")
            minutes = -1;
        var (endDay, endMinutes) = MovedEnd(form.Day, form.Minutes, form.EndDay, form.EndMinutes, day, minutes);
        return form with
        {
            Day = day,
            Minutes = minutes,
            EndDay = endDay,
            EndMinutes = endMinutes,
            Reminder = day == "" || (minutes >= 0 != form.Minutes >= 0 && !ValidReminder(form.Reminder, minutes >= 0)) ? "none" : form.Reminder,
            Rrule = day != "" && form.Rrule != "" ? RuleFrom(form.Rrule, day) : ""
        };
    }

    /// <summary>'All day' switched on or off; off again gives the times it had, else the next full hour.</summary>
    public ItemForm FormWithAllDay(ItemForm form, bool allDay, DateTimeOffset now)
    {
        if (allDay == form.Minutes < 0)
            return form;
        if (allDay)
            return FormWithStart(form, form.Day, -1) with { KeptMinutes = form.Minutes, KeptEndMinutes = form.EndMinutes };
        var minutes = form.KeptMinutes >= 0 ? form.KeptMinutes : (Local(now).Hour + 1) % 24 * 60;
        var day = form.Day != "" ? form.Day : DayForClock(minutes, now);
        var next = FormWithStart(form, day, minutes);
        if (form.EndDay != "" && form.KeptEndMinutes >= 0 && !EndBeforeStart(day, minutes, form.EndDay, form.KeptEndMinutes))
            next = next with { EndDay = form.EndDay, EndMinutes = form.KeptEndMinutes };
        return next;
    }

    /// <summary>The end added (an hour after the start, or the same day) or taken away.</summary>
    public static ItemForm FormWithEnd(ItemForm form, bool on)
    {
        var (endDay, endMinutes) = !on || form.Day == "" ? ("", -1)
            : form.Minutes < 0 ? (form.Day, -1) : PointAfter(form.Day, form.Minutes + 60);
        return form with { EndDay = endDay, EndMinutes = endMinutes };
    }

    /// <summary>Why the form can't be saved yet: "title", "end" (before the start) or "".</summary>
    public static string FormProblem(ItemForm form)
    {
        if (form.Title.Trim() == "")
            return "title";
        return form.Day != "" && form.EndDay != "" && EndBeforeStart(form.Day, form.Minutes, form.EndDay, form.EndMinutes) ? "end" : "";
    }

    // ── a new item: the form follows its text until a date is picked by hand (Manual) ──

    /// <param name="day">The date when the text names none ("" for none).</param>
    public ItemForm NewForm(string text, string day, DateTimeOffset now, string lang) =>
        FormWithText(new ItemForm { Day = day, DefaultDay = day }, text, now, lang);

    /// <summary>The text typed as the title of a new item: the day and time in it move the form's.</summary>
    public ItemForm FormWithText(ItemForm form, string text, DateTimeOffset now, string lang)
    {
        if (text == form.Title && text != "")
            return form;
        if (form.Manual)
            return form with { Title = text, Plain = false };
        var found = Recognize(text, now, lang, form.DefaultDay);
        var date = found.Day != "" ? found : new Recognized("", form.DefaultDay, -1, "", -1);
        return form with
        {
            Title = text,
            Day = date.Day,
            Minutes = date.Minutes,
            EndDay = date.EndDay,
            EndMinutes = date.EndMinutes,
            KeptMinutes = -1,
            KeptEndMinutes = -1,
            Rrule = date.Day != "" && form.Rrule != "" ? RuleFrom(form.Rrule, date.Day) : "",
            Reminder = date.Day != "" && ValidReminder(form.Reminder, date.Minutes >= 0) ? form.Reminder : "none"
        };
    }

    /// <summary>The title without the day and time found in it (the whole text when nothing else is left).</summary>
    public string TypedTitle(string text, DateTimeOffset now, string lang)
    {
        var found = Recognize(text, now, lang);
        return found.Day != "" && found.Title != "" ? found.Title : text.Trim();
    }

    /// <summary>What was found in the text: 'Zítra 9:00', 'Dnes 14:00–16:00', 'Zítra 22:00 – po 30. 11. 6:00', or "".</summary>
    public string RecognizedLabel(string text, DateTimeOffset now, string lang, string onDay = "")
    {
        var found = Recognize(text, now, lang, onDay);
        var label = PickedLabel(found.Day, found.Minutes, now, lang);
        if (found.EndDay == "")
            return label;
        return label + (found.EndDay == found.Day ? "–" + ClockText(found.EndMinutes)
            : " – " + PickedLabel(found.EndDay, found.EndMinutes, now, lang));
    }

    /// <summary>The same in the form of a new item; nothing in a title that wasn't typed.</summary>
    public string FormRecognized(ItemForm form, DateTimeOffset now, string lang) =>
        form.Plain ? "" : RecognizedLabel(form.Title, now, lang, form.DefaultDay);

    /// <summary>The new item's fields from its form.</summary>
    public JsonObject NewFields(ItemForm form, string? zoneName, DateTimeOffset now, string lang) =>
        BuildFields(form.Plain ? form.Title : TypedTitle(form.Title, now, lang), form.Day, form.Minutes, form.Reminder, zoneName, form);

    // The reminder the window can show and change: the first one matching a choice in its menu
    static (string Key, int Index)? FirstKnownReminder(List<JsonObject> reminders, bool hasTime)
    {
        for (var i = 0; i < reminders.Count; i++)
        {
            var r = reminders[i];
            foreach (var (key, value) in hasTime ? TimedReminders : DayReminders)
            {
                if (value == null)
                    continue;
                if (hasTime && J.Str(r["kind"]) == "before" && J.Num(r["minutes"]) == value)
                    return (key, i);
                if (!hasTime && J.Str(r["kind"]) == "day" && J.Num(r["days_before"]) == value && J.Str(r["at"]) == "09:00")
                    return (key, i);
            }
        }
        return null;
    }

    /// <summary>'Týdně', 'Každý 2. týden', 'Nikdy'.</summary>
    public string RepeatLabel(string? rrule, string lang)
    {
        if (string.IsNullOrEmpty(rrule))
            return T(lang, "repeat_never");
        var rule = ParseRule(rrule);
        if (rule == null)
            return T(lang, "repeat_custom");
        return rule.Interval > 1 ? T(lang, "repeat_every_" + rule.Freq, "n", rule.Interval) : T(lang, "repeat_" + rule.Freq);
    }

    /// <summary>The same with the weekdays and the end: 'Týdně · po, st · do 30. 11. 2026', 'Měsíčně · ještě 5×'.</summary>
    public string RepeatText(string? rrule, string lang)
    {
        var rule = ParseRule(rrule);
        var parts = new List<string> { RepeatLabel(rrule, lang) };
        if (rule is { Freq: "WEEKLY", ByDay.Count: > 0 })
            parts.Add(string.Join(", ", RepeatForm(rrule).Weekdays.Select(wd => Texts.List(lang, "weekdays")[wd])));
        var end = rule == null ? "" : RepeatEndText(rule.Until is { } until ? IsoDay(until) : "", rule.Count ?? 0, lang);
        if (end != "")
            parts.Add(end);
        return string.Join(" · ", parts);
    }

    /// <summary>'do 30. 11. 2026', 'ještě 5×', or "" for a repeat without an end.</summary>
    public static string RepeatEndText(string until, int count, string lang) =>
        count > 0 ? T(lang, "times_more", "n", count)
        : until != "" ? T(lang, "until", "when", Texts.FormatDate(T(lang, "fmt_date_year"), ParseDay(until), lang)) : "";

    /// <summary>The item saved from the form. Everything the form doesn't show stays as it was.</summary>
    public JsonObject EditedItem(JsonObject item, ItemForm form, DateTimeOffset now)
    {
        var edited = J.CopyOf(item);
        var before = MomentsOf(item);
        var was = ItemForm(item);
        var built = BuildFields(form.Title, form.Day, form.Minutes, form.Reminder == "other" ? "none" : form.Reminder, J.Str(item["tz"]), form);
        var builtStart = J.Str(built["start"]);
        var builtAllDay = J.Truthy(built["all_day"]);
        edited["title"] = built["title"]?.DeepClone();
        edited["notes"] = built["notes"]?.DeepClone();
        edited["rrule"] = built["rrule"]?.DeepClone();
        // A moment that didn't change keeps the way it was written (another zone's offset, seconds)
        if (before == null || form.Day != was.Day || form.Minutes != was.Minutes)
        {
            edited["start"] = builtStart;
            edited["all_day"] = builtAllDay;
            edited["end"] = built["end"]?.DeepClone();
        }
        else if (form.EndDay != was.EndDay || form.EndMinutes != was.EndMinutes)
        {
            edited["end"] = built["end"]?.DeepClone();
        }
        // Reminders: only the one the window shows is replaced
        var hadTime = before != null && !before.AllDay;
        var hasTime = builtStart != null && !builtAllDay;
        var reminders = J.Objects(item["reminders"]);
        if (builtStart == null)
        {
            reminders = [];
        }
        else
        {
            if (before != null && hadTime != hasTime)
                reminders = reminders.Where(r => J.Str(r["kind"]) == (hasTime ? "before" : "day")).ToList();
            var old = before != null && hadTime == hasTime ? FirstKnownReminder(reminders, hasTime) : null;
            var oldKey = old?.Key ?? (reminders.Count > 0 ? "other" : "none");
            if (form.Reminder != oldKey && form.Reminder != "other")
            {
                if (old != null)
                    reminders.RemoveAt(old.Value.Index);
                reminders = J.Objects(built["reminders"]).Concat(reminders).ToList();
            }
        }
        edited["reminders"] = J.Array(reminders);
        edited["updated_at"] = StampAfter(J.Str(item["updated_at"]), now);
        return edited;
    }

    // ── countdowns, the same rules as android/…/logic/Countdowns.kt ──

    // Set on new countdowns: 3 days before and on the day, at 9:00
    static JsonArray DefaultCountdownReminders() => new(
        new JsonObject { ["kind"] = "day", ["days_before"] = 3, ["at"] = "09:00" },
        new JsonObject { ["kind"] = "day", ["days_before"] = 0, ["at"] = "09:00" });

    // The year kept in the date when the year isn't known (a leap year, so 29 February fits)
    const int UnknownYear = 2000;

    static readonly Regex DayPattern = new("^[0-9]{4}-[0-9]{2}-[0-9]{2}");

    static DateTime? CountdownDate(JsonObject cd)
    {
        var text = J.Text(cd["date"]);
        return DayPattern.IsMatch(text) ? ParseDay(text[..10]) : null;
    }

    // The date in another year; 29 February falls on the 28th outside leap years
    static DateTime InYear(DateTime date, int year) =>
        new(year, date.Month, Math.Min(date.Day, DateTime.DaysInMonth(year, date.Month)));

    /// <summary>The next time the date comes, today included. A later date with a known year is that date.</summary>
    public DateTime? NextCountdownDay(JsonObject cd, DateTimeOffset today) => NextCountdownDay(cd, Local(today).Date);

    static DateTime? NextCountdownDay(JsonObject cd, DateTime today)
    {
        var date = CountdownDate(cd);
        if (date == null)
            return null;
        today = today.Date;
        if (J.Truthy(cd["year_known"]) && date >= today)
            return date;
        var thisYear = InYear(date.Value, today.Year);
        return thisYear >= today ? thisYear : InYear(date.Value, today.Year + 1);
    }

    // The age on that birthday, when the year is known
    static int? AgeAt(JsonObject cd, DateTime on)
    {
        if (!J.Truthy(cd["year_known"]))
            return null;
        var date = CountdownDate(cd);
        if (date == null)
            return null;
        var age = on.Year - date.Value.Year;
        return age > 0 ? age : null;
    }

    /// <summary>'dnes', 'den', 'dny', 'dní' under the number.</summary>
    public static string DaysWord(int n, string lang) => n == 0 ? T(lang, "days_0") : Texts.T(lang, "days", null, n);

    /// <summary>The countdown list, soonest first.</summary>
    public List<CountdownRow> CountdownRows(Dictionary<string, JsonObject> countdowns, DateTimeOffset now, string lang)
    {
        var today = Local(now).Date;
        var rows = new List<CountdownRow>();
        foreach (var cd in countdowns.Values)
        {
            if (J.Truthy(cd["deleted_at"]))
                continue;
            var next = NextCountdownDay(cd, today);
            if (next == null)
                continue;
            var age = AgeAt(cd, next.Value);
            var parts = new List<string> { ShortDate(next.Value, lang) };
            if (age != null)
                parts.Add(T(lang, J.Str(cd["kind"]) == "other" ? "anniversary" : "will_be", "n", age));
            else if (J.Str(cd["kind"]) == "other")
                parts.Add(T(lang, "every_year"));
            var days = DayDiff(next.Value, today);
            rows.Add(new CountdownRow(J.Text(cd["id"]), J.Text(cd["name"]), string.Join(" · ", parts), days,
                DaysWord(days, lang), J.Str(cd["kind"]) != "other"));
        }
        return rows.OrderBy(r => r.Days).ThenBy(r => r.Name.ToLowerInvariant(), StringComparer.InvariantCulture).ToList();
    }

    public int CountdownsToday(Dictionary<string, JsonObject> countdowns, DateTimeOffset now) =>
        CountdownRows(countdowns, now, "cs").Count(r => r.Days == 0);

    public static CountdownForm CountdownForm(JsonObject cd)
    {
        var date = CountdownDate(cd);
        return new CountdownForm
        {
            Name = J.Text(cd["name"]),
            Day = date != null ? IsoDay(date.Value) : "",
            Birthday = J.Str(cd["kind"]) != "other",
            YearKnown = J.Truthy(cd["year_known"]),
            Reminders = (cd["reminders"] as JsonArray)?.Count > 0
        };
    }

    /// <summary>The fields saved from the window; null without a name or a date.</summary>
    public static JsonObject? CountdownFields(CountdownForm form, JsonObject? previous)
    {
        var name = (form.Name ?? "").Trim();
        if (name == "" || string.IsNullOrEmpty(form.Day))
            return null;
        var date = ParseDay(form.Day);
        var reminders = new JsonArray();
        if (form.Reminders)
            reminders = previous?["reminders"] is JsonArray kept && kept.Count > 0
                ? (JsonArray)kept.DeepClone() : DefaultCountdownReminders();
        return new JsonObject
        {
            ["name"] = name,
            ["date"] = IsoDay(form.YearKnown ? date : InYear(date, UnknownYear)),
            ["year_known"] = form.YearKnown,
            ["kind"] = form.Birthday ? "birthday" : "other",
            ["reminders"] = reminders
        };
    }

    public static JsonObject NewCountdown(JsonObject fields, DateTimeOffset now)
    {
        var stamp = NowIso(now);
        var cd = new JsonObject
        {
            ["id"] = Guid.NewGuid().ToString(), ["name"] = "", ["date"] = "", ["year_known"] = false, ["kind"] = "birthday",
            ["reminders"] = new JsonArray(), ["created_at"] = stamp, ["updated_at"] = stamp, ["deleted_at"] = null
        };
        foreach (var (key, value) in fields)
            cd[key] = value?.DeepClone();
        return cd;
    }

    public static JsonObject EditedCountdown(JsonObject cd, JsonObject fields, DateTimeOffset now)
    {
        var edited = J.CopyOf(cd);
        foreach (var (key, value) in fields)
            edited[key] = value?.DeepClone();
        edited["updated_at"] = StampAfter(J.Str(cd["updated_at"]), now);
        return edited;
    }

    // ── background calendars (docs/archiv/podklady.md), the same rules as android/…/logic/Background.kt ──

    /// <summary>The calendars whose events must be downloaded: new ones and those whose events changed.</summary>
    public static List<string> CalendarsToFetch(Dictionary<string, JsonObject> calendars, Dictionary<string, CalendarEvents> events)
    {
        var ids = new List<string>();
        foreach (var (id, calendar) in calendars)
        {
            if (J.Truthy(calendar["deleted_at"]))
                continue;
            if (!events.TryGetValue(id, out var kept) || !J.Same(kept.EventsRev, calendar["events_rev"]))
                ids.Add(id);
        }
        ids.Sort(StringComparer.Ordinal);
        return ids;
    }

    /// <summary>The downloaded events without those of calendars that are gone.</summary>
    public static Dictionary<string, CalendarEvents> KeptEvents(Dictionary<string, JsonObject> calendars, Dictionary<string, CalendarEvents> events) =>
        events.Where(e => calendars.TryGetValue(e.Key, out var c) && !J.Truthy(c["deleted_at"]))
              .ToDictionary(e => e.Key, e => e.Value);

    // Unique among the items and the other events; never sent anywhere
    public static string EventKey(string calendarId, JsonObject ev) =>
        "bg|" + calendarId + "|" + J.Text(ev["occurrence"]) + "|" + J.Text(ev["uid"]);

    static JsonObject EventItem(string calendarId, JsonObject ev, string lang)
    {
        var title = J.Text(ev["title"]).Trim();
        return new JsonObject
        {
            ["id"] = EventKey(calendarId, ev),
            ["title"] = title != "" ? title : T(lang, "untitled"),
            ["notes"] = J.Text(ev["notes"]),
            ["start"] = J.Str(ev["start"]),
            ["end"] = J.Str(ev["end"]),
            ["all_day"] = J.Truthy(ev["all_day"])
        };
    }

    // When something is over: its end; the end of its last day when all-day; its start when it has no end
    static DateTime EndsAt(Moments m)
    {
        if (m.AllDay)
            return AddDays(m.End ?? m.Start, 1);
        return m.End != null && m.End > m.Start ? m.End.Value : m.Start;
    }

    bool IsOver(JsonObject item, DateTime now)
    {
        var m = MomentsOf(item);
        return m == null || EndsAt(m) <= now;
    }

    // The rows of the events still to come or under way. Only in the day groups (today,
    // tomorrow, the next 7 days): never overdue, and a timetable mustn't flood 'Later'.
    List<Row> BackgroundRows(Dictionary<string, JsonObject> calendars, Dictionary<string, CalendarEvents> events, DateTime now, string lang, string range)
    {
        var last = RangeEnd(range, now);
        var rows = new List<Row>();
        foreach (var calendar in calendars.Values)
        {
            if (J.Truthy(calendar["deleted_at"]) || J.Truthy(calendar["hidden"]))
                continue;
            var id = J.Text(calendar["id"]);
            var list = events.TryGetValue(id, out var kept) ? kept.Events : [];
            foreach (var ev in list)
            {
                var item = EventItem(id, ev, lang);
                if (IsOver(item, now))
                    continue;
                var group = GroupOf(item, now);
                if (group is "overdue" or "nodate" || last != null && WhenOf(item, now)!.Value.Date > last)
                    continue;
                var label = ShortLabel(item, now, lang);
                var color = J.Text(calendar["color"]);
                rows.Add(new Row
                {
                    Key = J.Text(item["id"]), TaskId = J.Text(item["id"]), Title = J.Text(item["title"]), Date = label.Text, Tone = label.Tone, Note = "",
                    Group = group, Order = Time(WhenOf(item, now)!.Value),
                    Place = J.Long(calendar["position"]), Stripe = color != "" ? color : DefaultStripe
                });
            }
        }
        return rows;
    }

    static (JsonObject Calendar, JsonObject Event)? FindEvent(Dictionary<string, JsonObject> calendars, Dictionary<string, CalendarEvents> events, string key)
    {
        foreach (var (id, kept) in events)
        {
            if (!calendars.TryGetValue(id, out var calendar) || J.Truthy(calendar["deleted_at"]))
                continue;
            foreach (var ev in kept.Events)
                if (EventKey(id, ev) == key)
                    return (calendar, ev);
        }
        return null;
    }

    // 'pondělí 30. listopadu' / 'Monday 30 November'
    static string LongDate(DateTime date, string lang) => Texts.FormatDate(T(lang, "fmt_long_date"), date, lang);

    // 'pondělí 30. listopadu · 9:15–10:45', 'čtvrtek 24. prosince – sobota 26. prosince', …
    string EventWhen(JsonObject item, string lang)
    {
        var m = MomentsOf(item);
        if (m == null)
            return "";
        var start = LongDate(m.Start, lang);
        var sameDay = m.End != null && IsoDay(m.End.Value) == IsoDay(m.Start);
        if (m.AllDay)
            return m.End != null && !sameDay ? start + " – " + LongDate(m.End.Value, lang) : start + " · " + T(lang, "all_day");
        if (m.End == null || m.End == m.Start)
            return start + " · " + ClockOf(m.Start);
        if (sameDay)
            return start + " · " + ClockOf(m.Start) + "–" + ClockOf(m.End.Value);
        return start + " " + ClockOf(m.Start) + " → " + LongDate(m.End.Value, lang) + " " + ClockOf(m.End.Value);
    }

    /// <summary>What the read-only detail shows, or null when the event is gone.</summary>
    public EventDetail? EventDetail(Dictionary<string, JsonObject> calendars, Dictionary<string, CalendarEvents> events, string key, string lang)
    {
        var found = FindEvent(calendars, events, key);
        if (found == null)
            return null;
        var (calendar, ev) = found.Value;
        var calendarId = J.Text(calendar["id"]);
        var item = EventItem(calendarId, ev, lang);
        var color = J.Text(calendar["color"]);
        var rrule = J.Str(ev["rrule"]);
        return new EventDetail(
            calendarId,
            J.Text(calendar["name"]),
            color != "" ? color : DefaultStripe,
            J.Text(item["title"]),
            T(lang, "read_only", "calendar", J.Text(calendar["name"])),
            Capitalized(EventWhen(item, lang)),
            J.Text(ev["location"]).Trim(),
            !string.IsNullOrEmpty(rrule) ? RepeatLabel(rrule, lang) : "",
            J.Text(ev["notes"]).Trim());
    }

    /// <summary>The form of a new task made from an event: the same title and time, nothing else. Null when the event is gone.</summary>
    public ItemForm? EventForm(Dictionary<string, JsonObject> calendars, Dictionary<string, CalendarEvents> events, string key, string lang)
    {
        if (FindEvent(calendars, events, key) is not var (calendar, ev))
            return null;
        var form = ItemForm(EventItem(J.Text(calendar["id"]), ev, lang));
        return form with { Rrule = "", Notes = "", Reminder = "none", DefaultDay = form.Day, Manual = true, Plain = true };
    }

    // ── the calendar ───────────────────────────────────────────────

    sealed record Occurrence(JsonObject Item, Moments M, string Stripe, long Place, bool Repeating)
    {
        public string Title => J.Text(Item["title"]);
        public bool Done => J.Truthy(Item["done_at"]);
        // Ticked off, or an event that is over
        public bool Dim(DateTime now) => Stripe != "" ? EndsAt(M) <= now : Done;
    }

    // The items (open, or ticked off for the history) and the events of the shown calendars that
    // touch the days from `from` to `to`, each occurrence of a repeating item on its own
    List<Occurrence> OccurrencesBetween(Dictionary<string, JsonObject> items, Dictionary<string, JsonObject> calendars,
        Dictionary<string, CalendarEvents> events, DateTime from, DateTime to, DateTime now, string lang, string background)
    {
        var found = new List<Occurrence>();
        var ahead = RangeEnd(background, now);
        // A cheap look at the texts first: a day around, as they may be in another time zone
        string early = IsoDay(AddDays(from, -1)), late = IsoDay(AddDays(to, 1));
        bool Within(JsonObject record)
        {
            var start = J.Text(record["start"]);
            var end = J.Text(record["end"]);
            if (start.Length < 10)
                return false;
            start = start[..10];
            end = end.Length < 10 || string.CompareOrdinal(end, start) < 0 ? start : end[..10];
            return string.CompareOrdinal(start, late) <= 0 && string.CompareOrdinal(end, early) >= 0;
        }
        bool Touches(Moments m) => m.Start.Date <= to && LastDay(m) >= from;
        foreach (var item in items.Values)
        {
            if (J.Truthy(item["deleted_at"]))
                continue;
            var rule = J.Truthy(item["done_at"]) ? null : ParseRule(J.Str(item["rrule"]));
            if (rule == null && !Within(item))
                continue;
            if (MomentsOf(item) is not { } m)
                continue;
            if (rule == null)
            {
                if (Touches(m))
                    found.Add(new Occurrence(item, m, "", 0, false));
                continue;
            }
            found.AddRange(RepeatDays(rule, m.Start.Date, to).Select(day => ShiftedTo(m, day)).Where(Touches)
                .Select(at => new Occurrence(item, at, "", 0, true)));
        }
        foreach (var calendar in background == "none" ? [] : calendars.Values.ToList())
        {
            if (J.Truthy(calendar["deleted_at"]) || J.Truthy(calendar["hidden"]))
                continue;
            var id = J.Text(calendar["id"]);
            var color = J.Text(calendar["color"]);
            foreach (var ev in events.TryGetValue(id, out var kept) ? kept.Events : [])
            {
                if (!Within(ev))
                    continue;
                var item = EventItem(id, ev, lang);
                if (MomentsOf(item) is { } m && Touches(m) && (ahead == null || m.Start.Date <= ahead))
                    found.Add(new Occurrence(item, m, color != "" ? color : DefaultStripe, J.Long(calendar["position"]), false));
            }
        }
        return found;
    }

    // The last day of the moments; an end before the start counts as none
    static DateTime LastDay(Moments m) => (m.End != null && m.End > m.Start ? m.End.Value : m.Start).Date;

    /// <summary>What is on each day from <paramref name="from"/> to <paramref name="to"/> ("2026-11-24"); days with nothing are left out.</summary>
    public Dictionary<string, List<DayEntry>> DaysWith(Dictionary<string, JsonObject> items, Dictionary<string, JsonObject> calendars,
        Dictionary<string, CalendarEvents> events, string from, string to, DateTimeOffset now, string lang, string background = "all")
    {
        DateTime first = ParseDay(from), last = ParseDay(to), local = Local(now);
        var days = new Dictionary<string, List<(Occurrence O, DayEntry Entry)>>();
        foreach (var o in OccurrencesBetween(items, calendars, events, first, last, local, lang, background))
        {
            var m = o.M;
            DateTime starts = m.Start.Date, ends = LastDay(m);
            for (var day = starts < first ? first : starts; day <= ends && day <= last; day = AddDays(day, 1))
            {
                var part = starts == ends ? "whole" : day == starts ? "first" : day == ends ? "last" : "middle";
                var key = IsoDay(day);
                if (!days.TryGetValue(key, out var list))
                    days[key] = list = [];
                list.Add((o, new DayEntry
                {
                    ItemId = J.Text(o.Item["id"]),
                    Title = o.Title,
                    Time = m.AllDay ? T(lang, "all_day") : part switch
                    {
                        "whole" => ClockOf(m.Start),
                        "first" => ClockOf(m.Start) + " →",
                        "last" => "→ " + ClockOf(m.End!.Value),
                        _ => "→"
                    },
                    Until = !m.AllDay && part == "whole" && m.End > m.Start ? ClockOf(m.End.Value) : "",
                    AllDay = m.AllDay,
                    Part = part,
                    Occurrence = o.Repeating ? IsoDay(starts) : "",
                    Done = o.Done,
                    Dim = o.Dim(local),
                    Stripe = o.Stripe
                }));
            }
        }
        return days.ToDictionary(d => d.Key, d => d.Value
            .OrderBy(e => e.Entry.AllDay || e.Entry.Part == "middle" ? 0 : 1).ThenBy(e => e.O.M.Start).ThenBy(e => e.O.Place)
            .ThenBy(e => e.Entry.Title.ToLowerInvariant(), StringComparer.Ordinal).Select(e => e.Entry).ToList());
    }

    /// <summary>The bars of the week from <paramref name="monday"/>, each in the lowest free row: the user's own items
    /// first, then the calendars in the user's order, then longer ones before shorter.</summary>
    public List<WeekBar> WeekBars(Dictionary<string, JsonObject> items, Dictionary<string, JsonObject> calendars,
        Dictionary<string, CalendarEvents> events, string monday, DateTimeOffset now, string lang, string background = "all")
    {
        DateTime first = ParseDay(monday), last = AddDays(first, 6), local = Local(now);
        var taken = new List<bool[]>();
        return OccurrencesBetween(items, calendars, events, first, last, local, lang, background)
            .Select(o => (O: o, From: Math.Max(0, DayDiff(o.M.Start, first)), To: Math.Min(6, DayDiff(LastDay(o.M), first))))
            .OrderBy(b => b.O.Stripe != "" ? 1 : 0).ThenBy(b => b.O.Place).ThenByDescending(b => b.To - b.From).ThenBy(b => b.From)
            .ThenBy(b => b.O.M.AllDay ? 0 : 1).ThenBy(b => b.O.M.Start).ThenBy(b => b.O.Title.ToLowerInvariant(), StringComparer.Ordinal)
            .Select(b =>
            {
                var lane = taken.FindIndex(row => !row[b.From..(b.To + 1)].Contains(true));
                if (lane < 0)
                {
                    lane = taken.Count;
                    taken.Add(new bool[7]);
                }
                Array.Fill(taken[lane], true, b.From, b.To - b.From + 1);
                return new WeekBar(J.Text(b.O.Item["id"]), b.O.Title, b.From, b.To, lane, b.O.M.Start.Date < first, LastDay(b.O.M) > last,
                    b.O.Done, b.O.Dim(local), b.O.Stripe);
            }).ToList();
    }

    /// <summary>
    /// What of a week's bars fits in <paramref name="rows"/> rows. A day with more than that has '+N' in the last row,
    /// so a bar there that touches such a day is hidden on all its days and counted on each of them.
    /// </summary>
    public static (List<WeekBar> Shown, List<(int Count, bool Own)> More) FitWeek(List<WeekBar> bars, int rows)
    {
        static bool On(WeekBar b, int day) => b.From <= day && day <= b.To;
        var over = Enumerable.Range(0, 7).Select(day => bars.Any(b => b.Lane >= rows && On(b, day))).ToArray();
        bool Hides(WeekBar b) => b.Lane >= rows || (b.Lane == rows - 1 && over[b.From..(b.To + 1)].Contains(true));
        var hidden = bars.Where(Hides).ToList();
        return (bars.Where(b => !Hides(b)).ToList(), Enumerable.Range(0, 7).Select(day =>
        {
            var here = hidden.Where(b => On(b, day)).ToList();
            return (here.Count, here.Any(b => b.Stripe == ""));
        }).ToList());
    }

    /// <summary>The text on a calendar's colour, dark or white, whichever has the higher contrast (WCAG; as darkTextOn in the app).</summary>
    public static string TextOn(string color)
    {
        static double Luminance(string hex)
        {
            double Part(int i)
            {
                var c = Convert.ToInt32(hex.Substring(i, 2), 16) / 255.0;
                return c <= 0.04045 ? c / 12.92 : Math.Pow((c + 0.055) / 1.055, 2.4);
            }
            return 0.2126 * Part(1) + 0.7152 * Part(3) + 0.0722 * Part(5);
        }
        var fill = Luminance(color) + 0.05;
        return fill / (Luminance("#101014") + 0.05) >= 1.05 / fill ? "#101014" : "#FFFFFF";
    }

    /// <summary>Too small for titles: the colours of up to three dots under each day ("" for the user's own items).</summary>
    public static List<List<string>> WeekDots(List<WeekBar> bars) => Enumerable.Range(0, 7)
        .Select(day => bars.Where(b => b.From <= day && day <= b.To).Select(b => b.Stripe).Distinct().Take(3).ToList()).ToList();

    /// <summary>The calendar is one band of weeks, this many before the one with today and as many after it.</summary>
    public const int WeeksAround = 53;

    public static DateTime WeekStart(DateTime day) => AddDays(day.Date, -(((int)day.DayOfWeek + 6) % 7));

    /// <summary>The Monday of the week <paramref name="index"/> of the band.</summary>
    public static string WeekAt(string today, int index) => IsoDay(AddDays(WeekStart(ParseDay(today)), 7 * (index - WeeksAround)));

    /// <summary>The week of a day in the band, the nearest one there is.</summary>
    public static int WeekIndex(string today, string day) =>
        Math.Clamp(DayDiff(WeekStart(ParseDay(day)), WeekStart(ParseDay(today))) / 7 + WeeksAround, 0, 2 * WeeksAround);

    /// <summary>The month a week belongs to, by its Thursday.</summary>
    public static (int Year, int Month) WeekMonth(string monday)
    {
        var thursday = AddDays(ParseDay(monday), 3);
        return (thursday.Year, thursday.Month);
    }

    /// <summary>The first week that belongs to the month <paramref name="by"/> months from the one of this week.</summary>
    public static string MonthJump(string monday, int by)
    {
        var (year, month) = WeekMonth(monday);
        return IsoDay(WeekStart(new DateTime(year, month, 4).AddMonths(by)));
    }

    /// <summary>'T1' (ISO 8601: the week with the year's first Thursday)</summary>
    public static string WeekLabel(string monday, string lang) =>
        T(lang, "fmt_week").Replace("{n}", ((AddDays(ParseDay(monday), 3).DayOfYear - 1) / 7 + 1).ToString(CultureInfo.InvariantCulture));

    /// <summary>'LED' above the first day of a month (Greek capitals have no accent)</summary>
    public static string MonthLabel(int month, string lang)
    {
        var name = Texts.List(lang, "months_short")[month - 1];
        return (lang == "el" ? name.Normalize(NormalizationForm.FormD).Replace("\u0301", "").Normalize() : name).ToUpperInvariant();
    }

    public const int WeekLanes = 3, WeeksTitled = 3;

    /// <summary>What fits in a calendar: a whole number of weeks, with titles where there is room for them
    /// (weeksIn in logic.js).</summary>
    public static (int Weeks, bool Titles, int Lanes) WeeksIn(double width, double height, double top, double row, double small, double narrow)
    {
        var tall = top + WeekLanes * row;
        var titles = Math.Floor(height / tall) >= WeeksTitled && width / 7 >= narrow;
        return (Math.Max(titles ? WeeksTitled : 2, (int)Math.Floor(height / (titles ? tall : small))), titles, titles ? WeekLanes : 0);
    }

    /// <summary>The week at the top so that the one at <paramref name="index"/> is in view, when <paramref name="room"/>
    /// weeks are.</summary>
    public static int WeekInView(int top, int index, double room) =>
        index < top ? index : Math.Max(top, index - Math.Max(1, (int)Math.Floor(room)) + 1);

    /// <summary>How fast the band of weeks goes where it is to stop.</summary>
    public const double Spring = 16;

    public static double InBand(double at) => Math.Clamp(at, 0, 2 * WeeksAround);

    /// <summary>One spring without a swing for the notches, the glides and a push: where it is and how fast it goes (in
    /// weeks) after <paramref name="dt"/> seconds.</summary>
    public static (double At, double Speed) SpringStep(double at, double speed, double goal, double dt, double pull)
    {
        var away = at - goal;
        var change = (speed + pull * away) * dt;
        var left = Math.Exp(-pull * dt);
        return (InBand(goal + (away + change) * left), (speed - pull * change) * left);
    }

    /// <summary>The week a push of a touchpad or a finger runs out to.</summary>
    public static int PushedTo(double at, double speed) => (int)InBand(Math.Floor(at + speed * 0.22 + 0.5));

    public const int WeeksGlided = 6;

    /// <summary>From further away most of the way is skipped: where the glide begins.</summary>
    public static double GlideFrom(double at, double goal) => Math.Clamp(at, goal - WeeksGlided, goal + WeeksGlided);

    public static string Capitalized(string text) => text == "" ? text : char.ToUpperInvariant(text[0]) + text[1..];

    public static string MonthTitle(int year, int month, string lang) =>
        Capitalized(Texts.FormatDate(T(lang, "fmt_month_title"), new DateTime(year, month, 1), lang));

    /// <summary>The rows of an open day, the ticked-off ones last.</summary>
    /// <param name="ticks">See <see cref="TickOff"/>; an item keeps its history by itself, a ticked occurrence of a
    /// repeating one is there by its tick.</param>
    public List<DayRow> DayRows(Dictionary<string, JsonObject> items, Dictionary<string, JsonObject> calendars,
        Dictionary<string, CalendarEvents> events, string day, DateTimeOffset now, string lang, string background = "all", IReadOnlyList<Tick>? ticks = null)
    {
        var all = new Dictionary<string, JsonObject>(items);
        var ticked = new Dictionary<string, Tick>();
        foreach (var tick in (ticks ?? []).Where(tick => !J.Truthy(tick.After["done_at"])))
        {
            var shown = J.CopyOf(tick.Before);
            var id = tick.Key + "\u2713";
            shown["id"] = id;
            shown["rrule"] = null;
            shown["done_at"] = J.Str(tick.After["updated_at"]);
            all[id] = shown;
            ticked[id] = ticked[tick.Key] = tick;
        }
        var missed = ParseDay(day) < Local(now).Date;
        var entries = DaysWith(all, calendars, events, day, day, now, lang, background).GetValueOrDefault(day) ?? [];
        return entries.Select(e =>
        {
            var date = e.Done ? T(lang, "done_lower") : e.Until != "" ? e.Time + "–" + e.Until : e.Time;
            if (e.Stripe != "")
            {
                var name = FindEvent(calendars, events, e.ItemId) is var (calendar, _) ? J.Text(calendar["name"]) : "";
                var note = string.Join(" · ", new[] { name, e.Dim ? T(lang, "over") : "" }.Where(p => p != ""));
                return new DayRow(e.ItemId, e.ItemId, e.Title, note, date, "", e.Stripe, false, e.Dim, false);
            }
            var item = all[e.ItemId];
            var tick = ticked.GetValueOrDefault(e.ItemId);
            return new DayRow(tick?.Key ?? RowKey(item, e.Occurrence), tick != null ? J.Text(tick.Before["id"]) : e.ItemId, e.Title,
                e.Done ? "" : J.Text(item["notes"]).Split('\n')[0].Trim(), date, !e.Done && missed ? "overdue" : "", "", e.Done, e.Dim,
                e.Done || e.Occurrence == "" || e.Occurrence == IsoDay(MomentsOf(item)!.Start));
        })
        // (reopened elsewhere meanwhile: not there twice)
        .Where(r => r.Done || !ticked.ContainsKey(r.Key)).ToList();
    }

    /// <summary>'Úterý 5. ledna', 'Pondělí 24. listopadu · dnes'</summary>
    public string DayTitle(string day, DateTimeOffset now, string lang) =>
        Capitalized(LongDate(ParseDay(day), lang)) + (day == IsoDay(Local(now)) ? " · " + T(lang, "days_0") : "");

    /// <summary>The add field of an open day: 'Přidat na úterý 5. ledna…'</summary>
    public static string AddOnText(string day, string lang)
    {
        var date = ParseDay(day);
        return Texts.FormatDate(Texts.List(lang, "add_on")[((int)date.DayOfWeek + 6) % 7], date, lang);
    }

    /// <summary>The date in the form of a countdown, without a year that isn't known.</summary>
    public static string CountdownDayLabel(string day, bool withYear, string lang) =>
        day == "" ? T(lang, "pick_date") : Texts.FormatDate(T(lang, withYear ? "fmt_date_year" : "fmt_date"), ParseDay(day), lang);

    /// <summary>"14", "14:30", "1430", "9.05" → minutes after midnight, or -1</summary>
    public static int ParseClock(string text)
    {
        var match = Regex.Match(text.Trim(), @"^([0-9]{1,2})(?:[:.,\s]?([0-9]{2}))?$");
        if (!match.Success)
            return -1;
        var (hours, minutes) = (int.Parse(match.Groups[1].Value), match.Groups[2].Success ? int.Parse(match.Groups[2].Value) : 0);
        return hours < 24 && minutes < 60 ? hours * 60 + minutes : -1;
    }

    /// <summary>A widget lower than this many lines of text is small: a panel from below covers all of it.</summary>
    public const double SheetSmall = 23;
    /// <summary>In others at most this much of it.</summary>
    public const double SheetMost = 0.94;

    /// <summary>How tall a panel from below is with what is in it, in a widget <paramref name="card"/> tall whose text
    /// has lines of <paramref name="line"/>.</summary>
    public static double SheetHeight(double content, double card, double line) =>
        card < SheetSmall * line ? card : Math.Min(Math.Ceiling(content), Math.Floor(card * SheetMost + 0.5));

    /// <summary>How tall an open day is: the calendar above it stays in view, whatever is in it.</summary>
    public static double DayHeight(double card, double line) =>
        Math.Floor(Math.Min(card, Math.Max(card * DayMost, DayLeast * line)) + 0.5);
    public const double DayMost = 0.52, DayLeast = 9;

    /// <summary>The names of the pages beside the logo and the gear, <paramref name="names"/> wide together in the size
    /// <paramref name="font"/>: first the gaps shrink, then the letters; what doesn't fit even so scrolls sideways.</summary>
    public static (double Gap, double Font) FitTabs(double width, double names, double gap, double minGap, double font, double minFont)
    {
        if (names <= 0 || names + 2 * gap <= width)
            return (gap, font);
        var left = Math.Floor((width - names) / 2);
        return left >= minGap ? (left, font)
            : (minGap, Math.Max(minFont, Math.Min(font, Math.Floor((width - 2 * minGap) / names * font * 2) / 2)));
    }
}
