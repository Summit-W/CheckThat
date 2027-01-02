using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Text.Json.Nodes;
using CheckThat.Core;
using Xunit;

namespace CheckThat.Core.Tests;

/// <summary>
/// The widget's sync against the real server: CHECKTHAT_SERVER_BIN=&lt;built server&gt; dotnet test
/// (CI builds it from server/). Without it these tests pass without doing anything (in CI they fail).
/// </summary>
public sealed class StoreServerTest : IDisposable
{
    static readonly string? Bin = Environment.GetEnvironmentVariable("CHECKTHAT_SERVER_BIN");
    readonly string dir = Directory.CreateTempSubdirectory("checkthat").FullName;
    readonly int port;
    readonly Dictionary<string, string> env;
    readonly List<Store> stores = [];
    Process? server;
    string token = "";
    static readonly Rules R = Rules.ForThisComputer();

    public StoreServerTest()
    {
        using (var socket = new TcpListener(IPAddress.Loopback, 0))
        {
            socket.Start();
            port = ((IPEndPoint)socket.LocalEndpoint).Port;
        }
        env = new()
        {
            ["CHECKTHAT_DB"] = Path.Combine(dir, "checkthat.db"),
            ["CHECKTHAT_ADDR"] = "127.0.0.1:" + port,
            ["CHECKTHAT_MIRRORS_DIR"] = Path.Combine(dir, "mirrors"),
        };
        // In CI a missing server fails the run: green there means the sync was tested
        if (string.IsNullOrEmpty(Bin) && Environment.GetEnvironmentVariable("CI") == "true")
            throw new InvalidOperationException("CI must set CHECKTHAT_SERVER_BIN");
        if (string.IsNullOrEmpty(Bin))
            return;
        StartServer();
        token = Run("token", "create", "test").Trim().Split('\n').Last().Trim();
    }

    string Url => "http://127.0.0.1:" + port;

    string Run(params string[] args)
    {
        var info = new ProcessStartInfo(Bin!) { RedirectStandardOutput = true, RedirectStandardError = true };
        foreach (var a in args)
            info.ArgumentList.Add(a);
        foreach (var (k, v) in env)
            info.Environment[k] = v;
        using var p = Process.Start(info)!;
        var output = p.StandardOutput.ReadToEnd() + p.StandardError.ReadToEnd();
        p.WaitForExit();
        return output;
    }

    void StartServer()
    {
        var info = new ProcessStartInfo(Bin!, "serve") { RedirectStandardOutput = true, RedirectStandardError = true };
        foreach (var (k, v) in env)
            info.Environment[k] = v;
        server = Process.Start(info)!;
        server.OutputDataReceived += (_, _) => { };
        server.ErrorDataReceived += (_, _) => { };
        server.BeginOutputReadLine();
        server.BeginErrorReadLine();
        using var http = new HttpClient();
        for (var i = 0; i < 200; i++)
        {
            try
            {
                if (http.GetAsync(Url + "/api/v1/health").Result.IsSuccessStatusCode)
                    return;
            }
            catch (AggregateException)
            {
            }
            Thread.Sleep(50);
        }
        throw new InvalidOperationException("the server did not start");
    }

    void StopServer()
    {
        server?.Kill();
        server?.WaitForExit();
        server = null;
    }

    Store NewStore(string name)
    {
        var store = new Store(R, Path.Combine(dir, name, "data.json"));
        store.Configure(Url, token, "cs");
        stores.Add(store);
        return store;
    }

    public void Dispose()
    {
        foreach (var s in stores)
            s.Dispose();
        StopServer();
        try { Directory.Delete(dir, true); } catch (IOException) { } catch (UnauthorizedAccessException) { }
    }

    static string Today(int days = 0) => Rules.IsoDay(DateTime.Today.AddDays(days));

