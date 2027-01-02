using System.Diagnostics;
using System.Reflection;
using CheckThat.Core;
using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace CheckThat;

/// <summary>
/// The widget as a whole: settings, the local copy, the window and its content, the
/// once-a-minute sync and the hourly update check.
/// </summary>
sealed class Widget
{
    public Rules Rules { get; } = Rules.ForThisComputer();
    public Settings Settings { get; private set; } = Settings.Load();
    public Store Store { get; }
    public static string Version { get; } =
        typeof(Widget).Assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion ?? "dev";

    readonly DesktopWindow window = new();
    readonly Grid root = new();
    readonly DispatcherQueueTimer minute;
    readonly DispatcherQueueTimer hour;
    readonly Updates updates;
    bool dialogOpen;
    bool themed;  // the theme has changed under something being written

    /// <summary>Windows refused the add shortcut (another program has it); the settings say so.</summary>
    public bool ShortcutTaken { get; private set; }

    public Widget()
    {
        Store = new Store(Rules, Paths.DataFile);
        updates = new Updates(this);
        if (!window.HasBackdrop)
            root.Background = DesktopWindow.PlainBackground();
        window.Content = root;
        window.HotkeyPressed += Summon;
        // The brushes come from the theme (what is being written isn't thrown away: after it closes)
        root.ActualThemeChanged += (_, _) =>
        {
            themed = Sheets is { Unsaved: true };
            if (!themed)
                ShowView();
        };
        ApplySettings();

        var queue = DispatcherQueue.GetForCurrentThread();
        // Once a minute: send, fetch and refresh the date labels
        minute = queue.CreateTimer();
        minute.Interval = TimeSpan.FromMinutes(1);
        minute.Tick += (_, _) =>
        {
            if (Store.Configured)
                _ = Store.RefreshAsync();
            else
                Store.Rebuild();
        };
        minute.Start();
        // Once an hour (and a minute after the start): a new version from the server?
        hour = queue.CreateTimer();
        hour.Interval = TimeSpan.FromMinutes(1);
        hour.Tick += (_, _) =>
        {
            hour.Interval = TimeSpan.FromHours(1);
            _ = updates.CheckAsync();
        };
        hour.Start();
    }

    public string Lang => Texts.SystemLanguage(Settings.Language);

    public void Show()
    {
        window.ShowInCorner();
        _ = Store.RefreshAsync();
    }

    void ApplySettings()
    {
        ShortcutTaken = !window.SetHotkey(Settings.Shortcut);
        Store.Configure(Settings.Server, Settings.Token, Lang);
        Store.SetRanges(Settings.TaskRange, Settings.BackgroundRange, Settings.CalendarRange);
        ShowView();
    }

    /// <summary>How far ahead each tab shows, on this computer; applied at once.</summary>
    public void SetRanges(string tasks, string background, string calendar)
    {
        (Settings.TaskRange, Settings.BackgroundRange, Settings.CalendarRange) = (tasks, background, calendar);
        Save();
        Store.SetRanges(tasks, background, calendar);
    }

    // The add shortcut: above the windows with the cursor in the add field; again, an
    // added item or Esc puts it back under the windows
    void Summon()
    {
        if (window.Summoned)
        {
            window.Lower();
            return;
        }
        if (root.Children.FirstOrDefault() is not WidgetView view)
            return;
        window.Raise();
        view.Summon();
    }

    public void Dismiss()
    {
        if (window.Summoned)
            window.Lower();
    }

    void ShowView()
    {
        root.Children.Clear();
        root.Children.Add(new WidgetView(this));
    }

    Sheets? Sheets => (root.Children.FirstOrDefault() as WidgetView)?.Sheets;

    public void ShowPage(string page)
    {
        Settings.View = page;
        Save();
    }

    void Save()
    {
        try
        {
            Settings.Save();
        }
        catch (IOException e)
        {
            Debug.WriteLine("CheckThat: saving the settings failed: " + e.Message);
        }
    }

    public void Quit()
    {
        Trial.Confirm();  // (quit on purpose: no crash)
        minute.Stop();
        hour.Stop();
        Store.Dispose();
        Application.Current.Exit();
    }

    // ── what opens over the lists ─────────────

