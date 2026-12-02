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

    public Widget()
    {
        Store = new Store(Rules, Paths.DataFile);
        updates = new Updates(this);
        if (!window.HasBackdrop)
            root.Background = DesktopWindow.PlainBackground();
        window.Content = root;
        root.ActualThemeChanged += (_, _) => ShowView();  // the brushes come from the theme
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
        Store.Configure(Settings.Server, Settings.Token, Lang, Settings.ShowBackground);
        ShowView();
    }

    void ShowView()
    {
        root.Children.Clear();
        root.Children.Add(new WidgetView(this));
    }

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
        minute.Stop();
        hour.Stop();
        Store.Dispose();
        Application.Current.Exit();
    }

    // ── the windows inside the widget (one at a time) ─────────────

    async Task WithDialog(Func<XamlRoot, Task> show)
    {
        if (dialogOpen || root.XamlRoot == null)
            return;
        dialogOpen = true;
        try
        {
            await show(root.XamlRoot);
        }
        finally
        {
            dialogOpen = false;
        }
    }

    public Task OpenTaskAsync(string id) => WithDialog(async xamlRoot =>
    {
        if (!Store.Cache.Items.TryGetValue(id, out var item))
            return;
        var (answer, form) = await Dialogs.EditTaskAsync(xamlRoot, Lang, Rules.ItemForm(item, Lang));
        if (answer == Dialogs.TaskAnswer.Save)
            Store.EditItem(id, form);
        else if (answer == Dialogs.TaskAnswer.Delete)
            Store.DeleteItem(id);
    });

    public Task OpenCountdownAsync(string? id, string name, Action? added) => WithDialog(async xamlRoot =>
    {
        var cd = id != null && Store.Cache.Countdowns.TryGetValue(id, out var found) ? found : null;
        var form = cd != null ? Rules.CountdownForm(cd) : new CountdownForm { Name = name };
        var (answer, edited) = await Dialogs.EditCountdownAsync(xamlRoot, Lang, form, editing: cd != null);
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

    public Task OpenEventAsync(string key) => WithDialog(async xamlRoot =>
    {
        var detail = Store.EventDetail(key);
        if (detail == null)
            return;
        if (await Dialogs.ShowEventAsync(xamlRoot, Lang, detail))
            await Store.HideCalendarAsync(detail.CalendarId);
    });

    public Task OpenSettingsAsync() => WithDialog(async xamlRoot =>
    {
        var form = new Dialogs.SettingsForm(Settings.Server, Settings.Token, Settings.Language, Settings.ShowBackground, Startup.StartsAtLogin);
        var changed = await Dialogs.SettingsAsync(xamlRoot, Lang, form, Version);
        if (changed == null)
            return;
        Settings.Server = changed.Server;
        Settings.Token = changed.Token;
        Settings.Language = changed.Language;
        Settings.ShowBackground = changed.ShowBackground;
        Save();
        Startup.SetStartAtLogin(changed.StartAtLogin);
        ApplySettings();
        _ = Store.RefreshAsync();
    });
}
