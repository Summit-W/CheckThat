using CheckThat.Core;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Shapes;

namespace CheckThat;

/// <summary>
/// The windows inside the widget (ContentDialog): editing a task, adding and editing a
/// countdown, the read-only detail of a background event, and the settings.
/// </summary>
static class Dialogs
{
    static ContentDialog Dialog(XamlRoot root, string title, string lang)
    {
        var dialog = new ContentDialog
        {
            XamlRoot = root,
            Title = title,
            DefaultButton = ContentDialogButton.Primary,
            CloseButtonText = Texts.T(lang, "cancel"),
            Style = (Style)Application.Current.Resources["DefaultContentDialogStyle"]
        };
        return dialog;
    }

    static ScrollViewer Scroll(UIElement content) => new()
    {
        Content = content,
        VerticalScrollBarVisibility = ScrollBarVisibility.Auto,
        Padding = new Thickness(0, 0, 12, 0)
    };

    // ── a task ───────────────────────────────────────────────────

    public enum TaskAnswer { Cancel, Save, Delete }

    /// <summary>Title, date, time, reminder, notes; repeat is only shown (set on the phone).</summary>
    public static async Task<(TaskAnswer Answer, ItemForm Form)> EditTaskAsync(XamlRoot root, string lang, ItemForm form)
    {
        var dialog = Dialog(root, Texts.T(lang, "edit_task"), lang);
        dialog.PrimaryButtonText = Texts.T(lang, "save");
        dialog.SecondaryButtonText = Texts.T(lang, "delete");

        var title = new TextBox { Text = form.Title, PlaceholderText = Texts.T(lang, "name"), MaxLength = 500 };
        var date = new CalendarDatePicker
        {
            Header = Texts.T(lang, "date"),
            PlaceholderText = Texts.T(lang, "no_date"),
            FirstDayOfWeek = Windows.Globalization.DayOfWeek.Monday,
            Language = Texts.Tag(lang),
            HorizontalAlignment = HorizontalAlignment.Stretch,
            Date = form.Day != "" ? new DateTimeOffset(Rules.ParseDay(form.Day)) : null
        };
        var noDate = new HyperlinkButton { Content = Texts.T(lang, "no_date"), Padding = new Thickness(0) };
        var time = new TimeChooser(lang, Texts.T(lang, "time")) { Minutes = form.Minutes };
        var reminder = new ReminderChooser(lang);
        var notes = new TextBox
        {
            Header = Texts.T(lang, "notes"),
            Text = form.Notes,
            AcceptsReturn = true,
            TextWrapping = TextWrapping.Wrap,
            MinHeight = 72,
            MaxHeight = 160
        };

        string Day() => date.Date is { } d ? Rules.IsoDay(d.Date) : "";
        var key = form.Reminder;
        void Update()
        {
            var day = Day();
            var hasTime = day != "" && time.Minutes >= 0;
            time.Enabled = day != "";
            var otherFits = form.Reminder == "other" && hasTime == form.Minutes >= 0;
            key = Rules.FittingReminder(key, hasTime, otherFits);
            reminder.Show(day != "", hasTime, key, otherFits);
            noDate.Visibility = day != "" ? Visibility.Visible : Visibility.Collapsed;
        }
        date.DateChanged += (_, _) => Update();
        noDate.Click += (_, _) => date.Date = null;
        time.Changed += Update;
        reminder.Changed += () => key = reminder.Key;
        title.TextChanged += (_, _) => dialog.IsPrimaryButtonEnabled = title.Text.Trim() != "";
        Update();

        var panel = new StackPanel { Spacing = 12, MinWidth = 260 };
        panel.Children.Add(title);
        panel.Children.Add(date);
        panel.Children.Add(noDate);
        panel.Children.Add(time);
        panel.Children.Add(reminder);
        if (form.Repeat != "")
            panel.Children.Add(Line(Ui.GlyphRepeat, Texts.T(lang, "repeat") + ": " + form.Repeat));
        panel.Children.Add(notes);
        dialog.Content = Scroll(panel);

        var answer = await dialog.ShowAsync();
        // (the end and the repeat aren't shown: null leaves them to the rules)
        var edited = new ItemForm
        {
            Title = title.Text,
            Day = Day(),
            Minutes = Day() != "" ? time.Minutes : -1,
            Reminder = Day() != "" ? reminder.Key : "none",
            Notes = notes.Text.Replace("\r\n", "\n").Replace('\r', '\n')
        };
        return answer switch
        {
            ContentDialogResult.Primary when edited.Title.Trim() != "" => (TaskAnswer.Save, edited),
            ContentDialogResult.Secondary => (TaskAnswer.Delete, form),
            _ => (TaskAnswer.Cancel, form)
        };
    }

