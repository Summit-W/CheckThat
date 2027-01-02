using CheckThat.Core;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;

namespace CheckThat;

/// <summary>A row of a form that unfolds its choices under itself, inside the panel; built only then.</summary>
class Fold : StackPanel
{
    readonly Func<UIElement> build;
    UIElement? body;

    protected Ui.SettingRow Row { get; }

    public Fold(string label, Func<UIElement> build)
    {
        this.build = build;
        Spacing = 6;
        Row = new Ui.SettingRow(label) { Padding = new Thickness(0, 6, 0, 6) };
        Row.Click += (_, _) => Show(!Open);
        Children.Add(Row);
    }

    public bool Open => body != null;

    public string Value
    {
        set => Row.Value = value;
    }

    public bool IsEnabledRow
    {
        set => Row.IsEnabled = value;
    }

    public void Show(bool open)
    {
        if (open == Open)
            return;
        Row.Turned = open;
        if (open)
        {
            Children.Add(body = build());
            Choosers.Reveal(body);
            return;
        }
        Children.Remove(body);
        body = null;
        Row.Focus(FocusState.Programmatic);
    }
}

static class Choosers
{
    /// <summary>Scrolls to what has just unfolded, once it has its place.</summary>
    public static void Reveal(UIElement unfolded) => ((FrameworkElement)unfolded).Loaded += (_, _) => unfolded.StartBringIntoView();

    /// <summary>One of several, ticked where it is now.</summary>
    public static StackPanel Radios(IEnumerable<(string Key, string Text)> choices, string current, Action<string> pick)
    {
        var panel = new StackPanel();
        var group = Guid.NewGuid().ToString();
        foreach (var (key, text) in choices)
        {
            var radio = new RadioButton { Content = Ui.Wrapped(text), GroupName = group, MinHeight = 30, IsChecked = key == current };
            Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(radio, text);
            ((TextBlock)radio.Content).IsTextSelectionEnabled = false;
            radio.Checked += (_, _) => pick(key);
            panel.Children.Add(radio);
        }
        return panel;
    }

    /// <summary>The month to pick a day from.</summary>
    public static CalendarView Days(string lang, string day, Action<string> pick, string from = "")
    {
        var view = new CalendarView
        {
            FirstDayOfWeek = Windows.Globalization.DayOfWeek.Monday,
            Language = Texts.Tag(lang),
            HorizontalAlignment = HorizontalAlignment.Stretch,
            // (a birthday goes far back)
            MinDate = new DateTimeOffset(from != "" ? Rules.ParseDay(from) : new DateTime(1900, 1, 1)),
            MaxDate = new DateTimeOffset(new DateTime(2150, 12, 31))
        };
        // (outside its limits it refuses a day)
        var chosen = day != "" ? new DateTimeOffset(Rules.ParseDay(day)) : DateTimeOffset.Now;
        var shown = chosen < view.MinDate ? view.MinDate : chosen > view.MaxDate ? view.MaxDate : chosen;
        if (day != "" && shown == chosen)
            view.SelectedDates.Add(shown);
        view.SetDisplayDate(shown);
        // (a click on the chosen day takes it out of the selection: it stays chosen)
        view.SelectedDatesChanged += (_, e) => pick(e.AddedDates.Count > 0 ? Rules.IsoDay(e.AddedDates[0].Date) : day);
        return view;
    }