    /// <summary>The system's window to choose an .ics file, over the widget; null when nothing was chosen.</summary>
    public async Task<Windows.Storage.StorageFile?> PickCalendarFileAsync()
    {
        if (dialogOpen)
            return null;
        dialogOpen = true;
        window.Holding = true;
        try
        {
            var picker = new Windows.Storage.Pickers.FileOpenPicker();
            WinRT.Interop.InitializeWithWindow.Initialize(picker, window.Handle);
            picker.FileTypeFilter.Add(".ics");
            return await picker.PickSingleFileAsync();
        }
        finally
        {
            window.Holding = false;
            dialogOpen = false;
        }
    }

    // (one at a time over the lists, one more over an open day)
    async Task WithSheet(Func<Sheets, Task> show)
    {
        if (dialogOpen || Sheets is not { } sheets)
            return;
        dialogOpen = true;
        try
        {
            await show(sheets);
        }
        finally
        {
            dialogOpen = false;
        }
        if (themed)
        {
            themed = false;
            ShowView();
        }
    }

    public Task OpenTaskAsync(string id) => WithSheet(async sheets =>
    {
        if (!Store.Cache.Items.TryGetValue(id, out var item))
            return;
        var (answer, form) = await Dialogs.TaskAsync(sheets, Rules, Lang, Rules.ItemForm(item), isNew: false);
        if (answer == Dialogs.TaskAnswer.Save)
            Store.EditItem(id, form);
        else if (answer == Dialogs.TaskAnswer.Delete)
            Store.DeleteItem(id);
    });

    /// <summary>The form of a new task with the text typed in an add field (<paramref name="day"/>: of an open day);
    /// <paramref name="added"/> once it is saved.</summary>
    public Task OpenNewTaskAsync(string text, string day, Action added) => WithSheet(async sheets =>
    {
        if (await AddAsync(sheets, Rules.NewForm(text, day, DateTimeOffset.Now, Lang)))
            added();
    });

    async Task<bool> AddAsync(Sheets sheets, ItemForm first)
    {
        var (answer, form) = await Dialogs.TaskAsync(sheets, Rules, Lang, first, isNew: true);
        if (answer != Dialogs.TaskAnswer.Save)
            return false;
        Store.Add(Rules.NewFields(form, null, DateTimeOffset.Now, Lang));
        return true;
    }

    public Task OpenCountdownAsync(string? id, string name, Action? added) => WithSheet(async sheets =>
    {
        var cd = id != null && Store.Cache.Countdowns.TryGetValue(id, out var found) ? found : null;
        var form = cd != null ? Rules.CountdownForm(cd) : new CountdownForm { Name = name };
        var (answer, edited) = await Dialogs.EditCountdownAsync(sheets, Rules, Lang, form, editing: cd != null);
        if (answer == Dialogs.TaskAnswer.Save)
        {
            var done = cd != null ? Store.EditCountdown(id!, edited) : Store.AddCountdown(edited);
            if (done && cd == null)
                added?.Invoke();
        }
        else if (answer == Dialogs.TaskAnswer.Delete && cd != null)
        {
            Store.DeleteCountdown(id!);
        }
    });

    public Task OpenEventAsync(string key) => WithSheet(async sheets =>
    {
        var detail = Store.EventDetail(key);
        if (detail == null)
            return;
        var answer = await Dialogs.ShowEventAsync(sheets, Lang, detail);
        if (answer == Dialogs.EventAnswer.HideCalendar)
            await Store.HideCalendarAsync(detail.CalendarId);
        else if (answer == Dialogs.EventAnswer.CreateTask && Rules.EventForm(Store.Cache.Calendars, Store.Events, key, Lang) is { } form)
            await AddAsync(sheets, form);
    });

    public Task OpenSettingsAsync() => WithSheet(async sheets =>
    {
        var form = new Dialogs.SettingsForm(Settings.Server, Settings.Token, Settings.Language,
            Startup.StartsAtLogin, Settings.Shortcut);
        // A new shortcut is tried right away, so the window can say when it is taken
        var changed = await Dialogs.SettingsAsync(sheets, Lang, form, Version, ShortcutTaken,
            shortcut => shortcut == Settings.Shortcut && !ShortcutTaken || window.SetHotkey(shortcut));
        if (changed == null)
        {
            ShortcutTaken = !window.SetHotkey(Settings.Shortcut);  // (a refused try took the old one away)
            return;
        }
        Settings.Server = changed.Server;
        Settings.Token = changed.Token;
        Settings.Language = changed.Language;
        Settings.Shortcut = changed.Shortcut;
        Save();
        Startup.SetStartAtLogin(changed.StartAtLogin);
        ApplySettings();
        _ = Store.RefreshAsync();
    });
}
