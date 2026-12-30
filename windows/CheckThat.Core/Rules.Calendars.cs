using System.Globalization;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;

namespace CheckThat.Core;

/// <summary>A row of the list of background calendars.</summary>
public sealed record CalendarRow(string CalendarId, string Name, string Color, string State, bool Failed, bool Shown);

/// <summary>A colour to pick from; Palette is the place of one from the phone's wallpaper, 0 for a fixed one.</summary>
public sealed record CalendarColor(string Color, int Palette, string Name);

/// <summary>A background calendar being added (Id "") or edited.</summary>
public sealed record CalendarForm
{
    public string Id { get; init; } = "";
    public bool FromFile { get; init; }
    public string Url { get; init; } = "";
    public string Name { get; init; } = "";
    public string Color { get; init; } = "";
    public int Palette { get; init; }
    public string FileName { get; init; } = "";
}

// Managing the background calendars. They live on the server and change only with a connection.
public sealed partial class Rules
{
    /// <summary>The fixed colours (calendarColors in server/calendars.go), named in color_names.</summary>
    public static readonly string[] CalendarColorSet =
    [
        "#2FA39A", "#E08A3C", "#C26ACF", "#5BB8E8", "#6DAE4F", "#D9605A", "#C9A43A", "#8F889B",
        "#5C7FD6", "#9A7BE0", "#A5B93B", "#A9795A", "#B04A6E", "#E89A86", "#6CCBA0", "#B5A2E6"
    ];
    public const int MaxCalendarSize = 5 * 1024 * 1024;

    /// <summary>In the user's order.</summary>
    public static List<JsonObject> ManagedCalendars(Dictionary<string, JsonObject> calendars) => calendars.Values
        .Where(c => !J.Truthy(c["deleted_at"]))
        .OrderBy(c => J.Long(c["position"])).ThenBy(c => J.Text(c["created_at"]), StringComparer.Ordinal)
        .ThenBy(c => J.Text(c["id"]), StringComparer.Ordinal).ToList();

    static string ColorOf(JsonObject calendar) => J.Text(calendar["color"]) is { Length: > 0 } color ? color : DefaultStripe;

    /// <summary>'Zobrazeno 3 ze 4'</summary>
    public static string CalendarsShown(Dictionary<string, JsonObject> calendars, string lang)
    {
        var list = ManagedCalendars(calendars);
        var shown = list.Count(c => !J.Truthy(c["hidden"]));
        return list.Count == 0 ? T(lang, "no_calendars")
            : Texts.T(lang, "calendars_shown", new Dictionary<string, object> { ["n"] = shown, ["total"] = list.Count }, shown);
    }

    /// <summary>'právě teď', 'před 5 min', 'před 2 h', 'dnes 6:00', '28. 11.' (as in the app)</summary>
    public string AgoText(DateTimeOffset at, DateTimeOffset now, string lang)
    {
        var minutes = (int)Math.Floor((now - at).TotalMinutes);
        var local = Local(at);
        var diff = DayDiff(Local(now), local);
        return minutes < 1 ? T(lang, "just_now")
            : minutes < 60 ? T(lang, "minutes_ago", "n", minutes)
            : minutes < 6 * 60 ? T(lang, "hours_ago", "n", minutes / 60)
            : diff is 0 or 1 ? T(lang, diff == 0 ? "today_lower" : "yesterday_lower") + " " + ClockOf(local)
            : ShortDate(local, lang);
    }

    static string CalendarError(string code, string lang)
    {
        var key = "calendar_error_" + code;
        return T(lang, Texts.Has(key) ? key : "calendar_error_other");
    }

    /// <summary>'Aktualizováno před 12 min', 'Nahraný soubor · 28. 11.', 'Adresa neodpovídá · další pokus za hodinu'</summary>
    public string CalendarState(JsonObject calendar, DateTimeOffset now, string lang)
    {
        var isUrl = J.Text(calendar["source"]) == "url";
        if (J.Text(calendar["error_code"]) is { Length: > 0 } code)
            return CalendarError(code, lang) + (isUrl ? " · " + T(lang, "retry_in_an_hour") : "");
        DateTimeOffset? fetched = DateTimeOffset.TryParse(J.Text(calendar["last_fetch_at"]), CultureInfo.InvariantCulture,
            DateTimeStyles.AssumeUniversal, out var at) ? at : null;
        if (!isUrl)
            return T(lang, "uploaded_file") + (fetched is { } day ? " · " + ShortDate(Local(day), lang) : "");
        return fetched is { } moment ? Capitalized(T(lang, "updated", "ago", AgoText(moment, now, lang))) : "";
    }

    public List<CalendarRow> CalendarRows(Dictionary<string, JsonObject> calendars, DateTimeOffset now, string lang) =>
        ManagedCalendars(calendars).Select(c => new CalendarRow(J.Text(c["id"]), J.Text(c["name"]), ColorOf(c), CalendarState(c, now, lang),
            J.Truthy(c["error_code"]), !J.Truthy(c["hidden"]))).ToList();

    /// <summary>The ids after moving one to another place, or null when nothing moves.</summary>
    public static List<string>? MovedCalendar(Dictionary<string, JsonObject> calendars, string id, int to)
    {
        var ids = ManagedCalendars(calendars).Select(c => J.Text(c["id"])).ToList();
        var from = ids.IndexOf(id);
        if (from < 0 || to < 0 || to >= ids.Count || to == from)
            return null;
        ids.RemoveAt(from);
        ids.Insert(to, id);
        return ids;
    }