    /// <summary>The common times, and another one to type.</summary>
    public static StackPanel Times(string lang, int minutes, Action<int> pick)
    {
        var panel = new StackPanel { Spacing = 8 };
        var common = new VariableSizedWrapGrid { Orientation = Orientation.Horizontal, ItemWidth = 64, ItemHeight = 38 };
        foreach (var value in Rules.CommonTimes)
        {
            var button = new Button { Content = Rules.ClockText(value), Width = 58, Padding = new Thickness(0, 5, 0, 6) };
            if (value == minutes)
                button.Style = (Style)Application.Current.Resources["AccentButtonStyle"];
            button.Click += (_, _) => pick(value);
            common.Children.Add(button);
        }
        panel.Children.Add(common);
        var other = new Grid { ColumnSpacing = 8 };
        other.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        other.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        var field = new TextBox
        {
            PlaceholderText = Texts.T(lang, "other_time") + "…",
            Text = minutes >= 0 && !Rules.CommonTimes.Contains(minutes) ? Rules.ClockText(minutes) : ""
        };
        var ok = new Button { Content = Texts.T(lang, "ok"), IsEnabled = Rules.ParseClock(field.Text) >= 0 };
        void Confirm()
        {
            var picked = Rules.ParseClock(field.Text);
            if (picked >= 0)
                pick(picked);
        }
        field.TextChanged += (_, _) => ok.IsEnabled = Rules.ParseClock(field.Text) >= 0;
        field.KeyDown += (_, e) =>
        {
            if (e.Key != Windows.System.VirtualKey.Enter)
                return;
            e.Handled = true;
            Confirm();
        };
        ok.Click += (_, _) => Confirm();
        Grid.SetColumn(ok, 1);
        other.Children.Add(field);
        other.Children.Add(ok);
        panel.Children.Add(other);
        return panel;
    }
}

/// <summary>
/// A day and a time (the start or the end): each a button that unfolds its choices under the row. All day
/// (minutes -1) shows no time.
/// </summary>
sealed class MomentChooser : StackPanel
{
    readonly string lang;
    readonly string label;
    readonly Rules rules;
    readonly Button date = new();
    readonly Button time = new();
    UIElement? body;
    Button? opened;
    string day = "";
    int minutes = -1;

    public event Action<string>? DayPicked;
    public event Action<int>? MinutesPicked;
    public event Action? Removed;

    /// <param name="removable">With ✕ that takes the whole moment away (the end).</param>
    public MomentChooser(Rules rules, string lang, string label, bool removable)
    {
        this.rules = rules;
        this.lang = lang;
        this.label = label;
        Spacing = 6;
        var row = new Grid { ColumnSpacing = 6 };
        for (var i = 0; i < 4; i++)
            row.ColumnDefinitions.Add(new ColumnDefinition { Width = i == 0 ? new GridLength(1, GridUnitType.Star) : GridLength.Auto });
        row.Children.Add(Ui.Text(label));
        var parts = new List<Button> { date, time };
        if (removable)
        {
            var remove = Ui.IconButton(Ui.Icon(Ui.GlyphClose, 12), Texts.T(lang, "remove_end"));
            remove.Click += (_, _) => Removed?.Invoke();
            parts.Add(remove);
        }
        for (var i = 0; i < parts.Count; i++)
        {
            Grid.SetColumn(parts[i], i + 1);
            row.Children.Add(parts[i]);
        }
        Children.Add(row);
        date.Click += (_, _) => Toggle(date, () => Choosers.Days(lang, day, picked => Pick(() => DayPicked?.Invoke(picked))));
        time.Click += (_, _) => Toggle(time, () => Choosers.Times(lang, minutes, picked => Pick(() => MinutesPicked?.Invoke(picked))));
    }

    public bool Open => body != null;

    void Toggle(Button from, Func<UIElement> build)
    {
        var same = ReferenceEquals(opened, from);
        Close();
        if (same)
            return;
        opened = from;
        Children.Add(body = build());
        Choosers.Reveal(body);
    }

    void Pick(Action change)
    {
        Close();
        change();
    }

    /// <summary>Folds the choices away.</summary>
    public void Close()
    {
        if (body == null)
            return;
        Children.Remove(body);
        body = null;
        opened!.Focus(FocusState.Programmatic);
        opened = null;
    }

