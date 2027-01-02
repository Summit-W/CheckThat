using CheckThat.Core;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Shapes;

namespace CheckThat;

/// <summary>
/// What opens in the panels from below (Sheets): the form of a task with its repeat, adding and editing a countdown,
/// the read-only detail of a background event, and the connection's settings. Each answers once its panel closes.
/// </summary>
static class Dialogs
{
    // ── a task ───────────────────────────────────────────────────

    public enum TaskAnswer { Cancel, Save, Delete }

    /// <summary>The whole form, the same for a new task and for editing: title, all day, start, end, repeat,
    /// reminder, note. A new task's dates follow the text of its title until one is picked here (as in the app).
    /// The repeat takes the form's place in the same panel and goes back to it.</summary>
    public static async Task<(TaskAnswer Answer, ItemForm Form)> TaskAsync(Sheets sheets, Rules rules, string lang, ItemForm first, bool isNew)
    {
        var form = first;
        var answer = new TaskCompletionSource<TaskAnswer>();
        void Answer(TaskAnswer given) => answer.TrySetResult(given);
        var save = SheetButtons.Button(Texts.T(lang, "save"), () => Answer(TaskAnswer.Save), "AccentButtonStyle");
        var other = isNew ? SheetButtons.Button(Texts.T(lang, "cancel"), () => Answer(TaskAnswer.Cancel))
            : SheetButtons.Button(Texts.T(lang, "delete"), () => Answer(TaskAnswer.Delete));
        if (!isNew)
            other.Foreground = Ui.Critical;


        var title = new TextBox { Text = form.Title, PlaceholderText = Texts.T(lang, "name"), MaxLength = 500 };
        var recognized = Ui.Text("", 12, Ui.Tertiary);
        var allDay = new ToggleSwitch { Header = Ui.Capitalized(Texts.T(lang, "all_day")) };
        var start = new MomentChooser(rules, lang, Texts.T(lang, "start"), removable: false);
        var noDate = new HyperlinkButton { Content = Texts.T(lang, "no_date"), Padding = new Thickness(0) };
        var addEnd = new Ui.SettingRow(Texts.T(lang, "end")) { Padding = new Thickness(0, 6, 0, 6) };
        var end = new MomentChooser(rules, lang, Texts.T(lang, "end"), removable: true);
        var problem = Ui.Text(Texts.T(lang, "end_before_start"), 12, Ui.Critical);
        var repeat = new Ui.SettingRow(Texts.T(lang, "repeat")) { Padding = new Thickness(0, 6, 0, 6) };
        Fold? reminder = null;
        reminder = new Fold(Texts.T(lang, "reminder"), () => Choosers.Radios(
            Rules.ReminderChoices(form, first).Select(key => (key, Rules.ReminderLabel(key, lang))), form.Reminder, key =>
            {
                form = form with { Reminder = key };
                reminder!.Show(false);
                Show();
            }));
        var notes = new TextBox
        {
            Header = Texts.T(lang, "note"),
            Text = form.Notes,
            AcceptsReturn = true,
            TextWrapping = TextWrapping.Wrap,
            MinHeight = 72,
            MaxHeight = 160
        };
        var panel = new StackPanel { Spacing = 10 };
        foreach (var part in new UIElement[] { title, recognized, allDay, start, noDate, addEnd, end, problem, repeat, reminder, notes })
            panel.Children.Add(part);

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
            reminder.IsEnabledRow = dated;
            if (!dated)
                reminder.Show(false);
            reminder.Value = dated ? Rules.ReminderLabel(Rules.ReminderChoices(form, first) is var keys && keys.Contains(form.Reminder) ? form.Reminder : keys[0], lang) : needsDate;
            var wrong = Rules.FormProblem(form);
            problem.Visibility = When(wrong == "end");
            save.IsEnabled = wrong == "";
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
        notes.TextChanged += (_, _) => form = form with { Notes = notes.Text.Replace("\r\n", "\n").Replace('\r', '\n') };
        Show();
        var content = new SheetContent(lang, Texts.T(lang, isNew ? "add_task" : "edit_task"), panel, null, null, other, save)
        {
            First = title,
            Unsaved = () => form != first,
            Fold = () => FoldAll([start, end], [reminder]),
            Enter = () =>
            {
                if (save.IsEnabled)
                    Answer(TaskAnswer.Save);
            }
        };
        void Back() => Answer(TaskAnswer.Cancel);
        var sheet = sheets.Open(content, Back);
        repeat.Click += (_, _) =>
        {
            void Again() => sheets.Show(sheet, content, Back, repeat);
            var page = new RepeatPage(rules, lang, form.Rrule, form.Day);
            var ok = SheetButtons.Button(Texts.T(lang, "ok"), () =>
            {
                form = form with { Rrule = page.Rule };
                Show();
                Again();
            }, "AccentButtonStyle");
            sheets.Show(sheet, new SheetContent(lang, Texts.T(lang, "repeat"), page, null, null, SheetButtons.Button(Texts.T(lang, "cancel"), Again), ok)
            {
                First = page.Chosen,
                Unsaved = () => true,
                Fold = page.FoldAll
            }, Again);
        };
        var given = await answer.Task;
        sheets.Close(sheet);
        return (given, form);
    }

