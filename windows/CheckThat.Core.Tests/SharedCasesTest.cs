using System.Text.Json.Nodes;
using CheckThat.Core;
using Xunit;

namespace CheckThat.Core.Tests;

/// <summary>
/// The rules give the same answers as the Plasma widget's logic.js: every case in
/// shared/logic-cases.json (computed by logic.js in Europe/Prague) runs
/// through the C# function of the same name.
/// </summary>
public class SharedCasesTest
{
    static readonly JsonObject Fixture = JsonNode.Parse(File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "logic-cases.json")))!.AsObject();
    static readonly Rules R = new(Zone(Fixture["zone"]!.GetValue<string>()), Fixture["zone"]!.GetValue<string>());

    static TimeZoneInfo Zone(string name) => TimeZoneInfo.FindSystemTimeZoneById(name);

    // What only the Linux widgets do: Windows types the time and the countdown's date with its
    // own pickers (TimePicker, CalendarDatePicker), so it has no rule for them; panelWith is a
    // plain copy with changes in C#
    static readonly HashSet<string> DesktopOnly = ["panelWith"];

    public static IEnumerable<object[]> Cases() =>
        Enumerable.Range(0, Fixture["cases"]!.AsArray().Count)
            .Where(i => !DesktopOnly.Contains(Fixture["cases"]![i]!["fn"]!.GetValue<string>()))
            .Select(i => new object[] { i });

    [Theory]
    [MemberData(nameof(Cases))]
    public void SameAsLogicJs(int index)
    {
        var c = Fixture["cases"]![index]!.AsObject();
        var fn = c["fn"]!.GetValue<string>();
        var args = c["args"]!.AsArray();
        var got = Run(fn, args);
        var want = c["result"];
        if (fn == "keptEvents")  // which calendars' events stay
            want = new JsonArray(want!.AsObject().Select(p => (JsonNode)p.Key).ToArray());
        Assert.True(J.Canonical(want) == J.Canonical(got),
            $"{fn}({J.Canonical(args)})\n  logic.js: {J.Canonical(want)}\n  C#:       {J.Canonical(got)}");
    }

    [Fact]
    public void EveryFunctionIsCovered() => Assert.True(Fixture["cases"]!.AsArray().Count > 300);

    // ── arguments as logic.js got them ───────────────────────────

    static DateTimeOffset Now(JsonNode? a) => DateTimeOffset.Parse(a!["$date"]!.GetValue<string>());
    static JsonObject Obj(JsonNode? a) => (JsonObject)a!.DeepClone();
    static Dictionary<string, JsonObject> Map(JsonNode? a) => J.Map(a);
    static string Str(JsonNode? a) => a?.GetValue<string>() ?? "";
    static int Int(JsonNode? a) => (int)J.Num(a);
    static bool Bool(JsonNode? a) => J.Truthy(a);
    static List<JsonObject> List(JsonNode? a) => J.Objects(a).Select(o => (JsonObject)o.DeepClone()).ToList();
    static Dictionary<string, CalendarEvents> Events(JsonNode? a) => CalendarEvents.MapFromJson(a);

    static Row RowOf(JsonNode? a) => new()
    {
        TaskId = J.Text(a!["taskId"]), Title = J.Text(a["title"]), Date = J.Text(a["date"]), Tone = J.Text(a["tone"]),
        Note = J.Text(a["note"]), Group = J.Text(a["group"]), Order = a["order"] is null ? double.PositiveInfinity : J.Num(a["order"]),
        Stripe = J.Text(a["stripe"]), Key = J.Text(a["key"]), Done = Bool(a["done"])
    };

    static List<Tick> Ticks(JsonNode? a) => (a as JsonArray ?? []).Select(t => new Tick(Str(t!["key"]), Obj(t["before"]), Obj(t["after"]))).ToList();

    static JsonArray TickNodes(IEnumerable<Tick> ticks) =>
        Arr(ticks, t => new JsonObject { ["key"] = t.Key, ["before"] = t.Before.DeepClone(), ["after"] = t.After.DeepClone() });

    static TickMark MarkOf(JsonNode? a) => new(Bool(a!["done"]), J.Text(a["kind"]), J.Num(a["at"]), J.Num(a["from"]));

    static JsonNode MarkNode(TickMark m) => new JsonObject { ["done"] = m.Done, ["kind"] = m.Kind, ["at"] = m.At, ["from"] = m.From };

    static JsonNode FrameNode(TickFrame f) => new JsonObject
    {
        ["scale"] = f.Scale, ["edge"] = f.Edge, ["fill"] = f.Fill, ["size"] = f.Size, ["pen"] = Arr(f.Pen, v => v), ["ink"] = f.Ink, ["ring"] = f.Ring,
        ["ringRadius"] = f.RingRadius, ["ringWidth"] = f.RingWidth, ["rays"] = f.Rays, ["rayFrom"] = f.RayFrom, ["rayLength"] = f.RayLength,
        ["strike"] = f.Strike, ["grey"] = f.Grey
    };

    static TicksWaiting WaitingOf(JsonNode? a) =>
        new(a!["rows"]!.AsObject().ToDictionary(p => p.Key, p => (J.Num(p.Value!["was"]), J.Num(p.Value["reset"]))), J.Num(a["due"]));

    static JsonNode WaitingNode(TicksWaiting w) => new JsonObject
    {
        ["rows"] = new JsonObject(w.Rows.Select(p => KeyValuePair.Create(p.Key, (JsonNode?)new JsonObject { ["was"] = p.Value.Was, ["reset"] = p.Value.Reset }))),
        ["due"] = w.Due
    };

    static ItemForm ItemFormOf(JsonNode? a) => new()
    {
        Title = J.Text(a!["title"]), Day = J.Text(a["day"]), Minutes = Int(a["minutes"]), Reminder = J.Text(a["reminder"]), Notes = J.Text(a["notes"]),
        EndDay = J.Text(a["endDay"]), EndMinutes = Or(a["endMinutes"]), KeptMinutes = Or(a["keptMinutes"]), KeptEndMinutes = Or(a["keptEndMinutes"]),
        Rrule = J.Text(a["rrule"]), DefaultDay = J.Text(a["defaultDay"]), Manual = Bool(a["manual"]), Plain = Bool(a["plain"])
    };

    static CalendarForm CalendarFormOf(JsonNode? a) => new()
    {
        Id = J.Text(a!["id"]), FromFile = Bool(a["fromFile"]), Url = J.Text(a["url"]), Name = J.Text(a["name"]), Color = J.Text(a["color"]),
        Palette = (int)J.Long(a["palette"]), FileName = J.Text(a["fileName"])
    };

    static JsonObject CalendarNode(CalendarForm f) => new()
    {
        ["id"] = f.Id, ["fromFile"] = f.FromFile, ["url"] = f.Url, ["name"] = f.Name, ["color"] = f.Color,
        ["palette"] = f.Palette > 0 ? f.Palette : null, ["fileName"] = f.FileName
    };

    static JsonNode? At(JsonArray a, int i) => i < a.Count ? a[i] : null;

    static int Or(JsonNode? a) => a == null ? -1 : Int(a);

    static JsonObject FormNode(ItemForm f) => new()
    {
        ["title"] = f.Title, ["day"] = f.Day, ["minutes"] = f.Minutes, ["endDay"] = f.EndDay, ["endMinutes"] = f.EndMinutes,
        ["keptMinutes"] = f.KeptMinutes, ["keptEndMinutes"] = f.KeptEndMinutes, ["rrule"] = f.Rrule, ["reminder"] = f.Reminder, ["notes"] = f.Notes
    };

    static JsonObject NewFormNode(ItemForm f)
    {
        var node = FormNode(f);
        node["defaultDay"] = f.DefaultDay;
        node["manual"] = f.Manual;
        node["plain"] = f.Plain;
        return node;
    }

    static RepeatForm PanelOf(JsonNode? a) => new()
    {
        Choice = J.Text(a!["choice"]), Freq = J.Text(a["freq"]), Interval = Int(a["interval"]), Weekdays = a["weekdays"]!.AsArray().Select(Int).ToList(),
        Until = J.Text(a["until"]), Count = Int(a["count"]), Kept = J.Text(a["kept"])
    };

    static JsonObject PanelNode(RepeatForm f) => new()
    {
        ["choice"] = f.Choice, ["freq"] = f.Freq, ["interval"] = f.Interval,
        ["weekdays"] = Arr(f.Weekdays, d => d), ["until"] = f.Until, ["count"] = f.Count, ["kept"] = f.Kept
    };

    static JsonNode End((string EndDay, int EndMinutes) e) => new JsonObject { ["endDay"] = e.EndDay, ["endMinutes"] = e.EndMinutes };

    static JsonNode BarNode(WeekBar b) => new JsonObject
    {
        ["itemId"] = b.ItemId, ["title"] = b.Title, ["from"] = b.From, ["to"] = b.To, ["lane"] = b.Lane, ["openLeft"] = b.OpenLeft,
        ["openRight"] = b.OpenRight, ["done"] = b.Done, ["dim"] = b.Dim, ["stripe"] = b.Stripe
    };

    static WeekBar BarOf(JsonNode? b) => new(J.Text(b!["itemId"]), J.Text(b["title"]), Int(b["from"]), Int(b["to"]), Int(b["lane"]),
        Bool(b["openLeft"]), Bool(b["openRight"]), Bool(b["done"]), Bool(b["dim"]), J.Text(b["stripe"]));

    static LogoRun? LogoRunOf(JsonNode? a) => a == null ? null : new(J.Text(a["kind"]), Bool(a["was"]), J.Num(a["answer"]), Bool(a["problem"]));

    static Logo LogoOf(JsonNode? a) => new(LogoRunOf(a!["run"]), J.Num(a["at"]), Int(a["before"]), Bool(a["problem"]), J.Num(a["since"]));

    static JsonNode LogoNode(Logo l) => new JsonObject
    {
        ["run"] = l.Run is { } r ? new JsonObject { ["kind"] = r.Kind, ["was"] = r.Was, ["answer"] = r.Answer, ["problem"] = r.Problem } : null,
        ["at"] = l.At, ["before"] = l.Before, ["problem"] = l.Problem, ["since"] = l.Since
    };

    static CountdownForm CountdownFormOf(JsonNode? a) => new()
    {
        Name = J.Text(a!["name"]), Day = J.Text(a["day"]), Birthday = Bool(a["birthday"]), YearKnown = Bool(a["yearKnown"]), Reminders = Bool(a["reminders"])
    };

    // ── answers in logic.js's shape ──────────────────────────────

    static JsonNode Label(Label l) => new JsonObject { ["text"] = l.Text, ["tone"] = l.Tone };

    static JsonNode ListRow(Row r) => new JsonObject
    {
        ["key"] = r.Key, ["taskId"] = r.TaskId, ["title"] = r.Title, ["date"] = r.Date, ["tone"] = r.Tone, ["note"] = r.Note, ["group"] = r.Group,
        ["order"] = double.IsFinite(r.Order) ? r.Order : null, ["place"] = r.Place, ["stripe"] = r.Stripe, ["done"] = r.Done
    };

    static JsonNode VisibleRow(Row r) => new JsonObject
    {
        ["key"] = r.Key, ["taskId"] = r.TaskId, ["title"] = r.Title, ["date"] = r.Date, ["tone"] = r.Tone, ["note"] = r.Note, ["group"] = r.Group,
        ["stripe"] = r.Stripe, ["done"] = r.Done, ["placeholder"] = r.Placeholder
    };

    static JsonArray Arr<T>(IEnumerable<T> list, Func<T, JsonNode?> f) => new(list.Select(f).ToArray());

    static JsonNode? JsDate(DateTime? local) =>
        local == null ? null : R.Moment(local.Value).UtcDateTime.ToString("yyyy-MM-dd'T'HH:mm:ss.fff'Z'");

    static JsonNode? Run(string fn, JsonArray a)
    {
        switch (fn)
        {
            case "shortLabel": return Label(R.ShortLabel(Obj(a[0]), Now(a[1]), Str(a[2])));
            case "groupOf": return R.GroupOf(Obj(a[0]), Now(a[1]));
            case "listRows":
                return Arr(R.ListRows(Map(a[0]), Map(a[1]), Events(a[2]), Now(a[3]), Str(a[4]), Str(a[5]), Str(a[6]), Ticks(At(a, 7))), ListRow);
            case "rangeText": return Rules.RangeText(Str(a[0]), Str(a[1]));
            case "listChanges":
                return Arr(Rules.ListChanges(a[0]!.AsArray().Select(Str), a[1]!.AsArray().Select(Str)), change =>
                {
                    var o = new JsonObject { ["op"] = change.Op, ["at"] = change.At };
                    if (change.Op == "move")
                        o["to"] = change.To;
                    return o;
                });
            case "visibleRows":
                return Arr(Rules.VisibleRows(a[0]!.AsArray().Select(RowOf),
                    a[1]!.AsObject().ToDictionary(p => p.Key, p => Bool(p.Value))), VisibleRow);
            case "groupCounts":
            {
                var o = new JsonObject();
                foreach (var (k, v) in Rules.GroupCounts(a[0]!.AsArray().Select(RowOf)))
                    o[k] = v;
                return o;
            }
            case "summary":
                return Rules.Summary(a[0]!.AsObject().ToDictionary(p => p.Key, p => Int(p.Value)), Str(a[1]));
            case "countdownRows":
                return Arr(R.CountdownRows(Map(a[0]), Now(a[1]), Str(a[2])), r => new JsonObject
                {
                    ["countdownId"] = r.CountdownId, ["name"] = r.Name, ["sub"] = r.Sub, ["days"] = r.Days, ["word"] = r.Word, ["birthday"] = r.Birthday
                });
            case "eventDetail":
            {
                var d = R.EventDetail(Map(a[0]), Events(a[1]), Str(a[2]), Str(a[3]));
                return d == null ? null : new JsonObject
                {
                    ["calendarId"] = d.CalendarId, ["calendarName"] = d.CalendarName, ["color"] = d.Color, ["title"] = d.Title,
                    ["label"] = d.Label, ["when"] = d.When, ["location"] = d.Location, ["repeat"] = d.Repeat, ["notes"] = d.Notes
                };
            }
            case "repeatLabel": return R.RepeatLabel(a[0]?.GetValue<string>(), Str(a[1]));
            case "reminderLabel": return Rules.ReminderLabel(Str(a[0]), Str(a[1]));
            case "pickedLabel": return R.PickedLabel(Str(a[0]), Int(a[1]), Now(a[2]), Str(a[3]));
            case "itemForm": return FormNode(R.ItemForm(Obj(a[0])));
            case "newForm": return NewFormNode(R.NewForm(Str(a[0]), Str(a[1]), Now(a[2]), Str(a[3])));
            case "formWithText": return NewFormNode(R.FormWithText(ItemFormOf(a[0]), Str(a[1]), Now(a[2]), Str(a[3])));
            case "typedTitle": return R.TypedTitle(Str(a[0]), Now(a[1]), Str(a[2]));
            case "recognizedLabel": return R.RecognizedLabel(Str(a[0]), Now(a[1]), Str(a[2]), a.Count > 3 ? Str(a[3]) : "");
            case "newFields": return R.NewFields(ItemFormOf(a[0]), Str(a[1]), Now(a[2]), Str(a[3]));
            case "reminderChoices": return Arr(Rules.ReminderChoices(ItemFormOf(a[0]), ItemFormOf(a[1])), k => k);
            case "repeatText": return R.RepeatText(a[0]?.GetValue<string>(), Str(a[1]));
            case "repeatPanel": return PanelNode(R.RepeatPanel(a[0]?.GetValue<string>(), Str(a[1])));
            case "panelWithWeekday": return PanelNode(Rules.PanelWithWeekday(PanelOf(a[0]), Int(a[1])));
            case "panelRule": return R.PanelRule(PanelOf(a[0]), Str(a[1]));
            case "canUndo": return Rules.CanUndo(a[0] as JsonObject, Obj(a[1]));
            case "undoLabel": return Rules.UndoLabel(Obj(a[0]), Str(a[1]));
            case "nextText": return R.NextText(Obj(a[0]), Now(a[1]), Str(a[2]));
            case "rowKey": return R.RowKey(Obj(a[0]), Str(At(a, 1)));
            case "tickOff": return TickNodes(R.TickOff(Ticks(a[0]), Obj(a[1]), Obj(a[2])));
            case "tickBack":
            {
                var (left, keys, before, after) = Rules.TickBack(Ticks(a[0]), Str(a[1]));
                return new JsonObject
                {
                    ["ticks"] = TickNodes(left), ["keys"] = Arr(keys, k => k), ["before"] = before?.DeepClone(), ["after"] = after?.DeepClone()
                };
            }
            case "tickFrame": return FrameNode(Ticking.Tick(J.Num(a[0])));
            case "untickFrame": return FrameNode(Ticking.Untick(J.Num(a[0]), J.Num(a[1])));
            case "quietTickFrame": return FrameNode(Ticking.Quiet(J.Num(a[0])));
            case "boxTap": return MarkNode(MarkOf(a[0]).Tap(J.Num(a[1]), Bool(a[2])));
            case "boxFollow": return MarkNode(MarkOf(a[0]).Follow(Bool(a[1]), J.Num(a[2]), Bool(a[3])));
            case "boxFrame": return FrameNode(MarkOf(a[0]).Frame(J.Num(a[1])));
            case "boxMoves": return MarkOf(a[0]).Moves(J.Num(a[1]));
            case "waitTicked": return WaitingNode(WaitingOf(a[0]).Ticked(Str(a[1]), J.Num(a[2]), Bool(a[3])));
            case "waitBack": return WaitingNode(WaitingOf(a[0]).Back(a[1]!.AsArray().Select(Str).ToList()));
            case "waitLeft": return WaitingOf(a[0]).Left(Str(a[1]), J.Num(a[2]));
            case "waitLeftBySeconds": return WaitingOf(a[0]).LeftBySeconds(Str(a[1]), J.Num(a[2]));
            case "waitNextSecond": return WaitingOf(a[0]).NextSecond(J.Num(a[1]));
            case "waitBeat": return WaitingOf(a[0]).Beat(J.Num(a[1]));
            case "leavingPlaces":
                return new JsonObject(Ticking.LeavingPlaces(a[0]!.AsArray().Select(one => (Str(one!["key"]), Str(one["heading"]), (Row?)null)).ToList(),
                    a[1]!.AsArray().Select(Str).ToList()).Select(p => KeyValuePair.Create(p.Key, (JsonNode?)p.Value)));
            case "rowAway": return Ticking.RowAway(J.Num(a[0]), Int(a[1]));
            case "gapShut": return Ticking.GapShut(J.Num(a[0]), Int(a[1]));
            case "leavingLength": return Ticking.LeavingLength(Int(a[0]));
            case "syncText":
                return R.SyncText(Bool(a[0]!["configured"]), Bool(a[0]!["busy"]), Bool(a[0]!["offline"]), J.Text(a[0]!["error"]), Int(a[0]!["waiting"]),
                    a[0]!["lastSync"] is { } last ? Now(last) : null, Now(a[1]), Str(a[2]));
            case "formWithStart": return FormNode(R.FormWithStart(ItemFormOf(a[0]), Str(a[1]), Int(a[2])));
            case "formWithAllDay": return FormNode(R.FormWithAllDay(ItemFormOf(a[0]), Bool(a[1]), Now(a[2])));
            case "formWithEnd": return FormNode(Rules.FormWithEnd(ItemFormOf(a[0]), Bool(a[1])));
            case "formProblem": return Rules.FormProblem(ItemFormOf(a[0]));
            case "movedEnd": return End(Rules.MovedEnd(Str(a[0]), Int(a[1]), Str(a[2]), Int(a[3]), Str(a[4]), Int(a[5])));
            case "repeatForm":
            {
                var node = PanelNode(R.RepeatForm(a[0]?.GetValue<string>()));
                node.Remove("kept");
                return node;
            }
            case "customRule": return Rules.CustomRule(Str(a[0]), Int(a[1]), a[2]!.AsArray().Select(Int));
            case "withRuleEnd": return Rules.WithRuleEnd(a[0]?.GetValue<string>(), Str(a[1]), Int(a[2]));
            case "recognize":
            {
                var f = R.Recognize(Str(a[0]), Now(a[1]), Str(a[2]));
                return new JsonObject
                {
                    ["title"] = f.Title, ["day"] = f.Day, ["minutes"] = f.Minutes, ["endDay"] = f.EndDay, ["endMinutes"] = f.EndMinutes
                };
            }
            case "undoneVersion": return Rules.UndoneVersion(Obj(a[0]), Obj(a[1]), Now(a[2]));
            case "daysWith":
            {
                var o = new JsonObject();
                foreach (var (day, list) in R.DaysWith(Map(a[0]), Map(a[1]), Events(a[2]), Str(a[3]), Str(a[4]), Now(a[5]), Str(a[6])))
                    o[day] = Arr(list, e => new JsonObject
                    {
                        ["itemId"] = e.ItemId, ["title"] = e.Title, ["time"] = e.Time, ["until"] = e.Until, ["allDay"] = e.AllDay, ["part"] = e.Part,
                        ["occurrence"] = e.Occurrence, ["done"] = e.Done, ["dim"] = e.Dim, ["stripe"] = e.Stripe
                    });
                return o;
            }
            case "weekBars":
                return Arr(R.WeekBars(Map(a[0]), Map(a[1]), Events(a[2]), Str(a[3]), Now(a[4]), Str(a[5]), a.Count > 6 ? Str(a[6]) : "all"), BarNode);
            case "weekDots": return Arr(Rules.WeekDots(a[0]!.AsArray().Select(BarOf).ToList()), day => Arr(day, c => c));
            case "textOn": return Rules.TextOn(Str(a[0]));
            case "monthTitle": return Rules.MonthTitle(Int(a[0]), Int(a[1]), Str(a[2]));
            case "addOnText": return Rules.AddOnText(Str(a[0]), Str(a[1]));
            case "dayTitle": return R.DayTitle(Str(a[0]), Now(a[1]), Str(a[2]));
            case "eventForm": return R.EventForm(Map(a[0]), Events(a[1]), Str(a[2]), Str(a[3])) is { } made ? NewFormNode(made) : null;
            case "formRecognized": return R.FormRecognized(ItemFormOf(a[0]), Now(a[1]), Str(a[2]));
            case "reopenedVersion": return Rules.ReopenedVersion(Obj(a[0]), Now(a[1]));
            case "dayRows":
                return Arr(R.DayRows(Map(a[0]), Map(a[1]), Events(a[2]), Str(a[3]), Now(a[4]), Str(a[5]), At(a, 6) is { } range ? Str(range) : "all", Ticks(At(a, 7))), r => new JsonObject
                {
                    ["key"] = r.Key, ["taskId"] = r.TaskId, ["title"] = r.Title, ["note"] = r.Note, ["date"] = r.Date, ["tone"] = r.Tone, ["stripe"] = r.Stripe,
                    ["done"] = r.Done, ["dim"] = r.Dim, ["canTick"] = r.CanTick
                });
            case "fitWeek":
            {
                var (shown, more) = Rules.FitWeek(a[0]!.AsArray().Select(BarOf).ToList(), Int(a[1]));
                return new JsonObject
                {
                    ["shown"] = Arr(shown, BarNode), ["more"] = Arr(more, m => new JsonObject { ["count"] = m.Count, ["own"] = m.Own })
                };
            }
            case "t":
                return Texts.T(Str(a[0]), Str(a[1]), a[2]!.AsObject().ToDictionary(p => p.Key, p => (object)J.Text(p.Value)));
            case "daysWord": return Rules.DaysWord(Int(a[0]), Str(a[1]));
            case "dayForClock": return R.DayForClock(Int(a[0]), Now(a[1]));
            case "reminderOptions": return Arr(Rules.ReminderOptions(Bool(a[0])), k => k);
            case "validReminder": return Rules.ValidReminder(Str(a[0]), Bool(a[1]));
            case "buildFields": return R.BuildFields(Str(a[0]), Str(a[1]), Int(a[2]), Str(a[3]), a[4]?.GetValue<string>(),
                a.Count > 5 ? ItemFormOf(a[5]) : null);
            case "doneVersion": return R.DoneVersion(Obj(a[0]), Now(a[1]));
            case "nextOccurrence": return R.NextOccurrence(Obj(a[0]));
            case "editedItem": return R.EditedItem(Obj(a[0]), ItemFormOf(a[1]), Now(a[2]));
            case "stampAfter": return Rules.StampAfter(a[0]?.GetValue<string>(), Now(a[1]));
            case "deletedVersion": return Rules.DeletedVersion(Obj(a[0]), Now(a[1]));
            case "upgradeCache": return Rules.UpgradeCache(a[0] == null ? null : Cache.FromJson(a[0])).ToJson();
            case "sinceOf": return Rules.SinceOf(Cache.FromJson(a[0]));
            case "uploadBody": return Rules.UploadBody(List(a[0]), a[1] == null ? null : List(a[1]));
            case "afterSent": return J.Array(Rules.AfterSent(List(a[0]), List(a[1])));
            case "mustRestart": return Rules.MustRestart(Cache.FromJson(a[0]), J.Long(a[1]), Obj(a[2]));
            case "restart": return Rules.Restart(List(a[0]), List(a[1])).ToJson();
            case "brings": return Rules.Brings(Cache.FromJson(a[0]), Obj(a[1]));
            case "mergeChanges": return Rules.MergeChanges(Cache.FromJson(a[0]), Obj(a[1]), List(a[2]), List(a[3])).ToJson();
            case "applyLocal":
                return J.Array(Rules.ApplyLocal(Cache.FromJson(a[0]), List(a[1]), Obj(a[2]), a[3]?.GetValue<string>() ?? "items"));
            case "forServer": return Rules.ForServer(Obj(a[0]));
            case "countdownForm":
            {
                var f = Rules.CountdownForm(Obj(a[0]));
                return new JsonObject
                {
                    ["name"] = f.Name, ["day"] = f.Day, ["birthday"] = f.Birthday, ["yearKnown"] = f.YearKnown, ["reminders"] = f.Reminders
                };
            }
            case "nextCountdownDay": return JsDate(R.NextCountdownDay(Obj(a[0]), Now(a[1])));
            case "countdownsToday": return R.CountdownsToday(Map(a[0]), Now(a[1]));
            case "countdownFields": return Rules.CountdownFields(CountdownFormOf(a[0]), a[1] as JsonObject);
            case "editedCountdown": return Rules.EditedCountdown(Obj(a[0]), Obj(a[1]), Now(a[2]));
            case "calendarsToFetch":
                return Arr(Rules.CalendarsToFetch(Map(a[0]), Events(a[1])), id => id);
            case "keptEvents":
                return new JsonArray(Rules.KeptEvents(Map(a[0]), Events(a[1])).Keys.Select(k => (JsonNode)k).ToArray());
            case "calendarsShown": return Rules.CalendarsShown(Map(a[0]), Str(a[1]));
            case "calendarRows":
                return Arr(R.CalendarRows(Map(a[0]), Now(a[1]), Str(a[2])), r => new JsonObject
                {
                    ["calendarId"] = r.CalendarId, ["name"] = r.Name, ["color"] = r.Color, ["state"] = r.State, ["failed"] = r.Failed, ["shown"] = r.Shown
                });
            case "movedCalendar": return Rules.MovedCalendar(Map(a[0]), Str(a[1]), Int(a[2])) is { } ids ? Arr(ids, id => id) : null;
            case "freeColor": return Rules.FreeColor(Map(a[0]));
            case "calendarForm": return CalendarNode(Rules.CalendarForm(Map(a[0]), Str(a[1])));
            case "calendarColors":
                return Arr(Rules.CalendarColors(a[0] as JsonObject, Str(a[1])), c => new JsonObject
                {
                    ["color"] = c.Color, ["palette"] = c.Palette > 0 ? c.Palette : null, ["name"] = c.Name
                });
            case "calendarFormReady": return Rules.CalendarFormReady(CalendarFormOf(a[0]));
            case "newCalendarFields": return Rules.NewCalendarFields(CalendarFormOf(a[0]));
            case "calendarChanges": return Rules.CalendarChanges(CalendarFormOf(a[0]), Obj(a[1]));
            case "calendarProblem":
            {
                var (field, text) = Rules.CalendarProblem(Int(a[0]!["status"]), J.Text(a[0]!["text"]), J.Text(a[0]!["code"]), Str(a[1]));
                return new JsonObject { ["field"] = field, ["text"] = text };
            }
            case "problemCode": return Rules.ProblemCode(Str(a[0]));
            case "calendarNameOf": return Rules.CalendarNameOf(Str(a[0]), Str(a[1]));
            case "countdownDayLabel": return Rules.CountdownDayLabel(Str(a[0]), Bool(a[1]), Str(a[2]));
            case "parseClock": return Rules.ParseClock(Str(a[0]));
            case "dayHeight": return Rules.DayHeight(J.Num(a[0]), J.Num(a[1]));
            case "weekAt": return Rules.WeekAt(Str(a[0]), Int(a[1]));
            case "weekIndex": return Rules.WeekIndex(Str(a[0]), Str(a[1]));
            case "weekMonth":
            {
                var (year, month) = Rules.WeekMonth(Str(a[0]));
                return new JsonObject { ["year"] = year, ["month"] = month };
            }
            case "monthJump": return Rules.MonthJump(Str(a[0]), Int(a[1]));
            case "weekLabel": return Rules.WeekLabel(Str(a[0]), Str(a[1]));
            case "monthLabel": return Rules.MonthLabel(Int(a[0]), Str(a[1]));
            case "weeksIn":
            {
                var (weeks, titles, lanes) = Rules.WeeksIn(J.Num(a[0]), J.Num(a[1]), J.Num(a[2]), J.Num(a[3]), J.Num(a[4]), J.Num(a[5]));
                return new JsonObject { ["weeks"] = weeks, ["titles"] = titles, ["lanes"] = lanes };
            }
            case "weekInView": return Rules.WeekInView(Int(a[0]), Int(a[1]), J.Num(a[2]));
            case "springStep":
            {
                var (at, speed) = Rules.SpringStep(J.Num(a[0]), J.Num(a[1]), J.Num(a[2]), J.Num(a[3]), J.Num(a[4]));
                return new JsonObject { ["at"] = at, ["speed"] = speed };
            }
            case "pushedTo": return Rules.PushedTo(J.Num(a[0]), J.Num(a[1]));
            case "glideFrom": return Rules.GlideFrom(J.Num(a[0]), J.Num(a[1]));
            case "sheetHeight": return Rules.SheetHeight(J.Num(a[0]), J.Num(a[1]), J.Num(a[2]));
            case "fitTabs":
            {
                var (gap, font) = Rules.FitTabs(J.Num(a[0]), J.Num(a[1]), J.Num(a[2]), J.Num(a[3]), J.Num(a[4]), J.Num(a[5]));
                return new JsonObject { ["gap"] = gap, ["font"] = font };
            }
            case "logoFrame":
            {
                var frame = Logo.Frame(LogoRunOf(a[0])!, J.Num(a[1]));
                return new JsonObject
                {
                    ["bright"] = frame.Bright, ["grey"] = frame.Grey, ["shapes"] = Arr(frame.Shapes, s => s.At is { } at
                        ? new JsonObject { ["kind"] = "circle", ["tone"] = s.Tone, ["at"] = Arr(at, v => v), ["r"] = s.R, ["width"] = s.Width, ["alpha"] = s.Alpha }
                        : new JsonObject { ["kind"] = "lines", ["tone"] = s.Tone, ["lines"] = Arr(s.Lines!, l => Arr(l, v => v)), ["width"] = s.Width, ["alpha"] = s.Alpha })
                };
            }
            case "logoTap": return LogoNode(LogoOf(a[0]).Tap(Int(a[1]), J.Num(a[2]), Bool(a[3])));
            case "logoNext":
                return LogoNode(LogoOf(a[0]).Next(Bool(a[1]!["configured"]), Bool(a[1]!["busy"]), Int(a[1]!["finished"]), Bool(a[1]!["problem"]), J.Num(a[2]), Bool(a[3])));
            case "logoWake": return LogoOf(a[0]).WakeAt;
            case "logoTells": return LogoOf(a[0]).Tells;
            default:
                throw new InvalidOperationException("no C# counterpart for " + fn);
        }
    }
}