    [Fact]
    public void TwoComputersSeeEachOthersChanges() => OneThread.Run(async () =>
    {
        if (string.IsNullOrEmpty(Bin))
            return;
        var a = NewStore("a");
        var b = NewStore("b");

        var id = a.Add(R.BuildFields("Konzultace projektu", Today(1), 14 * 60, "15"));
        await a.RefreshAsync();
        Assert.Empty(a.Outbox);
        await b.RefreshAsync();
        var row = Assert.Single(b.Rows, r => r.TaskId == id);
        Assert.Equal("tomorrow", row.Group);
        Assert.Equal("Zítra 14:00", row.Date);

        // Edited on one, edited on the other
        var form = R.ItemForm(b.Cache.Items[id]) with { Title = "Konzultace – B-201", Notes = "vzít výkresy" };
        b.EditItem(id, form);
        await b.RefreshAsync();
        await a.RefreshAsync();
        Assert.Equal("Konzultace – B-201", J.Text(a.Cache.Items[id]["title"]));
        Assert.Equal("vzít výkresy", Assert.Single(a.Rows, r => r.TaskId == id).Note);
        Assert.Single(J.Objects(a.Cache.Items[id]["reminders"]));

        // Ticked off here, gone there
        Assert.True(a.Complete(id));
        Assert.True(Assert.Single(a.Rows, r => r.TaskId == id).Done);  // (there until it leaves)
        a.DropTicks();
        Assert.DoesNotContain(a.Rows, r => r.TaskId == id);
        await a.RefreshAsync();
        await b.RefreshAsync();
        Assert.DoesNotContain(b.Rows, r => r.TaskId == id);
        Assert.True(J.Truthy(b.Cache.Items[id]["done_at"]));  // the local copy keeps it for the calendar

        // Deleted
        var other = a.Add(R.BuildFields("Smazat", "", -1, "none"));
        await a.RefreshAsync();
        await b.RefreshAsync();
        Assert.Contains(b.Rows, r => r.TaskId == other && r.Group == "nodate");
        b.DeleteItem(other);
        await b.RefreshAsync();
        await a.RefreshAsync();
        Assert.DoesNotContain(a.Rows, r => r.TaskId == other);
    });

    [Fact]
    public void UnsentChangesSurviveAChangeOfServer() => OneThread.Run(async () =>
    {
        if (string.IsNullOrEmpty(Bin))
            return;
        var a = NewStore("a");
        var id = a.Add(R.BuildFields("Neodesláno", Today(1), -1, "none"));  // not sent yet
        a.Configure(Url.ToUpperInvariant() + "/", token, "cs");       // the same address written otherwise
        Assert.Single(a.Outbox);
        // Another address (the same server here, reached another way)
        a.Configure(Url.Replace("127.0.0.1", "localhost"), token, "cs");
        Assert.Single(a.Outbox);
        Assert.Equal("Neodesláno", J.Text(a.Cache.Items[id]["title"]));
        await a.RefreshAsync();
        Assert.Empty(a.Outbox);
        var b = NewStore("b");
        await b.RefreshAsync();
        Assert.Contains(b.Rows, r => r.TaskId == id);
    });

    [Fact]
    public void ARefusedEditBringsTheServersVersionBack() => OneThread.Run(async () =>
    {
        if (string.IsNullOrEmpty(Bin))
            return;
        var a = NewStore("a");
        var id = a.Add(R.BuildFields("Nákup", Today(1), -1, "none"));
        await a.RefreshAsync();
        // A title longer than the server takes: refused, and the item stays as the server has it
        a.EditItem(id, R.ItemForm(a.Cache.Items[id]) with { Title = new string('x', 600) });
        Assert.False(a.Failed);
        await a.RefreshAsync();
        Assert.Empty(a.Outbox);
        Assert.Equal("Nákup", J.Text(a.Cache.Items[id]["title"]));
        Assert.True(a.Failed);  // (the logo is crossed out until the next sync that goes well)
        await a.RefreshAsync();
        Assert.False(a.Failed);
    });

    [Fact]
    public void RepeatingItemMovesOn() => OneThread.Run(async () =>
    {
        if (string.IsNullOrEmpty(Bin))
            return;
        var a = NewStore("a");
        var fields = R.BuildFields("Každý den", Today(), -1, "none");
        fields["rrule"] = "FREQ=DAILY;COUNT=2";
        var id = a.Add(fields);
        a.Complete(id);
        Assert.Equal(Today(1), J.Text(a.Cache.Items[id]["start"]));
        // The ticked one stays with the next date, the next one is there already
        Assert.Equal([("today", true, "Další termín: Zítra"), ("tomorrow", false, "Zítra")],
            a.Rows.Where(r => r.TaskId == id).Select(r => (r.Group, r.Done, r.Date)));
        a.Complete(id);
        a.DropTicks();
        Assert.DoesNotContain(a.Rows, r => r.TaskId == id);
        await a.RefreshAsync();
        var b = NewStore("b");
        await b.RefreshAsync();
        Assert.DoesNotContain(b.Rows, r => r.TaskId == id);  // the series is done: nothing left to show
    });

