using CheckThat.Core;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Windows.System;

namespace CheckThat;

/// <summary>
/// The add field, as in TickTick: type a title with a day and time in it; what was recognized
/// shows in the field in the accent colour. Enter adds the item, Esc drops it, the calendar
/// icon opens the whole form with the text typed so far. On the countdowns page the same
/// field takes a name and opens the form of a countdown.
/// </summary>
sealed class QuickAdd : StackPanel
{
    readonly Rules rules;
    readonly string lang;
    readonly bool countdowns;
    string day;
    readonly TextBox field;
    readonly TextBlock recognized;
    readonly Button calendar;
    readonly TextBlock hint;
    readonly StackPanel extras;

    /// <summary>A new task's fields (tasks), or the name for a countdown's form (countdowns).</summary>
    public event Action<System.Text.Json.Nodes.JsonObject>? Submitted;
    public event Action<string>? CountdownRequested;
    /// <summary>The whole form of a new task, with the text typed so far.</summary>
    public event Action<string>? FormRequested;
    /// <summary>An item added.</summary>
    public event Action? Done;
    /// <summary>Esc on an empty field.</summary>
    public event Action? Escaped;

    /// <param name="day">The open day of the calendar, which a text without a day belongs to.</param>
    public QuickAdd(Rules rules, string lang, bool countdowns, string day = "")
    {
        this.rules = rules;
        this.lang = lang;
        this.countdowns = countdowns;
        this.day = day;
        Spacing = 4;

        field = new TextBox
        {
            MaxLength = 500,
            CornerRadius = Ui.FieldCorner,
            HorizontalAlignment = HorizontalAlignment.Stretch,
            VerticalAlignment = VerticalAlignment.Center
        };
        NameField();
        field.KeyDown += OnKey;
        field.TextChanged += (_, _) =>
        {
            ShowRecognized();
            UpdateHint();
        };
        field.GotFocus += (_, _) => UpdateHint();
        field.LostFocus += (_, _) => UpdateHint();

        recognized = Ui.Text("", 13, Ui.Accent);
        recognized.Visibility = Visibility.Collapsed;
        recognized.MaxWidth = 150;
        calendar = Ui.IconButton(Ui.GlyphCalendar, Texts.T(lang, countdowns ? "pick_date" : "add_task"));
        calendar.Width = 30;
        calendar.Height = 26;
        calendar.Click += (_, _) => (countdowns ? CountdownRequested : FormRequested)?.Invoke(field.Text.Trim());

        // What was recognized and the calendar icon sit inside the field, on the right
        extras = new StackPanel
        {
            Orientation = Orientation.Horizontal,
            Spacing = 4,
            HorizontalAlignment = HorizontalAlignment.Right,
            VerticalAlignment = VerticalAlignment.Center,
            Margin = new Thickness(0, 0, 4, 0)
        };
        extras.Children.Add(recognized);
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

    public Control Input => this.field;

    void NameField()
    {
        field.PlaceholderText = day != "" ? Rules.AddOnText(day, lang) : Texts.T(lang, countdowns ? "add_countdown_placeholder" : "add_placeholder");
        Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(field, field.PlaceholderText);
    }

    /// <summary>Another open day: what is typed stays and goes with it.</summary>
    public void ShowDay(string other)
    {
        day = other;
        NameField();
        ShowRecognized();
    }

    public void Focus() => field.Focus(FocusState.Programmatic);

    public void Reset() => field.Text = "";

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
            if (field.Text != "")
                Reset();
            else
                Escaped?.Invoke();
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
        var now = DateTimeOffset.Now;
        var fields = rules.NewFields(rules.NewForm(field.Text, day, now, lang), null, now, lang);
        Reset();
        Submitted?.Invoke(fields);
        Done?.Invoke();
    }

    void ShowRecognized()
    {
        if (countdowns)
            return;
        var text = rules.RecognizedLabel(field.Text, DateTimeOffset.Now, lang, day);
        recognized.Text = text;
        recognized.Visibility = text != "" ? Visibility.Visible : Visibility.Collapsed;
        ((FontIcon)calendar.Content).Foreground = text != "" ? Ui.Accent : Ui.Secondary;
    }
}
