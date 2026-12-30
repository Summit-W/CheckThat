using System.Text.Json.Nodes;
using CheckThat.Core;
using Xunit;

namespace CheckThat.Core.Tests;

/// <summary>Dates .NET can't count with (JavaScript can): one such record must not take the whole list or month down.</summary>
public class BadDatesTest
{
    static readonly Rules R = new(TimeZoneInfo.FindSystemTimeZoneById("Europe/Prague"), "Europe/Prague");
    static readonly DateTimeOffset Now = DateTimeOffset.Parse("2026-11-24T12:00:00+01:00");

    [Theory]
    [InlineData("2026-11-24", true, "FREQ=DAILY;UNTIL=00000101", 1)]
    [InlineData("2026-11-24", true, "FREQ=DAILY;UNTIL=99999999", 7)]
    [InlineData("2026-11-24", true, "FREQ=DAILY;UNTIL=99991231T235959Z", 7)]
    [InlineData("2026-11-24", true, "FREQ=YEARLY;INTERVAL=99999999999", 1)]
    [InlineData("2026-11-24", true, "FREQ=DAILY;COUNT=99999999999", 7)]
    [InlineData("0000-01-01", true, null, 0)]
    [InlineData("9999-12-31T23:59:59-10:00", false, null, 0)]
    public void NothingFails(string start, bool allDay, string? rrule, int days)
    {
        var item = new JsonObject { ["id"] = "x", ["title"] = "X", ["start"] = start, ["all_day"] = allDay, ["rrule"] = rrule, ["updated_at"] = "2026-11-20T10:00:00Z" };
        var items = new Dictionary<string, JsonObject> { ["x"] = item };
        var shown = R.DaysWith(items, new(), new(), "2026-11-24", "2026-11-30", Now, "cs");
        Assert.Equal(days, shown.Sum(day => day.Value.Count));
        Assert.Single(R.ListRows(items, new(), new(), Now, "cs", "all", "week"));
        R.WeekBars(items, new(), new(), "2026-11-23", Now, "cs");
        R.DoneVersion(item, Now);
        R.ItemForm(item);
    }
}
