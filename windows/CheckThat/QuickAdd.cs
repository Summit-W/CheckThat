using CheckThat.Core;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Input;
using Windows.System;

namespace CheckThat;

/// <summary>
/// The add field, as in TickTick: type a title, the calendar icon opens the day, time and
/// reminder; what was picked shows in the field in the accent colour. Enter adds the item,
/// Esc drops it. On the countdowns page the same field takes a name and opens the
/// countdown window.
/// </summary>
sealed class QuickAdd : StackPanel
{
    readonly Rules rules;
    readonly string lang;
    readonly bool countdowns;
    readonly TextBox field;
    readonly TextBlock picked;
    readonly FontIcon bell;
    readonly Button calendar;
    readonly TextBlock hint;
    readonly StackPanel extras;

    string day = "";        // "2026-11-27", or "" for no date
    int minutes = -1;       // time of day in minutes, or -1 for none
    string reminder = "none";

    /// <summary>A new task's fields (tasks), or the name for the countdown window (countdowns).</summary>
    public event Action<System.Text.Json.Nodes.JsonObject>? Submitted;
    public event Action<string>? CountdownRequested;
    /// <summary>An item added, or Esc on an empty field.</summary>
    public event Action? Done;

    public QuickAdd(Rules rules, string lang, bool countdowns)
    {
        this.rules = rules;
        this.lang = lang;
        this.countdowns = countdowns;
        Spacing = 4;

        field = new TextBox
        {
            PlaceholderText = Texts.T(lang, countdowns ? "add_countdown_placeholder" : "add_placeholder"),
            MaxLength = 500,
            HorizontalAlignment = HorizontalAlignment.Stretch,
            VerticalAlignment = VerticalAlignment.Center
        };
        Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(field, field.PlaceholderText);
        field.KeyDown += OnKey;
        field.TextChanged += (_, _) => UpdateHint();
        field.GotFocus += (_, _) => UpdateHint();
        field.LostFocus += (_, _) => UpdateHint();

        picked = Ui.Text("", 13, Ui.Accent);
        picked.Visibility = Visibility.Collapsed;
        picked.Tapped += (_, _) => OpenPicker();
        bell = Ui.Icon(Ui.GlyphBell, 13, Ui.Accent);
        bell.Visibility = Visibility.Collapsed;
        calendar = Ui.IconButton(Ui.GlyphCalendar, Texts.T(lang, countdowns ? "pick_date" : "date"));
        calendar.Width = 30;
        calendar.Height = 26;
        calendar.Click += (_, _) => OpenPicker();

        // What was picked and the calendar icon sit inside the field, on the right
        extras = new StackPanel
        {
            Orientation = Orientation.Horizontal,
            Spacing = 4,
            HorizontalAlignment = HorizontalAlignment.Right,
            VerticalAlignment = VerticalAlignment.Center,
            Margin = new Thickness(0, 0, 4, 0)
        };
        extras.Children.Add(picked);
        extras.Children.Add(bell);
        extras.Children.Add(calendar);
        extras.SizeChanged += (_, _) => field.Padding = new Thickness(10, 5, extras.ActualWidth + 8, 6);

        var box = new Grid();
        box.Children.Add(field);
        box.Children.Add(extras);
        Children.Add(box);

        hint = Ui.Text(Texts.T(lang, countdowns ? "countdown_hint" : "add_hint"), 12, Ui.Tertiary);
        hint.HorizontalAlignment = HorizontalAlignment.Right;
        hint.Visibility = Visibility.Collapsed;
        Children.Add(hint);
    }

    public void Focus() => field.Focus(FocusState.Programmatic);

    public void Reset()
    {
        field.Text = "";
        day = "";
        minutes = -1;
        reminder = "none";
        ShowPicked();
    }

    void UpdateHint() =>
        hint.Visibility = field.FocusState != FocusState.Unfocused && field.Text.Trim() != "" ? Visibility.Visible : Visibility.Collapsed;

    void OnKey(object sender, KeyRoutedEventArgs e)
    {
        if (e.Key == VirtualKey.Enter)
        {
            e.Handled = true;
            Submit();
        }
        else if (e.Key == VirtualKey.Escape)
        {
            e.Handled = true;
            if (field.Text != "" || day != "")
                Reset();
            else
                Done?.Invoke();
        }
    }

    void Submit()
    {
        if (countdowns)
        {
            CountdownRequested?.Invoke(field.Text.Trim());
            return;
        }
        if (field.Text.Trim() == "")
            return;
        var fields = rules.BuildFields(field.Text, day, minutes, reminder);
        Reset();
        Submitted?.Invoke(fields);
        Done?.Invoke();
    }

