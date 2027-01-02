using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json.Nodes;

namespace CheckThat.Core;

/// <summary>
/// The local copy of the items, kept in step with the server – the same as the Plasma
/// widget's Store.qml. Every change made here shows at once and waits in an outbox until
/// the server has it, so the widget works offline too. Once a minute the outbox goes up
/// and the server's changes since the last sync come down (GET /api/v1/sync?since=rev).
/// Background calendars come with the sync; their events are downloaded per calendar
/// whenever its events_rev changes, and kept apart from the copy.
///
/// Copy and outbox are a JSON file (written atomically through a temporary file); a
/// different server address starts a fresh copy. Call everything from one thread (the UI's):
/// awaits come back to it.
/// </summary>
public sealed class Store : IDisposable
{
    readonly Rules rules;
    readonly string dataFile;
    readonly HttpClient http;
    readonly Func<DateTimeOffset> clock;

    public Store(Rules rules, string dataFile, HttpMessageHandler? handler = null, Func<DateTimeOffset>? clock = null)
    {
        this.rules = rules;
        this.dataFile = dataFile;
        this.clock = clock ?? (() => DateTimeOffset.Now);
        http = handler != null ? new HttpClient(handler) : new HttpClient();
        // Gives up on a request the server doesn't answer within 15 s
        http.Timeout = Timeout.InfiniteTimeSpan;  // (each request has its own)
    }

    public string ServerUrl { get; private set; } = "";
    public string Token { get; private set; } = "";
    public string Lang { get; private set; } = "cs";
    // How far ahead the tasks, their background events and the calendar's ones show (Rules.Ranges)
    public string TaskRange { get; private set; } = "all";
    public string BackgroundRange { get; private set; } = "week";
    public string CalendarRange { get; private set; } = "all";
    public bool Configured => ServerUrl != "" && Token != "";

    public Cache Cache { get; private set; } = new();
    public List<JsonObject> Outbox { get; private set; } = [];
    public List<JsonObject> CountdownOutbox { get; private set; } = [];
    public Dictionary<string, CalendarEvents> Events { get; private set; } = new();
    public Dictionary<string, bool> Collapsed { get; private set; } = new();

    public bool Busy { get; private set; }
    /// <summary>How many syncs have ended, well or not.</summary>
    public int Finished { get; private set; }
    /// <summary>The last sync failed, or the server refused a change in it.</summary>
    public bool Failed => Offline || Error != "" || refusedText != "";
    string refusedText = "";
    bool again;
    public bool Offline { get; private set; }
    public string Error { get; private set; } = "";
    public string Notice { get; private set; } = "";
    public DateTimeOffset? LastSync { get; private set; }

    /// <summary>The bar after ticking or deleting ("Dokončeno: Nákup"), "" when there is nothing to take back.</summary>
    public string UndoText { get; private set; } = "";
    const int UndoTimeMs = 6000;
    (string Kind, JsonObject Before, JsonObject After) undo;
    int undoRound;
    /// <summary>What was ticked off and its row still shows it.</summary>
    public IReadOnlyList<Tick> Ticks { get; private set; } = [];
    int tickRound;

    // What the list shows, rebuilt after every change and once a minute
    public List<Row> Rows { get; private set; } = [];
    public Dictionary<string, int> Counts { get; private set; } = Rules.GroupCounts([]);
    public List<CountdownRow> CountdownRows { get; private set; } = [];
    public int CountdownsToday { get; private set; }

    /// <summary>The badge: overdue and today's tasks, and today's countdowns.</summary>
    public int DueCount => Counts["overdue"] + Counts["today"] + CountdownsToday;
    public string Summary => Rules.Summary(Counts, Lang);
    /// <summary>The state of the sync, beside 'Synchronizovat' on the logo.</summary>
    public string SyncText => refusedText != "" && !Busy ? refusedText : rules.SyncText(Configured, Busy, Offline, Error, WaitingCount, LastSync, clock(), Lang);
    public int WaitingCount => Outbox.Count + CountdownOutbox.Count;

