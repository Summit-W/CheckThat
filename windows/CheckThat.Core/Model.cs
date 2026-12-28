using System.Text.Json.Nodes;

namespace CheckThat.Core;

// The records themselves (items, countdowns, calendars, events) stay JSON objects,
// as the server sends them: a field this version doesn't know survives an edit.

/// <summary>A row of the task list (an item of the user's, or a background event when Stripe is set).</summary>
public sealed record Row
{
    public string TaskId { get; init; } = "";
    public string Title { get; init; } = "";
    public string Date { get; init; } = "";
    public string Tone { get; init; } = "";      // "overdue", "today" or ""
    public string Note { get; init; } = "";
    public string Group { get; init; } = "";     // overdue, today, tomorrow, week, later, nodate
    public double Order { get; init; } = double.PositiveInfinity;
    public long Place { get; init; }             // the calendar's position in the user's order, 0 for own items
    public string Stripe { get; init; } = "";    // a background event's colour
    public bool Placeholder { get; init; }       // the stand-in row of a folded group
}

public readonly record struct Label(string Text, string Tone);

public sealed record CountdownRow(string CountdownId, string Name, string Sub, int Days, string Word, bool Birthday);

public sealed record EventDetail(string CalendarId, string CalendarName, string Color, string Title, string Label,
                                 string When, string Location, string Repeat, string Notes);

/// <summary>What the edit window shows for an item.</summary>
public sealed record ItemForm
{
    public string Title { get; init; } = "";
    public string Day { get; init; } = "";       // "2026-11-27", or "" for no date
    public int Minutes { get; init; } = -1;      // time of day, or -1 for none
    public string Reminder { get; init; } = "none";
    public string Notes { get; init; } = "";
    public string Repeat { get; init; } = "";
}

/// <summary>What the countdown window shows.</summary>
public sealed record CountdownForm
{
    public string Name { get; init; } = "";
    public string Day { get; init; } = "";
    public bool Birthday { get; init; } = true;
    public bool YearKnown { get; init; } = true;
    public bool Reminders { get; init; } = true;
}

public sealed record QuickDay(string Key, string Day);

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