    [Fact]
    public void ATickAndADeleteAreTakenBack() => OneThread.Run(async () =>
    {
        if (string.IsNullOrEmpty(Bin))
            return;
        var a = NewStore("a");
        var b = NewStore("b");
        var fields = R.BuildFields("Každý den", Today(), -1, "none");
        fields["rrule"] = "FREQ=DAILY;COUNT=5";
        var id = a.Add(fields);
        await a.RefreshAsync();

        // Also once the server has it
        a.Complete(id);
        a.Complete(id);
        await a.RefreshAsync();
        Assert.Equal("", a.UndoText);
        var key = id + "@" + Today();
        Assert.Equal([key, id + "@" + Today(1)], a.Untick(key, id));  // (the later one with it)
        Assert.Empty(a.Ticks);
        Assert.Equal(Today(), J.Text(a.Cache.Items[id]["start"]));
        await a.RefreshAsync();
        a.DeleteItem(id);
        await a.RefreshAsync();
        Assert.Equal("Smazáno: Každý den", a.UndoText);
        a.TakeBack();
        await a.RefreshAsync();
        await b.RefreshAsync();
        Assert.Equal(Today(), J.Text(b.Cache.Items[id]["start"]));
        Assert.Equal("FREQ=DAILY;COUNT=5", J.Text(b.Cache.Items[id]["rrule"]));

        // Changed elsewhere in the meantime: nothing is taken back
        a.Complete(id);
        await a.RefreshAsync();
        await b.RefreshAsync();
        b.EditItem(id, R.ItemForm(b.Cache.Items[id]) with { Title = "Jinak" });
        await b.RefreshAsync();
        await a.RefreshAsync();
        a.Untick(key, id);
        await a.RefreshAsync();
        Assert.Equal("Jinak", J.Text(a.Cache.Items[id]["title"]));
    });

    [Fact]
    public void CountdownsSync() => OneThread.Run(async () =>
    {
        if (string.IsNullOrEmpty(Bin))
            return;
        var a = NewStore("a");
        var b = NewStore("b");
        Assert.False(a.AddCountdown(new CountdownForm { Name = "Bez data" }));
        Assert.True(a.AddCountdown(new CountdownForm { Name = "Jana", Day = Today(), Birthday = true, YearKnown = false, Reminders = true }));
        await a.RefreshAsync();
        await b.RefreshAsync();
        var row = Assert.Single(b.CountdownRows);
        Assert.Equal(0, row.Days);
        Assert.Equal(1, b.CountdownsToday);
        Assert.Equal(2, J.Objects(b.Cache.Countdowns[row.CountdownId]["reminders"]).Count);

        Assert.True(b.EditCountdown(row.CountdownId, Rules.CountdownForm(b.Cache.Countdowns[row.CountdownId]) with { Name = "Jana N." }));
        await b.RefreshAsync();
        await a.RefreshAsync();
        Assert.Equal("Jana N.", Assert.Single(a.CountdownRows).Name);
        a.DeleteCountdown(row.CountdownId);
        await a.RefreshAsync();
        await b.RefreshAsync();
        Assert.Empty(b.CountdownRows);
    });

    [Fact]
    public void WorksOfflineAndCatchesUp() => OneThread.Run(async () =>
    {
        if (string.IsNullOrEmpty(Bin))
            return;
        var a = NewStore("a");
        await a.RefreshAsync();
        StopServer();
        var id = a.Add(R.BuildFields("Bez spojení", Today(), -1, "none"));
        await a.RefreshAsync();
        Assert.True(a.Offline);
        Assert.Contains("Neodeslané změny: 1", a.StatusText);
        Assert.Contains(a.Rows, r => r.TaskId == id);

        // The copy and the outbox survive a restart of the widget
        var again = new Store(R, Path.Combine(dir, "a", "data.json"));
        stores.Add(again);
        again.Configure(Url, token, "cs");
        Assert.Single(again.Outbox);
        Assert.Contains(again.Rows, r => r.TaskId == id);

        StartServer();
        await again.RefreshAsync();
        Assert.False(again.Offline);
        Assert.Empty(again.Outbox);
        var b = NewStore("b");
        await b.RefreshAsync();
        Assert.Contains(b.Rows, r => r.TaskId == id);
    });

    [Fact]
    public void RefusedItemIsDropped() => OneThread.Run(async () =>
    {
        if (string.IsNullOrEmpty(Bin))
            return;
        var a = NewStore("a");
        var good = a.Add(R.BuildFields("Dobrá", Today(), -1, "none"));
        var bad = R.BuildFields("Špatná", "", -1, "none");
        bad["start"] = "not a date";
        var badId = a.Add(bad);
        await a.RefreshAsync();
        Assert.Empty(a.Outbox);
        Assert.Contains("Špatná", a.StatusText);
        Assert.DoesNotContain(a.Rows, r => r.TaskId == badId);
        Assert.Contains(a.Rows, r => r.TaskId == good);
    });

