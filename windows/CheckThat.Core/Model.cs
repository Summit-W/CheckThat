using System.Text.Json.Nodes;

namespace CheckThat.Core;

// The records themselves (items, countdowns, calendars, events) stay JSON objects,
// as the server sends them: a field this version doesn't know survives an edit.

/// <summary>A row of the task list (an item of the user's, or a background event when Stripe is set).</summary>
public sealed record Row
{
    public string Key { get; init; } = "";       // tells the rows apart (Rules.RowKey)
    public string TaskId { get; init; } = "";
    public string Title { get; init; } = "";
    public string Date { get; init; } = "";
    public string Tone { get; init; } = "";      // "overdue", "today" or ""
    public string Note { get; init; } = "";
    public string Group { get; init; } = "";     // overdue, today, tomorrow, week, later, nodate
    public double Order { get; init; } = double.PositiveInfinity;
    public long Place { get; init; }             // the calendar's position in the user's order, 0 for own items
    public string Stripe { get; init; } = "";    // a background event's colour
    public bool Done { get; init; }              // ticked off just now, one of the ticks
    public bool Placeholder { get; init; }       // the stand-in row of a folded group
}

/// <summary>What was ticked off here and can still be taken back: the item before it and what became of it.</summary>
public sealed record Tick(string Key, JsonObject Before, JsonObject After);

public readonly record struct Label(string Text, string Tone);

public sealed record CountdownRow(string CountdownId, string Name, string Sub, int Days, string Word, bool Birthday);

public sealed record EventDetail(string CalendarId, string CalendarName, string Color, string Title, string Label,
                                 string When, string Location, string Repeat, string Notes);

/// <summary>What the form shows for an item.</summary>
public sealed record ItemForm
{
    public string Title { get; init; } = "";
    public string Day { get; init; } = "";       // "2026-11-27", or "" for no date
    public int Minutes { get; init; } = -1;      // time of day, or -1 for all day
    public string EndDay { get; init; } = "";    // "" for no end
    public int EndMinutes { get; init; } = -1;
    public int KeptMinutes { get; init; } = -1;  // the times to go back to when 'all day' is switched off again
    public int KeptEndMinutes { get; init; } = -1;
    public string Rrule { get; init; } = "";     // "" for no repeat
    public string Reminder { get; init; } = "none";
    public string Notes { get; init; } = "";
    public string DefaultDay { get; init; } = "";  // a new item: the day when its text names none
    public bool Manual { get; init; }              // a new item: a date was picked by hand, the text no longer moves it
    public bool Plain { get; init; }               // a new item: the title wasn't typed (from an event), nothing in it is a date
}

/// <summary>What the form shows for a repeat rule: Choice is "never", "DAILY", "WEEKLY", "MONTHLY", "YEARLY" or "custom".</summary>
public sealed record RepeatForm
{
    public string Choice { get; init; } = "never";
    public string Freq { get; init; } = "WEEKLY";
    public int Interval { get; init; } = 1;
    public List<int> Weekdays { get; init; } = [];   // 0 = Monday
    public string Until { get; init; } = "";         // the last day, or ""
    public int Count { get; init; }                  // how many more times, or 0
    public string Kept { get; init; } = "";          // the panel: a custom rule as it came, until its details are changed
}

/// <summary>The day and time found in a text: Day "" when nothing was, Minutes -1 without a time, EndDay "" without an end.</summary>
public sealed record Recognized(string Title, string Day, int Minutes, string EndDay, int EndMinutes);

/// <summary>An item or an event on one day of the calendar.</summary>
public sealed record DayEntry
{
    public string ItemId { get; init; } = "";
    public string Title { get; init; } = "";
    public string Time { get; init; } = "";
    public string Until { get; init; } = "";
    public bool AllDay { get; init; }
    public string Part { get; init; } = "whole";     // "whole", or "first", "middle", "last" of an item over more days
    public string Occurrence { get; init; } = "";    // the day of a repeating item's occurrence
    public bool Done { get; init; }
    public bool Dim { get; init; }                   // ticked off, or an event that is over
    public string Stripe { get; init; } = "";        // a background event's colour
}

/// <summary>A row of an open day. CanTick: of a repeating item only its next occurrence, or a tick to take off.</summary>
public sealed record DayRow(string Key, string TaskId, string Title, string Note, string Date, string Tone, string Stripe, bool Done, bool Dim, bool CanTick);

/// <summary>A bar in a week of the month: From and To are 0 = Monday, OpenLeft and OpenRight say it goes on outside the week.</summary>
public sealed record WeekBar(string ItemId, string Title, int From, int To, int Lane, bool OpenLeft, bool OpenRight,
                             bool Done, bool Dim, string Stripe);

/// <summary>What the countdown window shows.</summary>
public sealed record CountdownForm
{
    public string Name { get; init; } = "";
    public string Day { get; init; } = "";
    public bool Birthday { get; init; } = true;
    public bool YearKnown { get; init; } = true;
    public bool Reminders { get; init; } = true;
}


/// <summary>The local copy of the server's data.</summary>
public sealed class Cache
{
    public long Rev { get; set; }
    public Dictionary<string, JsonObject> Items { get; set; } = new();
    public Dictionary<string, JsonObject> Countdowns { get; set; } = new();
    public Dictionary<string, JsonObject> Calendars { get; set; } = new();
    public int Data { get; set; }
    /// <summary>Which data on the server this copy came from (null until the first download).</summary>
    public string? DataId { get; set; }

    public Dictionary<string, JsonObject> Of(string kind) => kind == "countdowns" ? Countdowns : Items;

    public static Cache FromJson(JsonNode? node)
    {
        var o = node as JsonObject;
        return new Cache
        {
            Rev = J.Long(o?["rev"]),
            Items = J.Map(o?["items"]),
            Countdowns = J.Map(o?["countdowns"]),
            Calendars = J.Map(o?["calendars"]),
            Data = (int)J.Long(o?["data"]),
            DataId = J.Str(o?["data_id"])
        };
    }

    public JsonObject ToJson()
    {
        var json = new JsonObject
        {
            ["rev"] = Rev,
            ["items"] = J.FromMap(Items),
            ["countdowns"] = J.FromMap(Countdowns),
            ["calendars"] = J.FromMap(Calendars),
            ["data"] = Data
        };
        if (DataId != null)
            json["data_id"] = DataId;
        return json;
    }
}

/// <summary>The downloaded events of one background calendar.</summary>
public sealed record CalendarEvents(JsonNode? EventsRev, List<JsonObject> Events)
{
    public static Dictionary<string, CalendarEvents> MapFromJson(JsonNode? node)
    {
        var map = new Dictionary<string, CalendarEvents>();
        if (node is JsonObject o)
            foreach (var (id, value) in o)
                map[id] = new CalendarEvents(value?["events_rev"]?.DeepClone(),
                    (value?["events"] as JsonArray)?.OfType<JsonObject>().Select(e => (JsonObject)e.DeepClone()).ToList() ?? []);
        return map;
    }

    public static JsonObject MapToJson(Dictionary<string, CalendarEvents> map)
    {
        var o = new JsonObject();
        foreach (var (id, value) in map)
            o[id] = new JsonObject
            {
                ["events_rev"] = value.EventsRev?.DeepClone(),
                ["events"] = new JsonArray(value.Events.Select(e => (JsonNode)e.DeepClone()).ToArray())
            };
        return o;
    }
}