    static bool FoldAll(MomentChooser[] moments, Fold[] folds)
    {
        var open = moments.Any(one => one.Open) || folds.Any(one => one.Open);
        foreach (var one in moments)
            one.Close();
        foreach (var one in folds)
            one.Show(false);
        return open;
    }

    // ── a countdown ──────────────────────────────────────────────

    /// <summary>Name, date, birthday, known year, reminders (they ring on the phone).</summary>
    public static async Task<(TaskAnswer Answer, CountdownForm Form)> EditCountdownAsync(Sheets sheets, Rules rules, string lang, CountdownForm form, bool editing)
    {
        var answer = new TaskCompletionSource<TaskAnswer>();
        void Answer(TaskAnswer given) => answer.TrySetResult(given);
        var save = SheetButtons.Button(Texts.T(lang, "save"), () => Answer(TaskAnswer.Save), "AccentButtonStyle");
        var other = editing ? SheetButtons.Button(Texts.T(lang, "delete"), () => Answer(TaskAnswer.Delete))
            : SheetButtons.Button(Texts.T(lang, "cancel"), () => Answer(TaskAnswer.Cancel));
        if (editing)
            other.Foreground = Ui.Critical;

        var day = form.Day;
        var name = new TextBox { Text = form.Name, PlaceholderText = Texts.T(lang, "name"), MaxLength = 200 };
        var birthday = new ToggleSwitch { Header = Texts.T(lang, "birthday"), IsOn = form.Birthday };
        var year = new ToggleSwitch { IsOn = form.YearKnown };
        Fold? date = null;
        date = new Fold(Texts.T(lang, "date"), () => Choosers.Days(lang, day, picked =>
        {
            day = picked;
            date!.Show(false);
            Update();
        }));
        var reminders = new ToggleSwitch { Header = Texts.T(lang, "reminders"), IsOn = form.Reminders };
        var remindersNote = Ui.Wrapped(Texts.T(lang, "countdown_reminders"), 12, Ui.Tertiary);

        CountdownForm Edited() => new()
        {
            Name = name.Text,
            Day = day,
            Birthday = birthday.IsOn,
            YearKnown = year.IsOn,
            Reminders = reminders.IsOn
        };
        void Update()
        {
            year.Header = Texts.T(lang, birthday.IsOn ? "year_known" : "give_year");
            date.Value = Rules.CountdownDayLabel(day, year.IsOn, lang);
            save.IsEnabled = name.Text.Trim() != "" && day != "";
        }
        name.TextChanged += (_, _) => Update();
        birthday.Toggled += (_, _) => Update();
        year.Toggled += (_, _) => Update();
        Update();
        var first = Edited();

        var panel = new StackPanel { Spacing = 10, Children = { name, date, birthday, year, reminders, remindersNote } };
        if (day == "" && form.Name != "")
            date.Show(true);
        var sheet = sheets.Open(new SheetContent(lang, Texts.T(lang, editing ? "edit_countdown" : "add_countdown"), panel, null, null, other, save)
        {
            First = name,
            Unsaved = () => Edited() != first,
            Fold = () => day != "" && FoldAll([], [date]),
            Enter = () =>
            {
                if (save.IsEnabled)
                    Answer(TaskAnswer.Save);
            }
        }, () => Answer(TaskAnswer.Cancel));
        var given = await answer.Task;
        sheets.Close(sheet);
        return (given, Edited());
    }