    void ShowPicked()
    {
        var text = rules.PickedLabel(day, minutes, DateTimeOffset.Now, lang);
        picked.Text = text;
        picked.Visibility = text != "" ? Visibility.Visible : Visibility.Collapsed;
        bell.Visibility = reminder != "none" ? Visibility.Visible : Visibility.Collapsed;
        ((FontIcon)calendar.Content).Foreground = day != "" ? Ui.Accent : Ui.Secondary;
    }

    // ── the date window ──────────────────────────────────────────

    void OpenPicker()
    {
        if (countdowns)
        {
            CountdownRequested?.Invoke(field.Text.Trim());
            return;
        }
        var draftDay = day;
        var draftMinutes = minutes;
        var showing = false;  // (selecting a date in code raises the calendar's event too)

        var panel = new StackPanel { Spacing = 10, Width = 300 };
        var quick = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 4 };
        var calendarView = new CalendarView
        {
            SelectionMode = CalendarViewSelectionMode.Single,
            FirstDayOfWeek = Windows.Globalization.DayOfWeek.Monday,
            Language = Texts.Tag(lang),
            HorizontalAlignment = HorizontalAlignment.Stretch
        };
        var time = new TimeChooser(lang, Texts.T(lang, "time"));
        var reminders = new ReminderChooser(lang);

        void ShowDraft()
        {
            showing = true;
            calendarView.SelectedDates.Clear();
            if (draftDay != "")
            {
                var date = Rules.ParseDay(draftDay);
                calendarView.SelectedDates.Add(new DateTimeOffset(date));
                calendarView.SetDisplayDate(new DateTimeOffset(date));
            }
            showing = false;
            reminders.Show(draftDay != "", draftMinutes >= 0, Rules.ValidReminder(reminders.Key, draftMinutes >= 0) ? reminders.Key : "none");
        }

        foreach (var option in rules.QuickDays(DateTimeOffset.Now))
        {
            var button = new Button { Content = Texts.T(lang, option.Key), Padding = new Thickness(8, 4, 8, 4), FontSize = 12 };
            button.Click += (_, _) =>
            {
                draftDay = option.Day;
                if (draftDay == "")
                {
                    draftMinutes = -1;
                    time.Minutes = -1;
                }
                ShowDraft();
            };
            quick.Children.Add(button);
        }
        calendarView.SelectedDatesChanged += (_, args) =>
        {
            if (!showing && args.AddedDates.Count > 0)
            {
                draftDay = Rules.IsoDay(args.AddedDates[0].Date);
                ShowDraft();
            }
        };
        time.Minutes = draftMinutes;
        time.Changed += () =>
        {
            draftMinutes = time.Minutes;
            // A time without a day: the next time it comes, today or tomorrow
            if (draftMinutes >= 0 && draftDay == "")
                draftDay = rules.DayForClock(draftMinutes, DateTimeOffset.Now);
            ShowDraft();
        };
        reminders.Show(draftDay != "", draftMinutes >= 0, reminder);

        var flyout = new Flyout { Placement = FlyoutPlacementMode.BottomEdgeAlignedRight };
        var ok = new Button { Content = Texts.T(lang, "ok"), Style = (Style)Application.Current.Resources["AccentButtonStyle"], MinWidth = 80 };
        var cancel = new Button { Content = Texts.T(lang, "cancel"), MinWidth = 80 };
        ok.Click += (_, _) =>
        {
            day = draftDay;
            minutes = draftDay == "" ? -1 : draftMinutes;
            reminder = day == "" ? "none" : reminders.Key;
            ShowPicked();
            flyout.Hide();
        };
        cancel.Click += (_, _) => flyout.Hide();
        var buttons = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 8, HorizontalAlignment = HorizontalAlignment.Right };
        buttons.Children.Add(cancel);
        buttons.Children.Add(ok);

        panel.Children.Add(quick);
        panel.Children.Add(calendarView);
        panel.Children.Add(time);
        panel.Children.Add(reminders);
        panel.Children.Add(buttons);
        flyout.Content = new ScrollViewer { Content = panel, MaxHeight = 460, VerticalScrollBarVisibility = ScrollBarVisibility.Auto };
        flyout.Closed += (_, _) => field.Focus(FocusState.Programmatic);
        ShowDraft();
        flyout.ShowAt(calendar);
    }
}
