using CheckThat.Core;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace CheckThat;

/// <summary>
/// The time of day, as in the Plasma widget: no time, the common times, or another
/// time from the system's time picker.
/// </summary>
sealed class TimeChooser : StackPanel
{
    readonly ComboBox list = new() { HorizontalAlignment = HorizontalAlignment.Stretch };
    readonly TimePicker picker = new() { ClockIdentifier = "24HourClock", MinuteIncrement = 5, Visibility = Visibility.Collapsed };
    readonly List<int> values = [-1, .. Rules.CommonTimes, -2];  // -2: another time
    bool quiet;

    public event Action? Changed;

    public TimeChooser(string lang, string header)
    {
        Spacing = 6;
        list.Header = header;
        foreach (var minutes in values)
            list.Items.Add(minutes == -1 ? Texts.T(lang, "no_time")
                : minutes == -2 ? Texts.T(lang, "other_time") + "…" : Rules.ClockText(minutes));
        list.SelectionChanged += (_, _) =>
        {
            if (quiet)
                return;
            var picked = list.SelectedIndex >= 0 ? values[list.SelectedIndex] : -1;
            picker.Visibility = picked == -2 ? Visibility.Visible : Visibility.Collapsed;
            if (picked == -2 && picker.SelectedTime == null)
                picker.SelectedTime = TimeSpan.FromHours(12);
            Changed?.Invoke();
        };
        picker.SelectedTimeChanged += (_, _) =>
        {
            if (!quiet)
                Changed?.Invoke();
        };
        Children.Add(list);
        Children.Add(picker);
    }

    public bool Enabled
    {
        set
        {
            list.IsEnabled = value;
            picker.IsEnabled = value;
        }
    }

    /// <summary>Minutes after midnight, or -1 for no time.</summary>
    public int Minutes
    {
        get
        {
            var picked = list.SelectedIndex >= 0 ? values[list.SelectedIndex] : -1;
            if (picked != -2)
                return picked;
            var time = picker.SelectedTime ?? TimeSpan.FromHours(12);
            return (int)time.TotalMinutes;
        }
        set
        {
            quiet = true;
            var index = values.IndexOf(value);
            if (value >= 0 && index < 0)
            {
                list.SelectedIndex = values.Count - 1;
                picker.SelectedTime = TimeSpan.FromMinutes(value);
                picker.Visibility = Visibility.Visible;
            }
            else
            {
                list.SelectedIndex = Math.Max(0, index);
                picker.Visibility = Visibility.Collapsed;
            }
            quiet = false;
        }
    }
}

/// <summary>The reminder: the choices for a timed item or for a whole day (Rules.ReminderOptions).</summary>
sealed class ReminderChooser : ComboBox
{
    readonly string lang;
    List<string> keys = [];
    bool quiet;

    public event Action? Changed;

    public ReminderChooser(string lang)
    {
        this.lang = lang;
        Header = Texts.T(lang, "reminder");
        HorizontalAlignment = HorizontalAlignment.Stretch;
        SelectionChanged += (_, _) =>
        {
            if (!quiet)
                Changed?.Invoke();
        };
    }

    public string Key => SelectedIndex >= 0 && SelectedIndex < keys.Count ? keys[SelectedIndex] : "none";

    /// <summary>Fills the choices for an item with or without a time and picks the key;
    /// <paramref name="other"/> offers the item's own reminder from TickTick too.</summary>
    public void Show(bool hasDay, bool hasTime, string key, bool other = false)
    {
        quiet = true;
        Items.Clear();
        keys = Rules.ReminderOptions(hasTime);
        if (other)
            keys.Add("other");  // one from TickTick the menu can't show: kept as it is
        foreach (var k in keys)
            Items.Add(Rules.ReminderLabel(k, lang));
        IsEnabled = hasDay;
        PlaceholderText = hasDay ? "" : Texts.T(lang, "reminder_needs_date");
        SelectedIndex = hasDay ? Math.Max(0, keys.IndexOf(key)) : -1;
        quiet = false;
    }
}