    // ── a countdown ──────────────────────────────────────────────

    /// <summary>Name, date, birthday, known year, reminders (they ring on the phone).</summary>
    public static async Task<(TaskAnswer Answer, CountdownForm Form)> EditCountdownAsync(XamlRoot root, string lang, CountdownForm form, bool editing)
    {
        var dialog = Dialog(root, Texts.T(lang, editing ? "edit_countdown" : "add_countdown"), lang);
        dialog.PrimaryButtonText = Texts.T(lang, "save");
        if (editing)
            dialog.SecondaryButtonText = Texts.T(lang, "delete");

        var name = new TextBox { Text = form.Name, PlaceholderText = Texts.T(lang, "name"), MaxLength = 200 };
        var date = new CalendarDatePicker
        {
            Header = Texts.T(lang, "date"),
            PlaceholderText = Texts.T(lang, "pick_date"),
            FirstDayOfWeek = Windows.Globalization.DayOfWeek.Monday,
            Language = Texts.Tag(lang),
            HorizontalAlignment = HorizontalAlignment.Stretch,
            Date = form.Day != "" ? new DateTimeOffset(Rules.ParseDay(form.Day)) : null
        };
        var birthday = new ToggleSwitch { Header = Texts.T(lang, "birthday"), IsOn = form.Birthday };
        var year = new ToggleSwitch { IsOn = form.YearKnown };
        var reminders = new ToggleSwitch { Header = Texts.T(lang, "reminders"), IsOn = form.Reminders };
        var remindersNote = Ui.Text(Texts.T(lang, "countdown_reminders"), 12, Ui.Tertiary);

        void Update()
        {
            year.Header = Texts.T(lang, birthday.IsOn ? "year_known" : "give_year");
            dialog.IsPrimaryButtonEnabled = name.Text.Trim() != "" && date.Date != null;
        }
        name.TextChanged += (_, _) => Update();
        date.DateChanged += (_, _) => Update();
        birthday.Toggled += (_, _) => Update();
        Update();

        var panel = new StackPanel { Spacing = 10, MinWidth = 260 };
        panel.Children.Add(name);
        panel.Children.Add(date);
        panel.Children.Add(birthday);
        panel.Children.Add(year);
        panel.Children.Add(reminders);
        panel.Children.Add(remindersNote);
        dialog.Content = Scroll(panel);
        if (form.Name != "")
            dialog.Opened += (_, _) => date.IsCalendarOpen = date.Date == null;

        var answer = await dialog.ShowAsync();
        var edited = new CountdownForm
        {
            Name = name.Text,
            Day = date.Date is { } d ? Rules.IsoDay(d.Date) : "",
            Birthday = birthday.IsOn,
            YearKnown = year.IsOn,
            Reminders = reminders.IsOn
        };
        return answer switch
        {
            ContentDialogResult.Primary => (TaskAnswer.Save, edited),
            ContentDialogResult.Secondary => (TaskAnswer.Delete, form),
            _ => (TaskAnswer.Cancel, form)
        };
    }

    // ── a background event (read-only) ───────────────────────────

