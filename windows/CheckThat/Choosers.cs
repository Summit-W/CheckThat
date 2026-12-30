using CheckThat.Core;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;

namespace CheckThat;

/// <summary>
/// A day and a time (the start or the end): the system's calendar, the common times, or
/// another time from the system's time picker. All day (minutes -1) shows no time.
/// </summary>
sealed class MomentChooser : StackPanel
{
    readonly CalendarDatePicker date;
    readonly ComboBox times = new() { MinWidth = 104 };
    readonly TimePicker picker = new() { ClockIdentifier = "24HourClock", MinuteIncrement = 5, Visibility = Visibility.Collapsed };
    readonly List<int> values = [.. Rules.CommonTimes, -2];  // -2: another time
    string day = "";
    int minutes = -1;
    bool quiet;

    /// <summary>Picked by hand; "" when the date was taken away.</summary>
    public event Action<string>? DayPicked;
    public event Action<int>? MinutesPicked;
    public event Action? Removed;

    /// <param name="removable">With ✕ that takes the whole moment away (the end).</param>
    public MomentChooser(string lang, string label, bool removable)
    {
        Spacing = 6;
        date = new CalendarDatePicker
        {
            PlaceholderText = Texts.T(lang, "no_date"),
            FirstDayOfWeek = Windows.Globalization.DayOfWeek.Monday,
            Language = Texts.Tag(lang),
            HorizontalAlignment = HorizontalAlignment.Stretch
        };
        foreach (var value in values)
            times.Items.Add(value == -2 ? Texts.T(lang, "other_time") + "…" : Rules.ClockText(value));
        foreach (var control in new Control[] { date, times, picker })
            Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(control, label);

        var heading = new Grid();
        heading.Children.Add(Ui.Text(label));
        if (removable)
        {
            var remove = Ui.IconButton(Ui.Icon(Ui.GlyphClose, 12), Texts.T(lang, "remove_end"));
            remove.HorizontalAlignment = HorizontalAlignment.Right;
            remove.Width = remove.Height = 24;
            remove.Click += (_, _) => Removed?.Invoke();
            heading.Children.Add(remove);
        }
        var row = new Grid { ColumnSpacing = 8 };
        row.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        row.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        row.Children.Add(date);
        Grid.SetColumn(times, 1);
        row.Children.Add(times);
        Children.Add(heading);
        Children.Add(row);
        Children.Add(picker);

        // (what is shown from code raises the events too: only a change counts)
        date.DateChanged += (_, _) =>
        {
            var picked = date.Date is { } d ? Rules.IsoDay(d.Date) : "";
            if (!quiet && picked != day)
                DayPicked?.Invoke(picked);
        };
        times.SelectionChanged += (_, _) =>
        {
            if (quiet || times.SelectedIndex < 0)
                return;
            var picked = values[times.SelectedIndex];
            picker.Visibility = picked == -2 ? Visibility.Visible : Visibility.Collapsed;
            if (picked == -2)
                picker.SelectedTime = TimeSpan.FromMinutes(Math.Max(0, minutes));
            else if (picked != minutes)
                MinutesPicked?.Invoke(picked);
        };
        picker.SelectedTimeChanged += (_, _) =>
        {
            if (!quiet && picker.SelectedTime is { } time && (int)time.TotalMinutes != minutes)
                MinutesPicked?.Invoke((int)time.TotalMinutes);
        };
    }

    public void Show(string day, int minutes)
    {
        this.day = day;
        this.minutes = minutes;
        quiet = true;
        date.Date = day != "" ? new DateTimeOffset(Rules.ParseDay(day)) : null;
        times.Visibility = minutes >= 0 ? Visibility.Visible : Visibility.Collapsed;
        if (minutes < 0)
        {
            picker.Visibility = Visibility.Collapsed;
        }
        else
        {
            var index = values.IndexOf(minutes);
            // (another time stays open while it is being picked)
            var other = index < 0 || picker.Visibility == Visibility.Visible;
            times.SelectedIndex = other ? values.Count - 1 : index;
            picker.Visibility = other ? Visibility.Visible : Visibility.Collapsed;
            if (other)
                picker.SelectedTime = TimeSpan.FromMinutes(minutes);
        }
        quiet = false;
    }
}

/// <summary>The reminder: the choices for a timed item or for a whole day (Rules.ReminderChoices).</summary>
sealed class ReminderChooser : ComboBox
{
    readonly string lang;
    List<string> keys = [];
    bool quiet;

