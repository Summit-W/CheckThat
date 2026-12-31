using CheckThat.Core;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Shapes;
using Windows.System;

namespace CheckThat;

/// <summary>
/// The month in the Calendar tab: the days with the titles of what is on them, longer items as bars across days;
/// where titles don't fit, up to three dots under the number. The rules are WeekBars and FitWeek, the same as in the
/// app. The wheel and Page Up / Page Down change the month, the arrow keys walk the days and Enter opens one.
/// </summary>
sealed class MonthView : Grid
{
    const double Circle = 24, Chip = 15, ChipGap = 2, ChipsTop = Circle + 6;

    readonly Store store;
    readonly Rules rules;
    readonly string lang;
    readonly Action<string> open;
    readonly Button title;
    readonly Button previous;
    readonly Button next;
    readonly Grid area = new();  // two months in it while one takes the other's place
    Grid weeks = new();
    int drawn;
    Button? cursorDay;
    string today, cursor;  // the cursor: the day the keyboard is on
    int year, month;
    int turned;
    string signature = "";

    /// <param name="calendars">Opens the background calendars.</param>
    public MonthView(Store store, Rules rules, Action<string> open, Action calendars)
    {
        this.store = store;
        this.rules = rules;
        this.open = open;
        lang = store.Lang;
        today = cursor = Today();
        SetMonth(cursor);
        Background = Ui.Transparent;  // (the wheel works between the days too)
        RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });

        var head = new Grid();
        head.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        head.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        head.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        head.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        // Back to the current month
        title = new Button
        {
            FontSize = 16,
            FontWeight = FontWeights.SemiBold,
            Padding = new Thickness(4, 3, 8, 4),
            Background = Ui.Transparent,
            BorderThickness = new Thickness(0)
        };
        title.Click += (_, _) => Show(Today());
        head.Children.Add(title);
        var link = Ui.IconButton(Ui.CalendarLinkIcon(18), Texts.T(lang, "background"));
        link.Click += (_, _) => calendars();
        SetColumn(link, 1);
        head.Children.Add(link);
        previous = Ui.IconButton(Ui.Icon(Ui.GlyphChevronLeft, 12), "");
        previous.Click += (_, _) => Shift(-1);
        SetColumn(previous, 2);
        head.Children.Add(previous);
        next = Ui.IconButton(Ui.Icon(Ui.GlyphChevronRight, 12), "");
        next.Click += (_, _) => Shift(1);
        SetColumn(next, 3);
        head.Children.Add(next);
        Children.Add(head);

        var names = Columns();
        for (var i = 0; i < 7; i++)
        {
            var name = Ui.Text(Texts.List(lang, "weekdays")[i], 11, Ui.Tertiary);
            name.HorizontalAlignment = HorizontalAlignment.Center;
            name.Margin = new Thickness(0, 2, 0, 4);
            SetColumn(name, i);
            names.Children.Add(name);
        }
        SetRow(names, 1);
        Children.Add(names);
        SetRow(area, 2);
        area.Children.Add(weeks);
        Children.Add(area);
        Motion.Clip(area);

        area.SizeChanged += (_, _) => Refresh();
        // A notch of the wheel is a month (a touchpad adds up to one)
        PointerWheelChanged += (_, e) =>
        {
            e.Handled = true;
            var delta = e.GetCurrentPoint(this).Properties.MouseWheelDelta;
            turned = Math.Sign(delta) == Math.Sign(turned) ? turned + delta : delta;
            if (Math.Abs(turned) < 120)
                return;
            Shift(turned > 0 ? -1 : 1);
            turned = 0;
        };
        area.KeyDown += (_, e) =>
        {
            var from = Rules.ParseDay(cursor);
            DateTime? to = e.Key switch
            {
                VirtualKey.Left => from.AddDays(-1),
                VirtualKey.Right => from.AddDays(1),
                VirtualKey.Up => from.AddDays(-7),
                VirtualKey.Down => from.AddDays(7),
                VirtualKey.PageUp => from.AddMonths(-1),
                VirtualKey.PageDown => from.AddMonths(1),
                VirtualKey.Home => Rules.ParseDay(Today()),
                _ => null
            };
            if (to is not { } day)
                return;
            e.Handled = true;
            Show(Rules.IsoDay(day));
            FocusDay();
        };
    }

    static string Today() => Rules.IsoDay(DateTime.Now);

    static Grid Columns()
    {
        var grid = new Grid();
        for (var i = 0; i < 7; i++)
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        return grid;
    }

    /// <summary>(a moment later: a month only now shown has no days until it is laid out)</summary>
    public void FocusDay() => DispatcherQueue.TryEnqueue(Microsoft.UI.Dispatching.DispatcherQueuePriority.Low,
        () => cursorDay?.Focus(FocusState.Keyboard));

    void SetMonth(string day) => (year, month) = (Rules.ParseDay(day).Year, Rules.ParseDay(day).Month);

    void Show(string day)
    {
        cursor = day;
        SetMonth(day);
        Refresh();
    }

    void Shift(int months)
    {
        var first = new DateTime(year, month, 1).AddMonths(months);
        (year, month) = (first.Year, first.Month);
        Refresh();
    }

    /// <summary>Filled again only when something shown changed; the keyboard stays on its day.</summary>
    public void Refresh()
    {
        if (area.ActualHeight <= 0)
            return;
        if (cursor == today)
            cursor = Today();
        today = Today();
        var mondays = Rules.MonthWeeks(year, month);
        var days = mondays.SelectMany(monday => Enumerable.Range(0, 7).Select(i => Rules.IsoDay(Rules.ParseDay(monday).AddDays(i)))).ToList();
        // The keyboard comes to a day that is shown
        if (!days.Contains(cursor))
            cursor = Rules.IsoDay(new DateTime(year, month, 1));
        var bars = mondays.Select(store.WeekBars).ToList();
        // How much fits decides between titles and dots
        var lanes = Math.Max(0, (int)((area.ActualHeight / mondays.Count - ChipsTop) / (Chip + ChipGap)));
        if (area.ActualWidth / 7 < 38 || lanes < 2)
            lanes = 0;
        var content = $"{year}|{month}|{today}|{cursor}|{lanes}|" + string.Join("\n", bars.Select(week => string.Join(";", week)));
        if (content == signature)
            return;
        signature = content;

        string NameOf(int months)
        {
            var first = new DateTime(year, month, 1).AddMonths(months);
            return Rules.MonthTitle(first.Year, first.Month, lang);
        }
        title.Content = NameOf(0);
        AutomationProperties.SetName(title, NameOf(0) + ", " + Texts.T(lang, "today"));
        foreach (var (button, months) in new[] { (previous, -1), (next, 1) })
        {
            AutomationProperties.SetName(button, NameOf(months));
            ToolTipService.SetToolTip(button, NameOf(months));
        }

        var focused = cursorDay is { FocusState: not FocusState.Unfocused };
        cursorDay = null;
        // Another month slides in from the side where it lies in time
        var (last, by) = (weeks, year * 12 + month - drawn);
        if (drawn > 0 && by != 0)
        {
            foreach (var older in area.Children.Where(one => !ReferenceEquals(one, last)).ToList())
                area.Children.Remove(older);
            weeks = new Grid { Visibility = Visibility.Collapsed };
            area.Children.Add(weeks);
        }
        drawn = year * 12 + month;
        weeks.Children.Clear();
        weeks.RowDefinitions.Clear();
        for (var w = 0; w < mondays.Count; w++)
        {
            weeks.RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
            var week = Week(days.GetRange(w * 7, 7), bars[w], lanes);
            SetRow(week, w);
            weeks.Children.Add(week);
        }
        if (!ReferenceEquals(last, weeks))
            Motion.Swap(last, weeks, Math.Sign(by), area.ActualWidth, () => area.Children.Remove(last));
        if (focused)
            FocusDay();
    }

    Border Week(List<string> days, List<WeekBar> bars, int lanes)
    {
        var grid = Columns();
        for (var i = 0; i < 7; i++)
        {
            var cell = Day(days[i]);
            SetColumn(cell, i);
            grid.Children.Add(cell);
        }
        if (lanes == 0)
        {
            var dots = Rules.WeekDots(bars);
            for (var i = 0; i < 7; i++)
            {
                var row = new StackPanel
                {
                    Orientation = Orientation.Horizontal,
                    Spacing = 3,
                    HorizontalAlignment = HorizontalAlignment.Center,
                    VerticalAlignment = VerticalAlignment.Top,
                    Margin = new Thickness(0, Circle + 3, 0, 0),
                    IsHitTestVisible = false
                };
                foreach (var color in dots[i])
                    row.Children.Add(new Ellipse { Width = 5, Height = 5, Fill = color != "" ? Ui.Color(color) : Ui.AccentFill });
                SetColumn(row, i);
                grid.Children.Add(row);
            }
        }
        else
        {
            var (shown, more) = Rules.FitWeek(bars, lanes);
            foreach (var bar in shown)
            {
                double left = bar.OpenLeft ? 0 : 3, right = bar.OpenRight ? 0 : 3;
                var chip = ChipOf(bar.Title, bar.Stripe != "" ? Ui.Color(bar.Stripe) : Ui.AccentFill,
                    bar.Stripe != "" ? Ui.Color(Rules.TextOn(bar.Stripe)) : Ui.OnAccent, bar.Lane, bar.Done);
                chip.CornerRadius = new CornerRadius(left, right, right, left);
                chip.Opacity = bar.Dim ? 0.4 : 1;
                SetColumn(chip, bar.From);
                SetColumnSpan(chip, bar.To - bar.From + 1);
                grid.Children.Add(chip);
            }
            for (var i = 0; i < 7; i++)
            {
                if (more[i].Count == 0)
                    continue;
                // In the user's colour when some of what is hidden is theirs
                var chip = ChipOf("+" + more[i].Count, more[i].Own ? Ui.AccentFill : Ui.Transparent, more[i].Own ? Ui.OnAccent : Ui.Secondary, lanes - 1, false);
                chip.CornerRadius = new CornerRadius(3);
                ((TextBlock)chip.Child).HorizontalAlignment = HorizontalAlignment.Center;
                SetColumn(chip, i);
                grid.Children.Add(chip);
            }
        }
        return new Border { Child = grid, BorderBrush = Ui.Divider, BorderThickness = new Thickness(0, 1, 0, 0) };
    }

    // (not hit by the mouse: a click on a title opens its day)
    static Border ChipOf(string text, Brush fill, Brush color, int lane, bool done)
    {
        var words = Ui.Text(text, 10, color);
        words.TextTrimming = TextTrimming.Clip;
        if (done)
            words.TextDecorations = Windows.UI.Text.TextDecorations.Strikethrough;
        return new Border
        {
            Child = words,
            Background = fill,
            Height = Chip,
            Padding = new Thickness(3, 0, 2, 0),
            Margin = new Thickness(1, ChipsTop + lane * (Chip + ChipGap), 1, 0),
            VerticalAlignment = VerticalAlignment.Top,
            IsHitTestVisible = false
        };
    }

    Button Day(string day)
    {
        var date = Rules.ParseDay(day);
        var isToday = day == today;
        var number = Ui.Text(date.Day.ToString(), 13, isToday ? Ui.OnAccent : date.Month == month ? Ui.Primary : Ui.Tertiary,
            isToday ? FontWeights.SemiBold : null);
        number.HorizontalAlignment = HorizontalAlignment.Center;
        var cell = new Button
        {
            Content = new Border
            {
                Child = number,
                Width = Circle,
                Height = Circle,
                CornerRadius = new CornerRadius(Circle / 2),
                Background = isToday ? Ui.AccentFill : Ui.Transparent
            },
            Padding = new Thickness(0, 2, 0, 0),
            MinWidth = 0,
            Background = Ui.Transparent,
            BorderThickness = new Thickness(0),
            HorizontalAlignment = HorizontalAlignment.Stretch,
            VerticalAlignment = VerticalAlignment.Stretch,
            VerticalContentAlignment = VerticalAlignment.Top,
            IsTabStop = day == cursor  // one stop for Tab, the arrows walk the days
        };
        AutomationProperties.SetName(cell, rules.DayTitle(day, DateTimeOffset.Now, lang));
        cell.Click += (_, _) =>
        {
            Show(day);
            open(day);
        };
        if (day == cursor)
            cursorDay = cell;
        return cell;
    }
}