    public string StatusText => Notice != "" ? Notice
        : refusedText != "" ? refusedText
        : Offline ? Texts.T(Lang, "offline") + (WaitingCount > 0 ? " · " + Texts.T(Lang, "waiting", "n", WaitingCount) : "")
        : Error;

    /// <summary>Raised after anything shown changed.</summary>
    public event Action? Changed;
    /// <summary>Raised when a sync starts and ends.</summary>
    public event Action? SyncChanged;

    // ── settings ────────────────────────────────────────────────

    /// <summary>Takes the settings; another server address loads its own copy.</summary>
    public void Configure(string serverUrl, string token, string lang)
    {
        serverUrl = (serverUrl ?? "").Trim();
        var serverChanged = SameServer(serverUrl) != SameServer(ServerUrl);
        ServerUrl = serverUrl;
        Token = (token ?? "").Trim();
        Lang = lang;
        if (serverChanged)
            Reload();
        else
            Rebuild();
    }

    // ── storage ─────────────────────────────────────────────────

    // "http://Server:16384/" and "http://server:16384" are one server
    static string SameServer(string url) => url.Trim().TrimEnd('/').ToLowerInvariant();

    void Reload()
    {
        var saved = Load();
        var sameServer = saved != null && ServerUrl != "" && SameServer(J.Text(saved["server"])) == SameServer(ServerUrl);
        Cache = Rules.UpgradeCache(sameServer ? Cache.FromJson(saved!["cache"]) : null);
        // Another server: its data comes down from scratch, but changes not sent yet stay and
        // go to it (as after a restored server), none is lost
        var carry = sameServer || (saved != null && ServerUrl != "");
        Outbox = carry ? J.Objects(saved!["outbox"]) : [];
        CountdownOutbox = carry ? J.Objects(saved!["countdownOutbox"]) : [];
        if (!sameServer)
        {
            foreach (var item in Outbox)
                Cache.Items[J.Text(item["id"])] = J.CopyOf(item);
            foreach (var countdown in CountdownOutbox)
                Cache.Countdowns[J.Text(countdown["id"])] = J.CopyOf(countdown);
        }
        Events = sameServer ? CalendarEvents.MapFromJson(saved!["events"]) : new();
        Collapsed = (saved?["collapsed"] as JsonObject)?.ToDictionary(p => p.Key, p => J.Truthy(p.Value)) ?? new();
        Offline = false;
        Error = "";
        refusedText = "";
        LastSync = null;
        Ticks = [];
        tickRound++;
        DropUndo();
        Rebuild();
    }

    JsonObject? Load()
    {
        try
        {
            return File.Exists(dataFile) ? JsonNode.Parse(File.ReadAllText(dataFile)) as JsonObject : null;
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException or System.Text.Json.JsonException)
        {
            // A broken copy: start again from the server, but keep the file (with any unsent
            // changes in it) beside, as data.json.bad
            try { File.Copy(dataFile, dataFile + ".bad", overwrite: true); } catch (Exception) { }
            return null;
        }
    }