    public void Show(string day, int minutes)
    {
        (this.day, this.minutes) = (day, minutes);
        if (minutes < 0 && ReferenceEquals(opened, time))
            Close();
        void Say(Button button, string text)
        {
            button.Content = text;
            Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(button, label + ": " + text);
        }
        Say(date, day != "" ? rules.DayLabel(day, DateTimeOffset.Now, lang) : Texts.T(lang, "no_date"));
        Say(time, minutes >= 0 ? Rules.ClockText(minutes) : "");
        time.Visibility = minutes >= 0 ? Visibility.Visible : Visibility.Collapsed;
    }
}

/// <summary>
/// How an item repeats and until when, shown in place of the task's form in the same panel:
/// nothing changes until OK.
/// </summary>
sealed class RepeatPage : StackPanel
{
    static readonly string[] Choices = ["never", "DAILY", "WEEKLY", "MONTHLY", "YEARLY", "custom"];
    static readonly string[] Units = ["DAILY", "WEEKLY", "MONTHLY", "YEARLY"];
    static readonly string[] Ends = ["never", "until", "count"];

    readonly Rules rules;
    readonly string lang;
    readonly string day;
    readonly List<RadioButton> choices = [];
    readonly Grid every = new() { ColumnSpacing = 8 };
    readonly TextBlock before = Ui.Text("");
    readonly Button unit = new() { HorizontalAlignment = HorizontalAlignment.Stretch };
    StackPanel? units;
    readonly Grid week = new() { ColumnSpacing = 4 };
    readonly List<ToggleButton> weekdays = [];
    readonly Fold end;
    readonly Fold until;
    readonly NumberBox count;
    RepeatForm panel;
    bool quiet;

    public RepeatPage(Rules rules, string lang, string? rrule, string day)
    {
        this.rules = rules;
        this.lang = lang;
        this.day = day;
        panel = rules.RepeatPanel(rrule, day);
        Spacing = 8;

        var radios = new StackPanel();
        foreach (var choice in Choices)
        {
            var radio = new RadioButton { Content = Texts.T(lang, "repeat_" + choice), GroupName = "repeat", MinHeight = 30 };
            radio.Checked += (_, _) => Change(panel with { Choice = choice });
            choices.Add(radio);
            radios.Children.Add(radio);
        }
        Children.Add(radios);

        // 'Každý 2. týden' of a custom repeat
        for (var i = 0; i < 4; i++)
            every.ColumnDefinitions.Add(new ColumnDefinition { Width = i == 3 ? new GridLength(1, GridUnitType.Star) : GridLength.Auto });
        var interval = Number(Texts.T(lang, "repeat_custom"), panel.Interval);
        interval.ValueChanged += (_, e) =>
        {
            if (!double.IsNaN(e.NewValue))
                Change(panel with { Interval = (int)e.NewValue, Kept = "" });
        };
        var after = Ui.Text(Texts.T(lang, "after_interval"));
        unit.Click += (_, _) =>
        {
            if (units != null)
            {
                CloseUnits();
                return;
            }
            units = Choosers.Radios(Units.Select(freq => (freq, Texts.T(lang, "unit_" + freq, null, panel.Interval))), panel.Freq, freq =>
            {
                CloseUnits();
                Change(panel with { Freq = freq, Kept = "" });
            });
            Children.Insert(Children.IndexOf(every) + 1, units);
            Choosers.Reveal(units);
        };
        Grid.SetColumn(interval, 1);
        Grid.SetColumn(after, 2);
        Grid.SetColumn(unit, 3);
        every.Children.Add(before);
        every.Children.Add(interval);
        every.Children.Add(after);
        every.Children.Add(unit);
        Children.Add(every);

        var names = Texts.List(lang, "weekdays");
        var longNames = Texts.List(lang, "weekdays_long");
        for (var i = 0; i < 7; i++)
        {
            var weekday = i;
            week.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            var button = new ToggleButton
            {
                Content = names[i],
                Padding = new Thickness(0, 6, 0, 6),
                HorizontalAlignment = HorizontalAlignment.Stretch,
                FontSize = 12
            };
            Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(button, longNames[i]);
            button.Click += (_, _) => Change(Rules.PanelWithWeekday(panel, weekday));
            Grid.SetColumn(button, i);
            weekdays.Add(button);
            week.Children.Add(button);
        }
        Children.Add(week);

        end = new Fold(Texts.T(lang, "repeat_end"), () => Choosers.Radios(Ends.Select(kind => (kind, Texts.T(lang, "repeat_" + kind))), End, kind =>
        {
            end!.Show(false);
            Change(panel with
            {
                Until = kind != "until" ? "" : panel.Until != "" ? panel.Until : day,
                Count = kind != "count" ? 0 : panel.Count > 0 ? panel.Count : 10
            });
        }));
        Children.Add(end);
        until = new Fold(Texts.T(lang, "repeat_until"), () => Choosers.Days(lang, panel.Until, picked =>
        {
            until!.Show(false);
            Change(panel with { Until = picked, Count = 0 });
        }, from: day));
        Children.Add(until);
        count = Number(Texts.T(lang, "repeat_count"), Math.Max(1, panel.Count));
        count.ValueChanged += (_, e) =>
        {
            if (!quiet && !double.IsNaN(e.NewValue))
                Change(panel with { Count = (int)e.NewValue });
        };
        Children.Add(count);
        Show();
    }

