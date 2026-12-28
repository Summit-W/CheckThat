using System.Globalization;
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
public sealed class Rules(TimeZoneInfo zone, string zoneName)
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

    static DateTime? TryDay(string text) => IsoDayPattern.IsMatch(text) ? ParseDay(text) : null;

    DateTime? TryMoment(string text) =>
        DateTimeOffset.TryParse(text, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var moment) ? Local(moment) : null;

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

    List<Row> OpenTasks(Dictionary<string, JsonObject> items, DateTime now, string lang)
    {
        var rows = new List<Row>();
        foreach (var item in items.Values)
        {
            if (!IsOpen(item))
                continue;
            var label = ShortLabel(item, now, lang);
            var when = WhenOf(item, now);
            rows.Add(new Row
            {
                TaskId = J.Text(item["id"]),
                Title = J.Text(item["title"]),
                Date = label.Text,
                Tone = label.Tone,
                Note = J.Text(item["notes"]).Split('\n')[0].Trim(),
                Group = GroupOf(item, now),
                Order = when != null ? Time(when.Value) : double.PositiveInfinity,
                Stripe = ""
            });
        }
        return SortRows(rows);
    }

    static List<Row> SortRows(List<Row> rows) =>
        rows.OrderBy(r => Array.IndexOf(Groups, r.Group))
            .ThenBy(r => r.Order)
            .ThenBy(r => r.Place)
            .ThenBy(r => r.Title, StringComparer.InvariantCulture)
            .ToList();

    /// <summary>The list: the open items and, when shown, the background events still to come.</summary>
    public List<Row> ListRows(Dictionary<string, JsonObject> items, Dictionary<string, JsonObject> calendars,
                              Dictionary<string, CalendarEvents> events, DateTimeOffset now, string lang, bool showBackground)
    {
        var local = Local(now);
        var rows = OpenTasks(items, local, lang);
        return showBackground ? SortRows(rows.Concat(BackgroundRows(calendars, events, local, lang)).ToList()) : rows;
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

    /// <summary>The user's own items per group (background events don't count: not in the badge, not in the headings).</summary>
    public static Dictionary<string, int> GroupCounts(IEnumerable<Row> rows)
    {
        var counts = Groups.ToDictionary(g => g, _ => 0);
        foreach (var row in rows)
            if (string.IsNullOrEmpty(row.Stripe))
                counts[row.Group] += 1;
        return counts;
    }

    // ── the add field ──────────────────────────────────────────────

    public List<QuickDay> QuickDays(DateTimeOffset now)
    {
        var today = Local(now).Date;
        var nextMonday = AddDays(today, 7 - WeekdayOf(today));
        return
        [
            new("today", IsoDay(today)),
            new("tomorrow", IsoDay(AddDays(today, 1))),
            new("next_monday", IsoDay(nextMonday)),
            new("no_date", "")
        ];
    }

    public static List<string> ReminderOptions(bool hasTime) =>
        (hasTime ? TimedReminders : DayReminders).Select(o => o.Key).ToList();

    public static bool ValidReminder(string key, bool hasTime) => ReminderOptions(hasTime).Contains(key);

    /// <summary>
    /// The reminder after the time was added, changed or taken away: the picked one while it
    /// fits, else the item's own from TickTick ("other", which fits only the kind of time the
    /// item came with), else none. The same as in the Plasma and GNOME edit windows.
    /// </summary>
    public static string FittingReminder(string key, bool hasTime, bool otherFits) =>
        key == "other" ? (otherFits ? key : "none")
        : ValidReminder(key, hasTime) ? key : otherFits ? "other" : "none";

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

    /// <summary>The new item's fields: title, start, all_day, tz, reminders.</summary>
    public JsonObject BuildFields(string title, string day, int minutes, string reminder, string? zoneName = null)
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
        var date = ParseDay(day);
        fields["start"] = LocalIso(date.AddMinutes(minutes));
        foreach (var (key, value) in TimedReminders)
            if (key == reminder && value != null)
                fields["reminders"] = new JsonArray(new JsonObject { ["kind"] = "before", ["minutes"] = value });
        return fields;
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

    // JavaScript's parseInt: the leading number, or null
    static int? ParseInt(string text)
    {
        var match = Regex.Match(text, @"^\s*([+-]?[0-9]+)");
        return match.Success && int.TryParse(match.Groups[1].Value, NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out var n)
            ? n : null;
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
            until = new DateTime(N(0, 4), 1, 1).AddMonths(N(4, 2) - 1).AddDays(N(6, 2) - 1);
            if (Regex.IsMatch(u, "^[0-9]{8}T[0-9]{6}Z$"))
                until = Local(new DateTimeOffset(N(0, 4), 1, 1, 0, 0, 0, TimeSpan.Zero)
                    .AddMonths(N(4, 2) - 1).AddDays(N(6, 2) - 1).AddHours(N(9, 2)).AddMinutes(N(11, 2))).Date;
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

    // The first occurrence after the start, or null
    static DateTime? NextRepeatDay(Rule rule, DateTime start)
    {
        if (rule.Count != null && rule.Count <= 1)
            return null;
        for (int k = 0, misses = 0; misses < 5000; k++)
        {
            if (start.Year + (long)k * rule.Interval > 9000)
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
    public const int DataVersion = 3;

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
    /// The local copy keeps only what the widget shows: ticked-off and deleted records go
    /// once they don't wait to be sent (one opened again elsewhere comes back with the sync).
    /// </summary>
    static void DropClosed(Dictionary<string, JsonObject> target, List<JsonObject> outbox, Func<JsonObject, bool> closed)
    {
        foreach (var (id, record) in target.ToList())
            if (closed(record) && !outbox.Any(w => J.Text(w["id"]) == id))
                target.Remove(id);
    }

    /// <summary>Changes from GET /api/v1/sync into the local copy.</summary>
    public static Cache MergeChanges(Cache? cache, JsonObject changes, List<JsonObject> outbox, List<JsonObject>? countdownOutbox)
    {
        cache = UpgradeCache(cache);
        MergeInto(cache.Items, changes["items"], outbox);
        MergeInto(cache.Countdowns, changes["countdowns"], countdownOutbox ?? []);
        DropClosed(cache.Items, outbox, r => J.Truthy(r["done_at"]) || J.Truthy(r["deleted_at"]));
        DropClosed(cache.Countdowns, countdownOutbox ?? [], r => J.Truthy(r["deleted_at"]));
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

    public ItemForm ItemForm(JsonObject item, string lang)
    {
        var day = "";
        var minutes = -1;
        var m = MomentsOf(item);
        if (m != null)
        {
            day = IsoDay(m.Start);
            minutes = m.AllDay ? -1 : m.Start.Hour * 60 + m.Start.Minute;
        }
        var reminders = J.Objects(item["reminders"]);
        var first = FirstKnownReminder(reminders, minutes >= 0);
        return new ItemForm
        {
            Title = J.Text(item["title"]),
            Day = day,
            Minutes = minutes,
            Reminder = first?.Key ?? (reminders.Count > 0 ? "other" : "none"),
            Notes = J.Text(item["notes"]),
            Repeat = T(lang, "repeat_shown", "rule", RepeatLabel(J.Str(item["rrule"]), lang))
        };
    }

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

    /// <summary>The item saved from the edit window. Everything the window doesn't show stays as it was.</summary>
    public JsonObject EditedItem(JsonObject item, ItemForm form, DateTimeOffset now)
    {
        var edited = J.CopyOf(item);
        var before = MomentsOf(item);
        var built = BuildFields(form.Title, form.Day, form.Minutes, form.Reminder == "other" ? "none" : form.Reminder, J.Str(item["tz"]));
        var builtStart = J.Str(built["start"]);
        var builtAllDay = J.Truthy(built["all_day"]);
        edited["title"] = built["title"]?.DeepClone();
        edited["notes"] = form.Notes ?? "";
        var sameMoment = before != null && builtStart != null && before.AllDay == builtAllDay
            && (builtAllDay ? J.Str(item["start"]) == builtStart : SameInstant(J.Str(item["start"]), builtStart));
        if (!sameMoment)
        {
            edited["start"] = builtStart;
            edited["all_day"] = builtAllDay;
            edited["end"] = null;
            if (before?.End != null && builtStart != null && before.AllDay == builtAllDay)
            {
                // The same length as before
                if (builtAllDay)
                    edited["end"] = IsoDay(AddDays(ParseDay(builtStart), DayDiff(before.End.Value, before.Start)));
                else
                    edited["end"] = LocalIso(Local(DateTimeOffset.Parse(builtStart, CultureInfo.InvariantCulture)
                        + (Moment(before.End.Value) - Moment(before.Start))));
            }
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

    static bool SameInstant(string? a, string? b)
    {
        if (a == null || b == null)
            return false;
        var ok1 = DateTimeOffset.TryParse(a, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var x);
        var ok2 = DateTimeOffset.TryParse(b, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var y);
        return ok1 && ok2 && x.UtcTicks == y.UtcTicks;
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
    List<Row> BackgroundRows(Dictionary<string, JsonObject> calendars, Dictionary<string, CalendarEvents> events, DateTime now, string lang)
    {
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
                if (group is not ("today" or "tomorrow" or "week"))
                    continue;
                var label = ShortLabel(item, now, lang);
                var color = J.Text(calendar["color"]);
                rows.Add(new Row
                {
                    TaskId = J.Text(item["id"]), Title = J.Text(item["title"]), Date = label.Text, Tone = label.Tone, Note = "",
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
            EventWhen(item, lang),
            J.Text(ev["location"]).Trim(),
            !string.IsNullOrEmpty(rrule) ? RepeatLabel(rrule, lang) : "",
            J.Text(ev["notes"]).Trim());
    }
}
