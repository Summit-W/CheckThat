using CheckThat.Core;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Shapes;

namespace CheckThat;

/// <summary>
/// The windows inside the widget (ContentDialog): the form of a task with its repeat, adding and editing a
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

    /// <summary>The whole form, the same for a new task and for editing: title, all day, start, end, repeat,
    /// reminder, note. A new task's dates follow the text of its title until one is picked here (as in the app).
    /// The repeat takes the form's place in the same window; Esc there goes back to the form.</summary>
    public static async Task<(TaskAnswer Answer, ItemForm Form)> TaskAsync(XamlRoot root, Rules rules, string lang, ItemForm first, bool isNew)
    {
        var form = first;
        var dialog = Dialog(root, "", lang);
        RepeatPage? repeating = null;

        var title = new TextBox { Text = form.Title, PlaceholderText = Texts.T(lang, "name"), MaxLength = 500 };
        var recognized = Ui.Text("", 12, Ui.Tertiary);
        var allDay = new ToggleSwitch { Header = Ui.Capitalized(Texts.T(lang, "all_day")) };
        var start = new MomentChooser(lang, Texts.T(lang, "start"), removable: false);
        var noDate = new HyperlinkButton { Content = Texts.T(lang, "no_date"), Padding = new Thickness(0) };
        var addEnd = new Ui.SettingRow(Texts.T(lang, "end")) { Padding = new Thickness(0, 6, 0, 6) };
        var end = new MomentChooser(lang, Texts.T(lang, "end"), removable: true);
        var problem = Ui.Text(Texts.T(lang, "end_before_start"), 12, Ui.Critical);
        var repeat = new Ui.SettingRow(Texts.T(lang, "repeat")) { Padding = new Thickness(0, 6, 0, 6) };
        var reminder = new ReminderChooser(lang);
        var notes = new TextBox
        {
            Header = Texts.T(lang, "note"),
            Text = form.Notes,
            AcceptsReturn = true,
            TextWrapping = TextWrapping.Wrap,
            MinHeight = 72,
            MaxHeight = 160
        };
        var panel = new StackPanel { Spacing = 10, MinWidth = 260 };
        foreach (var part in new UIElement[] { title, recognized, allDay, start, noDate, addEnd, end, problem, repeat, reminder, notes })
            panel.Children.Add(part);
        var page = Scroll(panel);

        var showing = false;  // (showing a value raises the controls' events too)
        void Show()
        {
            showing = true;
            static Visibility When(bool shown) => shown ? Visibility.Visible : Visibility.Collapsed;
            var dated = form.Day != "";
            var found = isNew ? rules.FormRecognized(form, DateTimeOffset.Now, lang) : "";
            recognized.Text = Texts.T(lang, "recognized") + " " + found;
            recognized.Visibility = When(found != "");
            allDay.IsOn = form.Minutes < 0;
            start.Show(form.Day, form.Minutes);
            noDate.Visibility = When(dated);
            var needsDate = Texts.T(lang, "needs_date");
            addEnd.Visibility = When(form.EndDay == "");
            addEnd.IsEnabled = repeat.IsEnabled = dated;
            addEnd.Value = dated ? Texts.T(lang, "add") : needsDate;
            end.Visibility = When(form.EndDay != "");
            end.Show(form.EndDay, form.EndMinutes);
            repeat.Value = dated ? rules.RepeatText(form.Rrule, lang) : needsDate;
            reminder.Show(form, first);
            var wrong = Rules.FormProblem(form);
            problem.Visibility = When(wrong == "end");
            dialog.IsPrimaryButtonEnabled = repeating != null || wrong == "";
            showing = false;
        }

        // A change of the dates by hand; from then on the title no longer moves them
        void Change(ItemForm next)
        {
            if (showing)
                return;
            form = next with { Manual = true };
            Show();
        }

        void ShowForm()
        {
            repeating = null;
            dialog.Title = Texts.T(lang, isNew ? "add_task" : "edit_task");
            dialog.PrimaryButtonText = Texts.T(lang, "save");
            dialog.SecondaryButtonText = isNew ? "" : Texts.T(lang, "delete");
            dialog.Content = page;
            Show();
        }

        title.TextChanged += (_, _) =>
        {
            if (title.Text == form.Title)
                return;
            form = isNew ? rules.FormWithText(form, title.Text, DateTimeOffset.Now, lang) : form with { Title = title.Text };
            Show();
        };
        allDay.Toggled += (_, _) => Change(rules.FormWithAllDay(form, allDay.IsOn, DateTimeOffset.Now));
        start.DayPicked += day => Change(rules.FormWithStart(form, day, form.Minutes));
        start.MinutesPicked += minutes => Change(rules.FormWithStart(form, form.Day, minutes));
        noDate.Click += (_, _) => Change(rules.FormWithStart(form, "", form.Minutes));
        addEnd.Click += (_, _) => Change(Rules.FormWithEnd(form, true));
        end.DayPicked += day => Change(day != "" ? form with { EndDay = day } : Rules.FormWithEnd(form, false));
        end.MinutesPicked += minutes => Change(form with { EndMinutes = minutes });
        end.Removed += () => Change(Rules.FormWithEnd(form, false));
        reminder.Picked += key => form = form with { Reminder = key };
        notes.TextChanged += (_, _) => form = form with { Notes = notes.Text.Replace("\r\n", "\n").Replace('\r', '\n') };
        repeat.Click += (_, _) =>
        {
            repeating = new RepeatPage(rules, lang, form.Rrule, form.Day);
            dialog.Title = Texts.T(lang, "repeat");
            dialog.PrimaryButtonText = Texts.T(lang, "ok");
            dialog.SecondaryButtonText = "";
            dialog.IsPrimaryButtonEnabled = true;
            var shown = repeating;
            shown.Loaded += (_, _) => shown.FocusChoice();
            dialog.Content = Scroll(shown);
        };
        // OK takes the repeat, Cancel and Esc leave it: both only go back to the form
        dialog.Closing += (_, e) =>
        {
            if (repeating == null)
                return;
            e.Cancel = true;
            if (e.Result == ContentDialogResult.Primary)
                form = form with { Rrule = repeating.Rule };
            ShowForm();
            repeat.Focus(FocusState.Programmatic);
        };
        dialog.Opened += (_, _) =>
        {
            title.Focus(FocusState.Programmatic);
            title.Select(title.Text.Length, 0);
        };
        ShowForm();

        var answer = await dialog.ShowAsync();
        return answer switch
        {
            ContentDialogResult.Primary when Rules.FormProblem(form) == "" => (TaskAnswer.Save, form),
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

    public enum EventAnswer { Close, HideCalendar, CreateTask }

    /// <summary>When, where, how it repeats and its description; below, a new task with its title and time and
    /// hiding its whole calendar.</summary>
    public static async Task<EventAnswer> ShowEventAsync(XamlRoot root, string lang, EventDetail detail)
    {
        var dialog = Dialog(root, detail.Title, lang);
        dialog.CloseButtonText = Texts.T(lang, "close");
        dialog.DefaultButton = ContentDialogButton.Close;
        var answer = EventAnswer.Close;

        var panel = new StackPanel { Spacing = 10, MinWidth = 260 };
        var calendar = new Grid { ColumnSpacing = 8 };
        calendar.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        calendar.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        calendar.Children.Add(new Ellipse { Width = 10, Height = 10, Fill = Ui.Color(detail.Color), VerticalAlignment = VerticalAlignment.Center });
        var label = Ui.Text(detail.Label, 12, Ui.Secondary);
        Grid.SetColumn(label, 1);
        calendar.Children.Add(label);
        panel.Children.Add(calendar);
        foreach (var (name, text) in new[] { ("time", detail.When), ("place", detail.Location), ("repeat", detail.Repeat), ("note", detail.Notes) })
        {
            if (text != "")
                panel.Children.Add(Line(Texts.T(lang, name), text));
        }
        void Choice(string text, EventAnswer chosen, Style? style = null)
        {
            var button = new Button { Content = Texts.T(lang, text), HorizontalAlignment = HorizontalAlignment.Stretch };
            if (style != null)
                button.Style = style;
            button.Click += (_, _) =>
            {
                answer = chosen;
                dialog.Hide();
            };
            panel.Children.Add(button);
        }
        Choice("create_task", EventAnswer.CreateTask, (Style)Application.Current.Resources["AccentButtonStyle"]);
        Choice("hide_calendar", EventAnswer.HideCalendar);
        dialog.Content = Scroll(panel);
        await dialog.ShowAsync();
        return answer;
    }

    static StackPanel Line(string label, string text)
    {
        var line = new StackPanel();
        line.Children.Add(Ui.Text(label, 12, Ui.Tertiary));
        line.Children.Add(Ui.Wrapped(text, 14, Ui.Primary));
        return line;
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