    /// <summary>The first fixed colour no calendar has yet (as the server picks one).</summary>
    public static string FreeColor(Dictionary<string, JsonObject> calendars)
    {
        var list = ManagedCalendars(calendars);
        var used = list.Select(c => J.Text(c["color"]).ToUpperInvariant()).ToHashSet();
        return CalendarColorSet.FirstOrDefault(c => !used.Contains(c)) ?? CalendarColorSet[list.Count % CalendarColorSet.Length];
    }

    public static CalendarForm CalendarForm(Dictionary<string, JsonObject> calendars, string id) =>
        !calendars.TryGetValue(id, out var calendar) ? new CalendarForm { Color = FreeColor(calendars) } : new CalendarForm
        {
            Id = J.Text(calendar["id"]),
            FromFile = J.Text(calendar["source"]) != "url",
            Url = J.Text(calendar["url"]),
            Name = J.Text(calendar["name"]),
            Color = ColorOf(calendar),
            Palette = (int)J.Long(calendar["palette"])
        };

    /// <summary>The colours to pick from; a calendar's colour from the phone's wallpaper comes first.</summary>
    public static List<CalendarColor> CalendarColors(JsonObject? calendar, string lang)
    {
        var list = CalendarColorSet.Select((color, i) => new CalendarColor(color, 0, Texts.List(lang, "color_names")[i])).ToList();
        if (calendar != null && J.Long(calendar["palette"]) is > 0 and var place)
            list.Insert(0, new CalendarColor(J.Text(calendar["color"]), (int)place,
                Texts.T(lang, "wallpaper_color", new Dictionary<string, object> { ["place"] = place, ["total"] = 16 })));
        return list;
    }

    public static bool SameColor(string color, int palette, CalendarForm form) =>
        palette == form.Palette && color.Equals(form.Color, StringComparison.OrdinalIgnoreCase);

    public static bool CalendarFormReady(CalendarForm form) =>
        form.Id != "" || (form.FromFile ? form.FileName : form.Url.Trim()) != "";

    /// <summary>What to send for a new calendar (a file goes in the body, these in the address).</summary>
    public static JsonObject NewCalendarFields(CalendarForm form)
    {
        var fields = new JsonObject { ["color"] = form.Color };
        if (form.Name.Trim() != "")
            fields["name"] = form.Name.Trim();
        if (form.FromFile)
            fields["filename"] = form.FileName;
        else
            fields["url"] = form.Url.Trim();
        return fields;
    }

    /// <summary>What an edit changed; empty when nothing did.</summary>
    public static JsonObject CalendarChanges(CalendarForm form, JsonObject calendar)
    {
        var fields = new JsonObject();
        if (form.Name.Trim() != "" && form.Name.Trim() != J.Text(calendar["name"]))
            fields["name"] = form.Name.Trim();
        if (!SameColor(ColorOf(calendar), (int)J.Long(calendar["palette"]), form))
        {
            fields["color"] = form.Color;
            if (form.Palette > 0)
                fields["palette"] = form.Palette;
        }
        if (J.Text(calendar["source"]) == "url" && form.Url.Trim() != J.Text(calendar["url"]))
            fields["url"] = form.Url.Trim();
        return fields;
    }

    /// <summary>A refused change in words, and the field it is about: "source", "name", "color" or "".</summary>
    public static (string Field, string Text) CalendarProblem(int status, string text, string code, string lang) =>
        status == 0 ? ("", T(lang, "needs_server"))
        : code == "invalid_color" ? ("color", T(lang, "color_unsupported"))
        : code == "" ? ("", T(lang, "error", "error", status + (text != "" ? " " + text : "")))
        : (code is "invalid_url" or "unreachable" or "http_status" or "not_ical" or "too_large" or "too_many_events" ? "source"
            : code is "invalid_name" or "name_taken" ? "name" : "", CalendarError(code, lang));

    /// <summary>The code of the server's answer to a refused change: {"detail": …, "code": "name_taken"}</summary>
    public static string ProblemCode(string text)
    {
        try
        {
            return JsonNode.Parse(text) is JsonObject answer ? J.Text(answer["code"]) : "";
        }
        catch (JsonException)
        {
            return "";
        }
    }

    /// <summary>The name a calendar gets from a file: its X-WR-CALNAME, else the file's name without .ics.</summary>
    public static string CalendarNameOf(string ics, string fileName)
    {
        var line = Regex.Split(Regex.Replace(ics, @"\r?\n[ \t]", ""), @"\r?\n")
            .FirstOrDefault(l => l.StartsWith("X-WR-CALNAME", StringComparison.OrdinalIgnoreCase)) ?? "";
        var name = line[(line.IndexOf(':') + 1)..].Trim().Replace(@"\,", ",").Replace(@"\;", ";").Replace(@"\n", " ").Replace(@"\\", @"\");
        return line.Contains(':') && name != "" ? name
            : Regex.Replace(fileName[(fileName.LastIndexOf('/') + 1)..], @"\.ics$", "", RegexOptions.IgnoreCase).Trim();
    }
}