    /// <summary>Time, place, repeat and description, with a link that hides the whole calendar; true when it was clicked.</summary>
    public static async Task<bool> ShowEventAsync(XamlRoot root, string lang, EventDetail detail)
    {
        var dialog = Dialog(root, detail.Title, lang);
        dialog.CloseButtonText = Texts.T(lang, "close");
        dialog.DefaultButton = ContentDialogButton.Close;
        var hide = false;

        var panel = new StackPanel { Spacing = 10, MinWidth = 260 };
        var calendar = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 8 };
        calendar.Children.Add(new Ellipse { Width = 10, Height = 10, Fill = Ui.Color(detail.Color), VerticalAlignment = VerticalAlignment.Center });
        calendar.Children.Add(Ui.Text(detail.Label, 12, Ui.Secondary));
        panel.Children.Add(calendar);
        panel.Children.Add(Line(Ui.GlyphClock, detail.When));
        if (detail.Location != "")
            panel.Children.Add(Line(Ui.GlyphPlace, detail.Location));
        if (detail.Repeat != "")
            panel.Children.Add(Line(Ui.GlyphRepeat, detail.Repeat));
        if (detail.Notes != "")
            panel.Children.Add(Line(Ui.GlyphNotes, detail.Notes));
        var link = new HyperlinkButton { Content = Texts.T(lang, "hide_calendar", "name", detail.CalendarName), Padding = new Thickness(0) };
        link.Click += (_, _) =>
        {
            hide = true;
            dialog.Hide();
        };
        panel.Children.Add(link);
        dialog.Content = Scroll(panel);
        await dialog.ShowAsync();
        return hide;
    }

    static UIElement Line(string glyph, string text)
    {
        var grid = new Grid { ColumnSpacing = 10 };
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        var icon = Ui.Icon(glyph, 14, Ui.Tertiary);
        icon.VerticalAlignment = VerticalAlignment.Top;
        icon.Margin = new Thickness(0, 3, 0, 0);
        grid.Children.Add(icon);
        var words = Ui.Wrapped(text, 14, Ui.Primary);
        Grid.SetColumn(words, 1);
        grid.Children.Add(words);
        return grid;
    }

    // ── settings ─────────────────────────────────────────────────

    public sealed record SettingsForm(string Server, string Token, string Language, bool ShowBackground, bool StartAtLogin,
        string Shortcut);

    /// <param name="taken">The shortcut in the form is refused now.</param>
    /// <param name="tryShortcut">Registers a shortcut; false when Windows refuses it.</param>
    public static async Task<SettingsForm?> SettingsAsync(XamlRoot root, string lang, SettingsForm form, string version,
        bool taken, Func<string, bool> tryShortcut)
    {
        var dialog = Dialog(root, Texts.T(lang, "settings"), lang);
        dialog.PrimaryButtonText = Texts.T(lang, "save");

        var server = new TextBox { Header = Texts.T(lang, "server_url"), Text = form.Server, PlaceholderText = "http://server:16384" };
        // Who answers for the connection's security
        var security = Ui.Text(Texts.T(lang, "security_text"), 12, Ui.Tertiary);
        security.TextWrapping = TextWrapping.Wrap;
        var token = new PasswordBox { Header = Texts.T(lang, "token"), Password = form.Token };
        // "" (the system's), then every language under its own name
        var languages = new[] { "" }.Concat(Texts.Languages.Select(l => l.Code)).ToArray();
        var language = new ComboBox { Header = Texts.T(lang, "language"), HorizontalAlignment = HorizontalAlignment.Stretch };
        language.Items.Add(Texts.T(lang, "language_system"));
        foreach (var (_, name) in Texts.Languages)
            language.Items.Add(name);
        language.SelectedIndex = Math.Max(0, Array.IndexOf(languages, form.Language));
        var background = new ToggleSwitch { Header = Texts.T(lang, "show_background"), IsOn = form.ShowBackground };
        var login = new ToggleSwitch { Header = Texts.T(lang, "start_at_login"), IsOn = form.StartAtLogin };
        // Typed as text ("Win+Ctrl+T"): pressing Win in a field would reach Windows itself
        var shortcut = new TextBox { Header = Texts.T(lang, "shortcut"), Text = form.Shortcut, PlaceholderText = Hotkey.Default };
        var shortcutProblem = Ui.Text("", 12, Ui.Tertiary);
        shortcutProblem.TextWrapping = TextWrapping.Wrap;
        void ShowProblem(string text)
        {
            shortcutProblem.Text = text == "" ? "" : Texts.T(lang, "shortcut_taken", "shortcut", text);
            shortcutProblem.Visibility = text == "" ? Visibility.Collapsed : Visibility.Visible;
        }
        ShowProblem(taken ? form.Shortcut : "");
        shortcut.TextChanged += (_, _) => ShowProblem("");
        dialog.PrimaryButtonClick += (_, e) =>
        {
            var text = shortcut.Text.Trim();
            var key = Hotkey.Parse(text);
            if (text != "" && (key == null || !tryShortcut(key.ToString()!)))
            {
                e.Cancel = true;
                ShowProblem(key?.ToString() ?? text);
            }
        };

        var panel = new StackPanel { Spacing = 12, MinWidth = 260 };
        panel.Children.Add(server);
        panel.Children.Add(security);
        panel.Children.Add(token);
        panel.Children.Add(language);
        panel.Children.Add(background);
        panel.Children.Add(login);
        panel.Children.Add(shortcut);
        panel.Children.Add(shortcutProblem);
        panel.Children.Add(Ui.Text(Texts.T(lang, "version", "version", version), 12, Ui.Tertiary));
        dialog.Content = Scroll(panel);

        if (await dialog.ShowAsync() != ContentDialogResult.Primary)
            return null;
        return new SettingsForm(server.Text.Trim(), token.Password.Trim(), languages[Math.Max(0, language.SelectedIndex)],
            background.IsOn, login.IsOn, Hotkey.Parse(shortcut.Text)?.ToString() ?? "");
    }
}