    static NumberBox Number(string name, int value)
    {
        var box = new NumberBox
        {
            Minimum = 1,
            Maximum = 999,
            Value = value,
            SpinButtonPlacementMode = NumberBoxSpinButtonPlacementMode.Compact,
            MinWidth = 72
        };
        Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(box, name);
        return box;
    }

    public string Rule => rules.PanelRule(panel, day);

    /// <summary>The choice it opens with.</summary>
    public Control Chosen => choices[Math.Max(0, Array.IndexOf(Choices, panel.Choice))];

    string End => panel.Count > 0 ? "count" : panel.Until != "" ? "until" : "never";

    void CloseUnits()
    {
        if (units == null)
            return;
        Children.Remove(units);
        units = null;
        unit.Focus(FocusState.Programmatic);
    }

    /// <summary>Folds away what is unfolded; true when something was.</summary>
    public bool FoldAll()
    {
        var open = units != null || end.Open || until.Open;
        CloseUnits();
        end.Show(false);
        until.Show(false);
        return open;
    }

    void Change(RepeatForm next)
    {
        if (quiet)
            return;
        panel = next;
        Show();
    }

    void Show()
    {
        quiet = true;
        static Visibility When(bool shown) => shown ? Visibility.Visible : Visibility.Collapsed;
        var own = panel.Choice == "custom";
        choices[Math.Max(0, Array.IndexOf(Choices, panel.Choice))].IsChecked = true;
        every.Visibility = When(own);
        before.Text = Texts.T(lang, "every_" + panel.Freq, null, panel.Interval);
        unit.Content = Texts.T(lang, "unit_" + panel.Freq, null, panel.Interval);
        if (units != null && !own)
            CloseUnits();
        week.Visibility = When(panel.Choice == "WEEKLY" || (own && panel.Kept == "" && panel.Freq == "WEEKLY"));
        for (var i = 0; i < 7; i++)
            weekdays[i].IsChecked = panel.Weekdays.Contains(i);
        end.Visibility = When(panel.Choice != "never");
        var kind = End;
        end.Value = Texts.T(lang, "repeat_" + kind);
        until.Visibility = When(panel.Choice != "never" && kind == "until");
        if (panel.Until != "")
            until.Value = rules.DayLabel(panel.Until, DateTimeOffset.Now, lang);
        count.Visibility = When(panel.Choice != "never" && kind == "count");
        if (panel.Count > 0)
            count.Value = panel.Count;
        quiet = false;
    }
}