    void Save()
    {
        var collapsed = new JsonObject();
        foreach (var (group, folded) in Collapsed)
            collapsed[group] = folded;
        var data = new JsonObject
        {
            ["server"] = ServerUrl,
            ["cache"] = Cache.ToJson(),
            ["outbox"] = J.Array(Outbox),
            ["countdownOutbox"] = J.Array(CountdownOutbox),
            ["events"] = CalendarEvents.MapToJson(Events),
            ["collapsed"] = collapsed
        };
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(dataFile))!);
            var temporary = dataFile + ".tmp";
            File.WriteAllText(temporary, data.ToJsonString(), new UTF8Encoding(false));
            File.Move(temporary, dataFile, overwrite: true);
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            // Shown, not only logged: until it works again, changes live only in memory
            Error = Texts.T(Lang, "error", "error", e.Message);
        }
    }

    // ── the list ────────────────────────────────────────────────

    public void Rebuild()
    {
        var now = clock();
        CountdownRows = rules.CountdownRows(Cache.Countdowns, now, Lang);
        CountdownsToday = CountdownRows.Count(r => r.Days == 0);
        var list = rules.ListRows(Cache.Items, Cache.Calendars, Events, now, Lang, TaskRange, BackgroundRange, Ticks);
        Counts = Rules.GroupCounts(list);
        Rows = Rules.VisibleRows(list, Collapsed);
        Changed?.Invoke();
    }

    // The calendar: a week's bars and a day's rows
    public void SetRanges(string tasks, string background, string calendar)
    {
        (TaskRange, BackgroundRange, CalendarRange) = (tasks, background, calendar);
        Rebuild();
    }

    public List<WeekBar> WeekBars(string monday) => rules.WeekBars(Cache.Items, Cache.Calendars, Events, monday, clock(), Lang, CalendarRange);

    public List<DayRow> DayRows(string day) => rules.DayRows(Cache.Items, Cache.Calendars, Events, day, clock(), Lang, CalendarRange, Ticks);

    public void ToggleGroup(string group)
    {
        Collapsed = new Dictionary<string, bool>(Collapsed) { [group] = !Collapsed.GetValueOrDefault(group) };
        Save();
        Rebuild();
    }

    // ── changes made here ───────────────────────────────────────

    public string Add(JsonObject fields)
    {
        if (string.IsNullOrEmpty(J.Str(fields["tz"])))
            fields["tz"] = rules.ZoneName;
        var item = rules.NewItem(fields, clock());
        PutItem(item);
        return J.Text(item["id"]);
    }

    // An edited or deleted item, shown at once and sent with the next upload
    void PutItem(JsonObject item)
    {
        Outbox = Rules.ApplyLocal(Cache, Outbox, item);
        Save();
        Notice = "";
        Rebuild();
        _ = RefreshAsync();
    }

    public void EditItem(string id, ItemForm form)
    {
        if (!Cache.Items.TryGetValue(id, out var item))
            return;
        ForgetTicks(id);
        PutItem(rules.EditedItem(item, form, clock()));
    }

    public void DeleteItem(string id)
    {
        if (!Cache.Items.TryGetValue(id, out var item))
            return;
        ForgetTicks(id);
        var deleted = Rules.DeletedVersion(item, clock());
        OfferUndo("items", item, deleted);
        PutItem(deleted);
    }

    /// <summary>Ticked off. The row stays, ticked, until <see cref="DropTicks"/>. False when there is nothing to tick.</summary>
    /// <param name="later">What is shown changes only once the tick is drawn (an open day puts it among the finished ones).</param>
    public bool Complete(string id, bool later = false)
    {
        if (!Cache.Items.TryGetValue(id, out var item) || J.Truthy(item["done_at"]))
            return false;
        var done = rules.DoneVersion(item, clock());
        Ticks = rules.TickOff(Ticks, item, done);
        Outbox = Rules.ApplyLocal(Cache, Outbox, done);
        Save();
        Notice = "";
        _ = ShowTickAsync(later ? Ticking.Length : 0, ++tickRound);
        return true;
    }

    async Task ShowTickAsync(int delay, int round)
    {
        try
        {
            if (delay > 0)
                await Task.Delay(delay);
            if (round != tickRound)
                return;
            Rebuild();
            await RefreshAsync();
        }
        catch (Exception e)
        {
            System.Diagnostics.Debug.WriteLine("CheckThat: " + e);
        }
    }

    /// <summary>The tick of a row taken off: the item as it was before it, unless something else changed it since; one
    /// that is ticked off for longer (in the calendar) is open again. Gives the rows it was true for.</summary>
    public IReadOnlyCollection<string> Untick(string key, string id)
    {
        var (left, keys, before, after) = Rules.TickBack(Ticks, key);
        var current = Cache.Items.GetValueOrDefault(id);
        tickRound++;
        Ticks = left;
        if (before != null && Rules.CanUndo(current, after!))
        {
            PutItem(Rules.UndoneVersion(before, after!, clock()));
        }
        else if (current != null && J.Truthy(current["done_at"]))
        {
            PutItem(Rules.ReopenedVersion(current, clock()));
        }
        else
        {
            Rebuild();
            _ = RefreshAsync();
        }
        return keys;
    }

    /// <summary>The ticked rows with these keys have left, or all of them.</summary>
    public void DropTicks(IReadOnlyCollection<string>? keys = null)
    {
        if (Ticks.Count == 0)
            return;
        Ticks = keys == null ? [] : Ticks.Where(tick => !keys.Contains(tick.Key)).ToList();
        Rebuild();
    }

    void ForgetTicks(string id) => Ticks = Ticks.Where(tick => J.Text(tick.Before["id"]) != id).ToList();

    void PutCountdown(JsonObject cd)
    {
        CountdownOutbox = Rules.ApplyLocal(Cache, CountdownOutbox, cd, "countdowns");
        Save();
        Notice = "";
        Rebuild();
        _ = RefreshAsync();
    }

    /// <summary>From the countdown window; false when it lacks a name or a date.</summary>
    public bool AddCountdown(CountdownForm form)
    {
        var fields = Rules.CountdownFields(form, null);
        if (fields == null)
            return false;
        PutCountdown(Rules.NewCountdown(fields, clock()));
        return true;
    }

    public bool EditCountdown(string id, CountdownForm form)
    {
        if (!Cache.Countdowns.TryGetValue(id, out var cd))
            return false;
        var fields = Rules.CountdownFields(form, cd);
        if (fields == null)
            return false;
        PutCountdown(Rules.EditedCountdown(cd, fields, clock()));
        return true;
    }

    public void DeleteCountdown(string id)
    {
        if (!Cache.Countdowns.TryGetValue(id, out var cd))
            return;
        var deleted = Rules.DeletedVersion(cd, clock());
        OfferUndo("countdowns", cd, deleted);
        PutCountdown(deleted);
    }

    // ── taking a change back ────────────────────────────────────

    // A deletion, for six seconds or until the next one
    void OfferUndo(string kind, JsonObject before, JsonObject after)
    {
        undo = (kind, J.CopyOf(before), after);
        UndoText = Rules.UndoLabel(before, Lang);
        undoRound++;
        Changed?.Invoke();
        _ = ClearUndoAsync(undoRound);
    }

    async Task ClearUndoAsync(int round)
    {
        await Task.Delay(UndoTimeMs);
        try
        {
            if (round == undoRound)
                DropUndo();
        }
        catch (Exception e)
        {
            System.Diagnostics.Debug.WriteLine("CheckThat: " + e);
        }
    }

    void DropUndo()
    {
        undoRound++;
        if (UndoText == "")
            return;
        UndoText = "";
        Changed?.Invoke();
    }

    /// <summary>The record as it was before; not when something else changed it since.</summary>
    public void TakeBack()
    {
        if (UndoText == "")
            return;
        var (kind, before, after) = undo;
        DropUndo();
        var current = (kind == "items" ? Cache.Items : Cache.Countdowns).GetValueOrDefault(J.Text(before["id"]));
        if (!Rules.CanUndo(current, after))
            return;
        var back = Rules.UndoneVersion(before, after, clock());
        if (kind == "items")
            PutItem(back);
        else
            PutCountdown(back);
    }

    // ── talking to the server ───────────────────────────────────

    /// <summary>A failed request: Status 0 when the server couldn't be reached.</summary>
    public sealed class Problem(int status, string text, string code = "") : Exception(status + " " + text)
    {
        public string Code { get; } = code;
        public int Status { get; } = status;
        public string Text { get; } = text;
    }

    // file: sent as it is, instead of body; slow: the server itself may be downloading a calendar
    async Task<JsonNode?> RequestAsync(HttpMethod method, string path, JsonNode? body = null, string? file = null, bool slow = false)
    {
        using var patience = new CancellationTokenSource(TimeSpan.FromSeconds(slow ? 45 : 15));
        using var request = new HttpRequestMessage(method, ServerUrl.TrimEnd('/') + path);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", Token);
        if (file != null)
            request.Content = new StringContent(file, Encoding.UTF8, "text/calendar");
        else if (body != null)
            request.Content = new StringContent(body.ToJsonString(), Encoding.UTF8, "application/json");
        HttpResponseMessage response;
        string text;
        try
        {
            response = await http.SendAsync(request, patience.Token);
            text = await response.Content.ReadAsStringAsync(patience.Token);
        }
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException or InvalidOperationException or UriFormatException)
        {
            throw new Problem(0, "");
        }
        using (response)
        {
            var status = (int)response.StatusCode;
            if (status >= 300)
            {
                text = text.Trim();
                throw new Problem(status, text.Length > 200 ? text[..200] : text, Rules.ProblemCode(text));
            }
            try
            {
                return JsonNode.Parse(text);
            }
            catch (Exception)
            {
                throw new Problem(status, "invalid JSON");
            }
        }
    }

    Task? running;

    /// <summary>Sends what waits and downloads what changed. One at a time: a call while one
    /// runs makes it go round once more, and its task ends with that round.</summary>
    public Task RefreshAsync()
    {
        if (!Configured)
            return Task.CompletedTask;
        if (running != null)
        {
            again = true;
            return running;
        }
        var run = RunAsync();
        // A run whose answers all came at once has finished (and cleared `running`) before
        // it got here: keeping it would make every later call wait on it and never sync again
        running = run.IsCompleted ? null : run;
        return run;
    }

    async Task RunAsync()
    {
        Busy = true;
        refusedText = "";
        try
        {
            SyncChanged?.Invoke();
            do
            {
                again = false;
                try
                {
                    await SendOutboxAsync();
                    await PullAsync();
                }
                catch (Problem problem)
                {
                    Fail(problem);
                }
                catch (Exception e) when (e is not OperationCanceledException and not ObjectDisposedException)
                {
                    // An answer the rules choke on: an error in the widget, instead of a round
                    // that quietly fails every minute
                    Fail(new Problem(-1, e.GetType().Name + ": " + e.Message));
                }
                Finished++;
                Rebuild();
            } while (again && Configured);
        }
        finally
        {
            Busy = false;
            running = null;
            SyncChanged?.Invoke();
        }
    }

    async Task PullAsync()
    {
        // Once after an update that keeps more than before: everything from 0
        var since = Rules.SinceOf(Cache);
        var changes = await RequestAsync(HttpMethod.Get, "/api/v1/sync?since=" + since) as JsonObject
            ?? throw new Problem(200, "invalid JSON");
        if (Rules.MustRestart(Cache, since, changes))
        {
            // Restored from a backup or an older copy: download everything again
            Cache = Rules.Restart(Outbox, CountdownOutbox);
            await PullAsync();
            return;
        }
        // Saved only when the download brought something (else it was a quiet minute)
        var save = Rules.Brings(Cache, changes);
        Cache = Rules.MergeChanges(Cache, changes, Outbox, CountdownOutbox);
        Offline = false;
        Error = "";
        LastSync = clock();
        var kept = Rules.KeptEvents(Cache.Calendars, Events);
        if (kept.Count != Events.Count)
        {
            Events = kept;
            save = true;
        }
        if (save)
            Save();
        await FetchEventsAsync(Rules.CalendarsToFetch(Cache.Calendars, Events));
    }

    // The events of the calendars that changed, one after another. One that fails is
    // tried again with the next sync (its events_rev still differs).
    async Task FetchEventsAsync(List<string> ids)
    {
        foreach (var id in ids)
        {
            try
            {
                var answer = await RequestAsync(HttpMethod.Get, "/api/v1/calendars/" + Uri.EscapeDataString(id) + "/events");
                Events = new Dictionary<string, CalendarEvents>(Events)
                {
                    [id] = new CalendarEvents(answer?["events_rev"]?.DeepClone(), J.Objects(answer?["events"]).Select(e => (JsonObject)e.DeepClone()).ToList())
                };
                Save();
            }
            catch (Problem problem) when (problem.Status == 0)
            {
                return;
            }
            catch (Problem problem)
            {
                System.Diagnostics.Debug.WriteLine("CheckThat: downloading the events of a calendar failed: " + problem.Status);
            }
        }
    }

    // ── background calendars ────────────────────────────────────

    public EventDetail? EventDetail(string key) => rules.EventDetail(Cache.Calendars, Events, key, Lang);

    /// <summary>Hidden everywhere, from an event's detail: the same as its switch turned off.</summary>
    public async Task HideCalendarAsync(string id)
    {
        if (!Cache.Calendars.ContainsKey(id))
            return;
        if (await SetCalendarShownAsync(id, false) is { } problem)
            ShowNotice(Texts.T(Lang, "hide_failed", "error", Rules.CalendarProblem(problem.Status, problem.Text, problem.Code, Lang).Text));
    }

    // Changes on the server; null when it went well
    async Task<Problem?> SendCalendarAsync(HttpMethod method, string path, JsonNode? body = null, string? file = null)
    {
        var url = ServerUrl;
        JsonNode? answer;
        try
        {
            answer = await RequestAsync(method, "/api/v1/calendars" + path, body, file, slow: true);
        }
        catch (Problem problem)
        {
            if (problem.Status == 0)
                _ = RefreshAsync();  // (the server may have taken it all the same)
            return problem;
        }
        if (url != ServerUrl)
            return null;  // (another server meanwhile: not for its copy)
        foreach (var calendar in answer?["calendars"] is JsonArray all ? J.Objects(all) : answer is JsonObject one ? [one] : [])
        {
            var id = J.Text(calendar["id"]);
            if (J.Truthy(calendar["deleted_at"]))
                Cache.Calendars.Remove(id);
            else
                Cache.Calendars[id] = J.CopyOf(calendar);
        }
        Save();
        Rebuild();
        _ = RefreshAsync();  // (its events)
        return null;
    }

    static string CalendarPath(string id) => "/" + Uri.EscapeDataString(id);

    public Task<Problem?> AddCalendarAsync(CalendarForm form, string file)
    {
        var fields = Rules.NewCalendarFields(form);
        return form.FromFile
            ? SendCalendarAsync(HttpMethod.Post, "?" + string.Join("&", fields.Select(f => f.Key + "=" + Uri.EscapeDataString(J.Text(f.Value)))), file: file)
            : SendCalendarAsync(HttpMethod.Post, "", fields);
    }

    public Task<Problem?> ChangeCalendarAsync(string id, JsonObject changes) => SendCalendarAsync(HttpMethod.Post, CalendarPath(id), changes);

    public Task<Problem?> SetCalendarShownAsync(string id, bool shown) => ChangeCalendarAsync(id, new JsonObject { ["hidden"] = !shown });

    public Task<Problem?> UploadCalendarAsync(string id, string file) => SendCalendarAsync(HttpMethod.Put, CalendarPath(id) + "/file", file: file);

    public Task<Problem?> RefreshCalendarAsync(string id) => SendCalendarAsync(HttpMethod.Post, CalendarPath(id) + "/refresh", new JsonObject());

    public Task<Problem?> DeleteCalendarAsync(string id) => SendCalendarAsync(HttpMethod.Delete, CalendarPath(id));

    /// <summary>Shown at once; back in the old order when the server doesn't take it.</summary>
    public async Task<Problem?> OrderCalendarsAsync(List<string> ids)
    {
        List<string> Now() => Rules.ManagedCalendars(Cache.Calendars).Select(c => J.Text(c["id"])).ToList();
        var before = Now();
        void Order(List<string> to)
        {
            foreach (var (id, calendar) in Cache.Calendars)
                if (to.IndexOf(id) is >= 0 and var at)
                    calendar["position"] = at + 1;
            Save();
            Rebuild();
        }
        Order(ids);
        var problem = await SendCalendarAsync(HttpMethod.Put, "/order", new JsonObject { ["ids"] = new JsonArray(ids.Select(id => (JsonNode)id).ToArray()) });
        if (problem != null && Now().SequenceEqual(ids))  // (not over a newer order)
            Order(before);
        return problem;
    }

    void Fail(Problem problem)
    {
        if (problem.Status == 0)
        {
            Offline = true;
        }
        else
        {
            Offline = false;
            Error = Texts.T(Lang, "error", "error", problem.Status + (problem.Text != "" ? " " + problem.Text : ""));
        }
    }

    void Sent(List<JsonObject> items, List<JsonObject> countdowns)
    {
        Outbox = Rules.AfterSent(Outbox, items);
        CountdownOutbox = Rules.AfterSent(CountdownOutbox, countdowns);
        Save();
    }

    // Items and countdowns go up together, in batches the server takes
    async Task SendOutboxAsync()
    {
        var items = Outbox.ToList();
        var countdowns = CountdownOutbox.ToList();
        if (items.Count == 0 && countdowns.Count == 0)
            return;
        var refused = new List<(string Kind, JsonObject Record)>();
        // In batches the server takes
        for (var start = 0; start < Math.Max(items.Count, countdowns.Count); start += Rules.MaxBatch)
        {
            var batchItems = items.Skip(start).Take(Rules.MaxBatch).ToList();
            var batchCountdowns = countdowns.Skip(start).Take(Rules.MaxBatch).ToList();
            try
            {
                await RequestAsync(HttpMethod.Post, "/api/v1/sync", Rules.UploadBody(batchItems, batchCountdowns));
                Sent(batchItems, batchCountdowns);
                continue;
            }
            catch (Problem problem) when (problem.Status == 422)
            {
            }
            // One the server refuses stops the whole batch: send them one by one
            foreach (var (kind, record) in batchItems.Select(i => ("items", i)).Concat(batchCountdowns.Select(c => ("countdowns", c))))
            {
                try
                {
                    await RequestAsync(HttpMethod.Post, "/api/v1/sync",
                        kind == "items" ? Rules.UploadBody([record], []) : Rules.UploadBody([], [record]));
                }
                catch (Problem problem) when (problem.Status == 422)
                {
                    refused.Add((kind, record));
                }
            }
            Sent(batchItems, batchCountdowns);
        }
        if (refused.Count == 0)
            return;
        foreach (var (kind, record) in refused)
        {
            // Never on the server, and never will be: take it off the list too. One the server
            // has: the pull that follows brings everything back, its version with it
            var id = J.Text(record["id"]);
            if (Cache.Of(kind).TryGetValue(id, out var kept) && kept["rev"] is null)
                Cache.Of(kind).Remove(id);
            else if (kept != null)
                Cache.Data = 0;
        }
        Save();
        refusedText = Texts.T(Lang, "refused", "title",
            string.Join(", ", refused.Select(e => J.Truthy(e.Record["title"]) ? J.Text(e.Record["title"]) : J.Text(e.Record["name"]))));
        ShowNotice(refusedText);
    }

    // Shown for 10 s; the wait runs on its own (no async void: a failure there would end the program)
    void ShowNotice(string text)
    {
        Notice = text;
        Rebuild();
        _ = ClearNoticeAsync(text);
    }

    async Task ClearNoticeAsync(string text)
    {
        await Task.Delay(10_000);
        if (Notice != text)
            return;
        Notice = "";
        try
        {
            Rebuild();
        }
        catch (Exception e)
        {
            System.Diagnostics.Debug.WriteLine("CheckThat: " + e);
        }
    }

    public void Dispose() => http.Dispose();
}