    public event Action<string>? Picked;

    public ReminderChooser(string lang)
    {
        this.lang = lang;
        Header = Texts.T(lang, "reminder");
        HorizontalAlignment = HorizontalAlignment.Stretch;
        SelectionChanged += (_, _) =>
        {
            if (!quiet && SelectedIndex >= 0 && SelectedIndex < keys.Count)
                Picked?.Invoke(keys[SelectedIndex]);
        };
    }

    public void Show(ItemForm form, ItemForm first)
    {
        quiet = true;
        var choices = Rules.ReminderChoices(form, first);
        if (!choices.SequenceEqual(keys))
        {
            keys = choices;
            Items.Clear();
            foreach (var key in keys)
                Items.Add(Rules.ReminderLabel(key, lang));
        }
        IsEnabled = form.Day != "";
        PlaceholderText = Texts.T(lang, "needs_date");
        SelectedIndex = form.Day != "" ? Math.Max(0, keys.IndexOf(form.Reminder)) : -1;
        quiet = false;
    }
}

/// <summary>
/// How an item repeats and until when, shown in place of the task's form in the same window:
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
    readonly ComboBox unit = new() { HorizontalAlignment = HorizontalAlignment.Stretch };
    readonly Grid week = new() { ColumnSpacing = 4 };
    readonly List<ToggleButton> weekdays = [];
    readonly ComboBox end;
    readonly CalendarDatePicker until;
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
        MinWidth = 260;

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
        unit.SelectionChanged += (_, _) =>
        {
            if (!quiet && unit.SelectedIndex >= 0)
                Change(panel with { Freq = Units[unit.SelectedIndex], Kept = "" });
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

        end = new ComboBox { Header = Texts.T(lang, "repeat_end"), HorizontalAlignment = HorizontalAlignment.Stretch };
        foreach (var kind in Ends)
            end.Items.Add(Texts.T(lang, "repeat_" + kind));
        end.SelectionChanged += (_, _) =>
        {
            if (quiet || end.SelectedIndex < 0)
                return;
            var kind = Ends[end.SelectedIndex];
            Change(panel with
            {
                Until = kind != "until" ? "" : panel.Until != "" ? panel.Until : day,
                Count = kind != "count" ? 0 : panel.Count > 0 ? panel.Count : 10
            });
        };
        Children.Add(end);
        until = new CalendarDatePicker
        {
            FirstDayOfWeek = Windows.Globalization.DayOfWeek.Monday,
            Language = Texts.Tag(lang),
            HorizontalAlignment = HorizontalAlignment.Stretch,
            MinDate = new DateTimeOffset(Rules.ParseDay(day))
        };
        Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(until, Texts.T(lang, "repeat_until"));
        until.DateChanged += (_, _) =>
        {
            if (!quiet && until.Date is { } date && Rules.IsoDay(date.Date) != panel.Until)
                Change(panel with { Until = Rules.IsoDay(date.Date), Count = 0 });
        };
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

    public void FocusChoice() => choices[Math.Max(0, Array.IndexOf(Choices, panel.Choice))].Focus(FocusState.Programmatic);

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
        var unitTexts = Units.Select(freq => Texts.T(lang, "unit_" + freq, null, panel.Interval)).ToList();
        if (!unitTexts.SequenceEqual(unit.Items.Cast<string>()))
        {
            unit.Items.Clear();
            foreach (var text in unitTexts)
                unit.Items.Add(text);
        }
        unit.SelectedIndex = Array.IndexOf(Units, panel.Freq);
        week.Visibility = When(panel.Choice == "WEEKLY" || (own && panel.Kept == "" && panel.Freq == "WEEKLY"));
        for (var i = 0; i < 7; i++)
            weekdays[i].IsChecked = panel.Weekdays.Contains(i);
        end.Visibility = When(panel.Choice != "never");
        var kind = panel.Count > 0 ? "count" : panel.Until != "" ? "until" : "never";
        end.SelectedIndex = Array.IndexOf(Ends, kind);
        until.Visibility = When(panel.Choice != "never" && kind == "until");
        if (panel.Until != "")
            until.Date = new DateTimeOffset(Rules.ParseDay(panel.Until));
        count.Visibility = When(panel.Choice != "never" && kind == "count");
        if (panel.Count > 0)
            count.Value = panel.Count;
        quiet = false;
    }
}