    // ── a background event (read-only) ───────────────────────────

    public enum EventAnswer { Close, HideCalendar, CreateTask }

    /// <summary>When, where, how it repeats and its description; below, a new task with its title and time and
    /// hiding its whole calendar.</summary>
    public static async Task<EventAnswer> ShowEventAsync(Sheets sheets, string lang, EventDetail detail)
    {
        var answer = new TaskCompletionSource<EventAnswer>();
        var panel = new StackPanel { Spacing = 10 };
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
        Button Choice(string text, EventAnswer chosen, string? style = null) => SheetButtons.Button(Texts.T(lang, text), () => answer.TrySetResult(chosen), style);
        var sheet = sheets.Open(new SheetContent(lang, detail.Title, panel, null, null,
            Choice("hide_calendar", EventAnswer.HideCalendar), Choice("create_task", EventAnswer.CreateTask, "AccentButtonStyle")),
            () => answer.TrySetResult(EventAnswer.Close));
        var given = await answer.Task;
        sheets.Close(sheet);
        return given;
    }

    static StackPanel Line(string label, string text)
    {
        var line = new StackPanel();
        line.Children.Add(Ui.Text(label, 12, Ui.Tertiary));
        line.Children.Add(Ui.Wrapped(text, 14, Ui.Primary));
        return line;
    }

    // ── settings ─────────────────────────────────────────────────

    public sealed record SettingsForm(string Server, string Token, string Language, bool StartAtLogin,
        string Shortcut);

    /// <param name="taken">The shortcut in the form is refused now.</param>
    /// <param name="tryShortcut">Registers a shortcut; false when Windows refuses it.</param>
    public static async Task<SettingsForm?> SettingsAsync(Sheets sheets, string lang, SettingsForm form, string version,
        bool taken, Func<string, bool> tryShortcut)
    {
        var answer = new TaskCompletionSource<bool>();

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
        // (a shortcut that Windows refuses keeps the panel open)
        void Save()
        {
            var text = shortcut.Text.Trim();
            var key = Hotkey.Parse(text);
            if (text != "" && (key == null || !tryShortcut(key.ToString()!)))
                ShowProblem(key?.ToString() ?? text);
            else
                answer.TrySetResult(true);
        }

        var panel = new StackPanel { Spacing = 12 };
        panel.Children.Add(server);
        panel.Children.Add(security);
        panel.Children.Add(token);
        panel.Children.Add(language);
        panel.Children.Add(login);
        panel.Children.Add(shortcut);
        panel.Children.Add(shortcutProblem);
        panel.Children.Add(Ui.Text(Texts.T(lang, "version", "version", version), 12, Ui.Tertiary));
        SettingsForm Edited() => new(server.Text.Trim(), token.Password.Trim(), languages[Math.Max(0, language.SelectedIndex)],
            login.IsOn, shortcut.Text.Trim());
        var first = Edited();
        var sheet = sheets.Open(new SheetContent(lang, Texts.T(lang, "more_settings"), panel, null, null,
            SheetButtons.Button(Texts.T(lang, "cancel"), () => answer.TrySetResult(false)), SheetButtons.Button(Texts.T(lang, "save"), Save, "AccentButtonStyle"))
        {
            First = server,
            Unsaved = () => Edited() != first,
            Enter = Save
        }, () => answer.TrySetResult(false));
        var saved = await answer.Task;
        sheets.Close(sheet);
        return saved ? Edited() with { Shortcut = Hotkey.Parse(shortcut.Text)?.ToString() ?? "" } : null;
    }
}