    [Fact]
    public void WrongTokenShowsTheError() => OneThread.Run(async () =>
    {
        if (string.IsNullOrEmpty(Bin))
            return;
        var store = new Store(R, Path.Combine(dir, "x", "data.json"));
        stores.Add(store);
        store.Configure(Url, "wrong", "en");
        await store.RefreshAsync();
        Assert.False(store.Offline);
        Assert.StartsWith("Server error: 401", store.StatusText);
    });

    [Fact]
    public void BackgroundCalendarShowsAndHides() => OneThread.Run(async () =>
    {
        if (string.IsNullOrEmpty(Bin))
            return;
        var tomorrow = DateTime.Today.AddDays(1).ToString("yyyyMMdd");
        var ics = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nX-WR-CALNAME:Rozvrh\r\n"
            + $"BEGIN:VEVENT\r\nUID:p1\r\nDTSTART;VALUE=DATE:{tomorrow}\r\nSUMMARY:Exkurze\r\nLOCATION:Depo\r\nEND:VEVENT\r\n"
            + "END:VCALENDAR\r\n";
        using var http = new HttpClient();
        using var request = new HttpRequestMessage(HttpMethod.Post, Url + "/api/v1/calendars?filename=rozvrh.ics")
        {
            Content = new StringContent(ics, Encoding.UTF8, "text/calendar")
        };
        request.Headers.Authorization = new("Bearer", token);
        var created = await http.SendAsync(request);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);

        var a = NewStore("a");
        await a.RefreshAsync();
        var row = Assert.Single(a.Rows, r => r.Stripe != "");
        Assert.Equal("Exkurze", row.Title);
        Assert.Equal("tomorrow", row.Group);
        Assert.Equal(0, a.Counts["tomorrow"]);  // background events never count
        var detail = a.EventDetail(row.TaskId)!;
        Assert.Equal("Rozvrh", detail.CalendarName);
        Assert.Equal("Depo", detail.Location);
        Assert.EndsWith("celý den", detail.When);

        // Switched off here only
        a.SetRanges("all", "none", "all");
        Assert.DoesNotContain(a.Rows, r => r.Stripe != "");
        a.SetRanges("all", "week", "all");

        // Hidden everywhere
        await a.HideCalendarAsync(detail.CalendarId);
        Assert.DoesNotContain(a.Rows, r => r.Stripe != "");
        var b = NewStore("b");
        await b.RefreshAsync();
        Assert.DoesNotContain(b.Rows, r => r.Stripe != "");
    });

    [Fact]
    public void BackgroundCalendarsAreManaged() => OneThread.Run(async () =>
    {
        if (string.IsNullOrEmpty(Bin))
            return;
        string Ics(string uid) => $"BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:{uid}\r\nDTSTART;VALUE=DATE:{DateTime.Today:yyyyMMdd}\r\nSUMMARY:Zápočet\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n";
        var a = NewStore("a");
        await a.RefreshAsync();
        string[] Names() => R.CalendarRows(a.Cache.Calendars, DateTimeOffset.Now, "cs").Select(r => r.Name + " " + r.Shown).ToArray();
        CalendarForm New(string name) => Rules.CalendarForm(a.Cache.Calendars, "") with { FromFile = true, FileName = "zkoušky & co.ics", Name = name };
        Assert.Null(await a.AddCalendarAsync(New("První"), Ics("a")));
        Assert.Equal("name_taken", (await a.AddCalendarAsync(New("První"), Ics("b")))!.Code);
        Assert.Null(await a.AddCalendarAsync(New(""), Ics("b")));
        Assert.Equal("not_ical", (await a.AddCalendarAsync(New("X"), "nesmysl"))!.Code);
        Assert.Equal(["První True", "zkoušky & co True"], Names());
        var ids = Rules.ManagedCalendars(a.Cache.Calendars).Select(c => J.Text(c["id"])).ToList();
        Assert.Null(await a.OrderCalendarsAsync([ids[1], ids[0]]));
        Assert.Null(await a.SetCalendarShownAsync(ids[0], false));
        Assert.Equal(["zkoušky & co True", "První False"], Names());
        Assert.Null(await a.DeleteCalendarAsync(ids[1]));
        await a.RefreshAsync();
        Assert.Equal(["První False"], Names());
        var b = NewStore("b");
        await b.RefreshAsync();
        Assert.Equal("#E08A3C", Rules.FreeColor(b.Cache.Calendars));
    });
}
