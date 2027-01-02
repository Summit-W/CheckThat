using System.Diagnostics;
using CheckThat.Core;
using Microsoft.UI.Input;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Shapes;
using Windows.System;

namespace CheckThat;

/// <summary>
/// The Calendar tab: one band of weeks that scrolls up and down and stops at the start of a week, as in the app and in
/// Plasma (CalendarPage.qml). The days have the titles of what is on them, longer items as bars across days; where titles
/// don't fit, up to three dots under the number. The rules are WeekBars, FitWeek and WeeksIn. A notch of the wheel is a
/// week, a touchpad and a finger move it as they go; the arrow keys walk the days and Enter opens one. Rows are never made
/// again: one that goes out at the top comes in at the bottom with another week.
/// </summary>
sealed class WeeksView : Grid
{
    const double Circle = 24, Chip = 15, ChipGap = 2, Label = 11, ChipsTop = 2 * Label + Circle + 3;
    const double OtherMonth = 0.45;

    sealed class Cell
    {
        public required Button Button;
        public required Border Ring;
        public required TextBlock Number;
        public required TextBlock Above;  // the name of a month that begins
        public required TextBlock Below;  // the number of the week
        public string Day = "";
    }

    sealed class Week
    {
        public required Grid Root;
        public required Border Line;
        public required TranslateTransform Place;
        public required List<Cell> Cells;
        public Grid? Over;  // the bars, or the dots
        public string Monday = "", Shown = "";
        public (int Place, string Today) At;  // (so that nothing is worked out again on every frame)
    }

    readonly Store store;
    readonly Rules rules;
    readonly string lang;
    readonly Action<string> open;
    readonly Action close;
    readonly Button title;
    readonly Button previous;
    readonly Button next;
    TextBlock nameNow = MonthName(), nameBefore = MonthName();  // (one name of a month goes as the other comes)
    readonly Grid area = new() { Background = Ui.Transparent };
    readonly UserControl holder;  // one stop for Tab
    readonly List<Week> rows = [];
    readonly Microsoft.UI.Dispatching.DispatcherQueueTimer rest;
    (int Weeks, bool Titles, int Lanes) fits = (0, true, 0);
    string today, cursor;  // the cursor: the day the keyboard is on
    string openDay = "";
    double covered;
    (int Year, int Month) month;
    (int Week, string Today) topShown;

    // Where it is, in weeks of the band counted from today (Rules.WeekAt), and the week it stops at
    double at = Rules.WeeksAround;
    int goal = Rules.WeeksAround;
    double speed;  // weeks per second
    bool gliding;
    long last;
    bool held;     // moved by a finger or a touchpad
    long heldSince;
    uint finger;   // the one on the screen, and where it began
    double fingerFrom, fingerAt;
    bool fingerMoves;

    /// <param name="open">A day was pressed.</param>
    /// <param name="close">An open day is to be closed.</param>
    /// <param name="calendars">Opens the background calendars.</param>
    public WeeksView(Store store, Rules rules, Action<string> open, Action close, Action calendars)
    {
        this.store = store;
        this.rules = rules;
        this.open = open;
        this.close = close;
        lang = store.Lang;
        today = cursor = Today();
        Background = Ui.Transparent;  // (the wheel works over the names of the days too)
        RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });

        var head = new Grid();
        head.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        head.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        head.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        head.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        // Back to the current week
        title = new Button
        {
            Content = new Grid { Children = { nameBefore, nameNow } },
            Padding = new Thickness(4, 3, 8, 4),
            Background = Ui.Transparent,
            BorderThickness = new Thickness(0)
        };
        title.Click += (_, _) => ToToday();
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

        holder = new UserControl
        {
            Content = area,
            IsTabStop = true,
            UseSystemFocusVisuals = false,
            HorizontalContentAlignment = HorizontalAlignment.Stretch,
            VerticalContentAlignment = VerticalAlignment.Stretch
        };
        holder.GotFocus += (_, _) => Mark();
        holder.LostFocus += (_, _) => Mark();
        holder.KeyDown += (_, e) => e.Handled = Key(e.Key);
        SetRow(holder, 2);
        Children.Add(holder);
        Motion.Clip(area);
        area.SizeChanged += (_, _) => Refresh();

        rest = Microsoft.UI.Dispatching.DispatcherQueue.GetForCurrentThread().CreateTimer();
        rest.IsRepeating = false;
        rest.Tick += (_, _) => LetGo();
        PointerWheelChanged += (_, e) =>
        {
            e.Handled = true;
            var turned = e.GetCurrentPoint(this).Properties;
            if (!turned.IsHorizontalMouseWheel)
                Wheel(turned.MouseWheelDelta);
        };
        // (the days take the presses for themselves: these come to see them as well)
        area.AddHandler(PointerPressedEvent, new PointerEventHandler(Touched), true);
        area.AddHandler(PointerMovedEvent, new PointerEventHandler(Dragged), true);
        foreach (var end in new[] { PointerReleasedEvent, PointerCanceledEvent, PointerCaptureLostEvent })
            area.AddHandler(end, new PointerEventHandler(Lifted), true);
        Unloaded += (_, _) => Stop();
    }

    static string Today() => Rules.IsoDay(DateTime.Now);

    static TextBlock MonthName()
    {
        var name = Ui.Text("", 16, weight: FontWeights.SemiBold);
        name.Opacity = 0;
        name.HorizontalAlignment = HorizontalAlignment.Left;
        return name;
    }

    static Grid Columns()
    {
        var grid = new Grid();
        for (var i = 0; i < 7; i++)
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        return grid;
    }

    /// <summary>(a moment later: one only now shown isn't laid out yet)</summary>
    public void FocusDay() => DispatcherQueue.TryEnqueue(Microsoft.UI.Dispatching.DispatcherQueuePriority.Low, () => holder.Focus(FocusState.Keyboard));

    double WeekHeight => area.ActualHeight / Math.Max(1, fits.Weeks);

    // ── motion ───────────────────────────────────────────────────

    void Step(object? sender, object e)
    {
        var now = Stopwatch.GetTimestamp();
        var dt = Math.Min(0.05, Stopwatch.GetElapsedTime(last, now).TotalSeconds);
        last = now;
        (at, speed) = Rules.SpringStep(at, speed, goal, dt, Rules.Spring);
        if (Math.Abs(at - goal) * WeekHeight < 0.3 && Math.Abs(speed) * WeekHeight < 10)
            Stop();
        else
            Place();
    }

    void Glide(bool on)
    {
        if (on == gliding)
            return;
        gliding = on;
        last = Stopwatch.GetTimestamp();
        if (on)
            CompositionTarget.Rendering += Step;
        else
            CompositionTarget.Rendering -= Step;
    }

    /// <summary>At once where it was going.</summary>
    public void Stop()
    {
        Glide(false);
        rest.Stop();
        held = false;
        speed = 0;
        at = goal;
        Place();
    }

    /// <param name="skipping">From far away most of the way is skipped.</param>
    void GlideTo(double week, bool skipping = false)
    {
        held = false;
        rest.Stop();
        goal = (int)Rules.InBand(week);
        if (skipping)
            at = Rules.GlideFrom(at, goal);
        if (Motion.Still || Visibility == Visibility.Collapsed || area.ActualHeight <= 0 || (at == goal && !gliding))
            Stop();
        else
            Glide(true);
    }

    // Moved by a finger or a touchpad; let go, it runs out to the start of a week
    void Hold(double to)
    {
        var now = Stopwatch.GetTimestamp();
        var passed = Stopwatch.GetElapsedTime(heldSince, now).TotalSeconds;
        to = Rules.InBand(to);
        Glide(false);
        speed = !held || passed > 0.1 ? 0 : passed > 0 ? (speed + (to - at) / passed) / 2 : speed;
        held = true;
        heldSince = now;
        at = to;
        goal = (int)Math.Floor(to + 0.5);
        Place();
    }

    void LetGo()
    {
        rest.Stop();
        if (!held)
            return;
        if (Stopwatch.GetElapsedTime(heldSince).TotalSeconds > 0.1)
            speed = 0;
        GlideTo(Rules.PushedTo(at, speed));
    }

    // A notch of a mouse is a week. A touchpad (and a mouse with a fine wheel) sends less than a notch at a time, and
    // doesn't say when it was let go
    void Wheel(int delta)
    {
        if (!held && delta % 120 == 0)
        {
            GlideTo(goal - delta / 120);
            return;
        }
        Hold(at - delta / 120.0);
        rest.Stop();
        rest.Interval = TimeSpan.FromMilliseconds(120);
        rest.Start();
    }

    void Touched(object sender, PointerRoutedEventArgs e)
    {
        if (e.Pointer.PointerDeviceType == PointerDeviceType.Mouse || finger != 0)
            return;
        finger = e.Pointer.PointerId;
        fingerFrom = e.GetCurrentPoint(area).Position.Y;
        fingerMoves = false;
    }

    void Dragged(object sender, PointerRoutedEventArgs e)
    {
        if (finger == 0 || e.Pointer.PointerId != finger)
            return;
        var y = e.GetCurrentPoint(area).Position.Y;
        if (!fingerMoves && Math.Abs(y - fingerFrom) > 8)
        {
            // (from the day under it, which so isn't pressed)
            if (!area.CapturePointer(e.Pointer))
            {
                finger = 0;
                return;
            }
            fingerMoves = true;
            (fingerFrom, fingerAt) = (y, at);
        }
        else if (fingerMoves)
            Hold(fingerAt - (y - fingerFrom) / WeekHeight);
    }

    void Lifted(object sender, PointerRoutedEventArgs e)
    {
        // (the day under it has lost it to the weeks: it goes on)
        if (finger == 0 || e.Pointer.PointerId != finger || (fingerMoves && !ReferenceEquals(e.OriginalSource, area)))
            return;
        finger = 0;
        if (fingerMoves)
            LetGo();
    }

    // ── going somewhere ──────────────────────────────────────────

    void ToToday()
    {
        close();
        Home();
    }

    /// <summary>To the week with today.</summary>
    public void Home()
    {
        cursor = Today();
        GlideTo(Rules.WeeksAround, skipping: true);
        Mark();
    }

    // To the week the month before or after begins with
    void Shift(int months)
    {
        var monday = Rules.MonthJump(Rules.WeekAt(today, goal), months);
        var (year, first) = Rules.WeekMonth(monday);
        var week = Rules.WeekIndex(today, monday);
        // (where the band ends, its last week)
        cursor = Rules.WeekAt(today, week) == monday ? Rules.IsoDay(new DateTime(year, first, 1)) : Rules.WeekAt(today, week);
        GlideTo(week);
        Mark();
    }

    // How many weeks are in view, above an open day
    double Room => (area.ActualHeight - (openDay != "" ? covered : 0)) / Math.Max(1, WeekHeight) + 0.01;

    void MoveCursor(int days)
    {
        var day = Rules.ParseDay(cursor).AddDays(days);
        var week = Rules.WeekIndex(today, Rules.IsoDay(day));
        if (Rules.IsoDay(Rules.WeekStart(day)) != Rules.WeekAt(today, week))
            return;  // (the band ends here)
        cursor = Rules.IsoDay(day);
        GlideTo(Rules.WeekInView(goal, week, Room));
        Mark();
    }

    bool Key(VirtualKey key)
    {
        switch (key)
        {
            case VirtualKey.Left: MoveCursor(-1); break;
            case VirtualKey.Right: MoveCursor(1); break;
            case VirtualKey.Up: MoveCursor(-7); break;
            case VirtualKey.Down: MoveCursor(7); break;
            case VirtualKey.PageUp: Shift(-1); break;
            case VirtualKey.PageDown: Shift(1); break;
            case VirtualKey.Home: ToToday(); break;
            case VirtualKey.Enter or VirtualKey.Space: open(cursor); break;
            case VirtualKey.Escape when openDay != "": close(); break;
            default: return false;
        }
        return true;
    }

    /// <summary>The day open in the panel below ("" for none). A day under it: its week comes to the top.</summary>
    /// <param name="top">The upper edge of the panel, in <paramref name="within"/>.</param>
    public void SetOpen(string day, UIElement? within = null, double top = 0)
    {
        openDay = day;
        if (day != "")
        {
            covered = within == null ? 0
                : Math.Max(0, area.TransformToVisual(within).TransformPoint(new(0, area.ActualHeight)).Y - top);
            cursor = day;
            var week = Rules.WeekIndex(today, day);
            if (week < goal || week >= goal + Math.Max(1, (int)Math.Floor(Room)))
                GlideTo(week);
        }
        Mark();
    }

    // ── what is drawn ────────────────────────────────────────────

    /// <summary>Filled again only where something shown changed; what is in view stays, whatever came.</summary>
    public void Refresh()
    {
        if (area.ActualHeight <= 0)
            return;
        var now = Today();
        if (now != today)
        {
            // Past midnight the band is counted from another week
            var by = Rules.WeekIndex(today, now) - Rules.WeeksAround;
            if (cursor == today)
                cursor = now;
            today = now;
            at = Rules.InBand(at - by);
            goal = (int)Rules.InBand(goal - by);
        }
        // How much fits decides between titles and dots
        fits = Rules.WeeksIn(area.ActualWidth, area.ActualHeight, ChipsTop, Chip + ChipGap, 42, 38);
        while (rows.Count > fits.Weeks + 3)
        {
            area.Children.Remove(rows[^1].Root);
            rows.RemoveAt(rows.Count - 1);
        }
        while (rows.Count < fits.Weeks + 3)
        {
            rows.Add(NewWeek());
            area.Children.Add(rows[^1].Root);
        }
        foreach (var row in rows)
            row.Root.Height = WeekHeight;
        Place();
        foreach (var row in rows)
            Fill(row, row.Monday);
        Mark();
    }

    // Each row where it belongs, with the week that belongs there
    void Place()
    {
        if (rows.Count == 0)
            return;
        var first = (int)Math.Floor(at) - 1;
        for (var i = 0; i < rows.Count; i++)
        {
            var place = first + ((i - first) % rows.Count + rows.Count) % rows.Count;
            var y = Math.Round((place - at) * WeekHeight);
            var row = rows[i];
            row.Place.Y = y;
            row.Root.Visibility = place >= 0 && place <= 2 * Rules.WeeksAround && y < area.ActualHeight && y + WeekHeight > 0
                ? Visibility.Visible : Visibility.Collapsed;
            if (row.At == (place, today))
                continue;
            row.At = (place, today);
            Fill(row, Rules.WeekAt(today, place));
        }
        ShowMonth();
    }

    // The name of the month (of the week at the top, once more than half of it is in view), and its days among the others
    void ShowMonth()
    {
        var top = ((int)Rules.InBand(Math.Floor(at + 0.5)), today);
        if (top == topShown)
            return;
        topShown = top;
        var now = Rules.WeekMonth(Rules.WeekAt(today, top.Item1));
        if (now == month)
            return;
        var smooth = month.Year != 0;
        month = now;
        string NameOf(int months)
        {
            var first = new DateTime(month.Year, month.Month, 1).AddMonths(months);
            return Rules.MonthTitle(first.Year, first.Month, lang);
        }
        (nameNow, nameBefore) = (nameBefore, nameNow);
        nameNow.Text = NameOf(0);
        foreach (var (name, opacity) in new[] { (nameNow, 1), (nameBefore, 0) })
        {
            name.OpacityTransition = smooth ? Motion.Scalar(Motion.Change) : null;
            name.Opacity = opacity;
        }
        AutomationProperties.SetName(title, NameOf(0) + ", " + Texts.T(lang, "today"));
        foreach (var (button, months) in new[] { (previous, -1), (next, 1) })
        {
            AutomationProperties.SetName(button, NameOf(months));
            ToolTipService.SetToolTip(button, NameOf(months));
        }
        foreach (var row in rows)
            Dim(row, smooth);
    }

    void Dim(Week row, bool smooth)
    {
        foreach (var cell in row.Cells)
        {
            var date = Rules.ParseDay(cell.Day);
            var opacity = cell.Day == today || (date.Year, date.Month) == month ? 1 : OtherMonth;
            if (cell.Number.Opacity == opacity)
                continue;
            cell.Number.OpacityTransition = smooth ? Motion.Scalar(Motion.Change) : null;
            cell.Number.Opacity = opacity;
        }
    }

    // The ring on the open day and on the one the keyboard is on
    void Mark()
    {
        AutomationProperties.SetName(holder, rules.DayTitle(cursor, DateTimeOffset.Now, lang));
        foreach (var row in rows)
            Mark(row);
    }

    void Mark(Week row)
    {
        var focused = holder.FocusState != FocusState.Unfocused;
        foreach (var cell in row.Cells)
        {
            var current = focused && cell.Day == cursor;
            cell.Ring.BorderBrush = cell.Day == today || current || cell.Day == openDay ? Ui.AccentFill : Ui.Transparent;
            cell.Button.Background = current ? Ui.Hover : Ui.Transparent;
        }
    }

    Week NewWeek()
    {
        var grid = Columns();
        var line = new Border { Height = 1, VerticalAlignment = VerticalAlignment.Top };
        SetColumnSpan(line, 7);
        grid.Children.Add(line);
        var cells = new List<Cell>();
        for (var i = 0; i < 7; i++)
        {
            var cell = NewCell();
            SetColumn(cell.Button, i);
            grid.Children.Add(cell.Button);
            cells.Add(cell);
        }
        var place = new TranslateTransform();
        grid.RenderTransform = place;
        grid.VerticalAlignment = VerticalAlignment.Top;
        return new Week { Root = grid, Line = line, Place = place, Cells = cells };
    }

    Cell NewCell()
    {
        static TextBlock Small(Brush brush, Windows.UI.Text.FontWeight weight)
        {
            var text = Ui.Text("", 9, brush, weight);
            text.TextLineBounds = TextLineBounds.Tight;
            text.TextTrimming = TextTrimming.Clip;
            text.HorizontalAlignment = HorizontalAlignment.Center;
            return text;
        }
        var above = Small(Ui.Accent, FontWeights.Bold);
        var below = Small(Ui.Tertiary, FontWeights.Normal);
        var number = Ui.Text("", 13);
        number.HorizontalAlignment = HorizontalAlignment.Center;
        var ring = new Border
        {
            Child = number,
            Width = Circle,
            Height = Circle,
            CornerRadius = new CornerRadius(Circle / 2),
            BorderThickness = new Thickness(2),
            HorizontalAlignment = HorizontalAlignment.Center
        };
        var content = new Grid { VerticalAlignment = VerticalAlignment.Top };
        foreach (var (part, height) in new (FrameworkElement, double)[] { (above, Label), (ring, Circle), (below, Label) })
        {
            content.RowDefinitions.Add(new RowDefinition { Height = new GridLength(height) });
            SetRow(part, content.RowDefinitions.Count - 1);
            content.Children.Add(part);
        }
        var button = new Button
        {
            Content = content,
            Padding = new Thickness(0),
            Margin = new Thickness(1, 1, 1, 0),
            MinWidth = 0,
            MinHeight = 0,
            CornerRadius = Ui.DayCorner,
            Background = Ui.Transparent,
            BorderThickness = new Thickness(0),
            HorizontalAlignment = HorizontalAlignment.Stretch,
            VerticalAlignment = VerticalAlignment.Stretch,
            VerticalContentAlignment = VerticalAlignment.Top,
            IsTabStop = false,  // (the keyboard is on all of them together)
            AllowFocusOnInteraction = false
        };
        var cell = new Cell { Button = button, Ring = ring, Number = number, Above = above, Below = below };
        button.Click += (_, _) =>
        {
            Stop();
            cursor = cell.Day;
            holder.Focus(FocusState.Programmatic);
            open(cell.Day);
        };
        return cell;
    }

    void Fill(Week row, string monday)
    {
        var bars = store.WeekBars(monday);
        var shown = $"{monday}|{today}|{fits.Titles}|{fits.Lanes}|" + string.Join(";", bars);
        if (shown == row.Shown)
            return;
        (row.Shown, row.Monday) = (shown, monday);
        var first = Rules.ParseDay(monday);
        var begins = false;
        for (var i = 0; i < 7; i++)
        {
            var (cell, date) = (row.Cells[i], first.AddDays(i));
            cell.Day = Rules.IsoDay(date);
            begins |= date.Day == 1;
            var isToday = cell.Day == today;
            cell.Number.Text = date.Day.ToString();
            cell.Number.Foreground = isToday ? Ui.OnAccent : Ui.Primary;
            cell.Number.FontWeight = isToday ? FontWeights.SemiBold : FontWeights.Normal;
            cell.Ring.Background = isToday ? Ui.AccentFill : Ui.Transparent;
            cell.Above.Text = fits.Titles && date.Day == 1 ? Rules.MonthLabel(date.Month, lang) : "";
            cell.Below.Text = fits.Titles && i == 0 ? Rules.WeekLabel(monday, lang) : "";
            ((Grid)cell.Button.Content).RowDefinitions[0].Height = new GridLength(fits.Titles ? Label : 2);
            AutomationProperties.SetName(cell.Button, rules.DayTitle(cell.Day, DateTimeOffset.Now, lang));
        }
        // A stronger line above the week a month begins in
        row.Line.Background = begins ? Ui.Tertiary : Ui.Divider;
        Dim(row, smooth: false);
        Mark(row);
        if (row.Over != null)
            row.Root.Children.Remove(row.Over);
        row.Over = fits.Titles ? Bars(bars) : Dots(bars);
        SetColumnSpan(row.Over, 7);
        row.Root.Children.Add(row.Over);
    }

    // (not hit by the mouse: a click on a title opens its day)
    static Grid Dots(List<WeekBar> bars)
    {
        var grid = Columns();
        grid.IsHitTestVisible = false;
        var dots = Rules.WeekDots(bars);
        for (var i = 0; i < 7; i++)
        {
            var row = new StackPanel
            {
                Orientation = Orientation.Horizontal,
                Spacing = 3,
                HorizontalAlignment = HorizontalAlignment.Center,
                VerticalAlignment = VerticalAlignment.Top,
                Margin = new Thickness(0, Circle + 5, 0, 0)
            };
            foreach (var color in dots[i])
                row.Children.Add(new Ellipse { Width = 5, Height = 5, Fill = color != "" ? Ui.Color(color) : Ui.AccentFill });
            SetColumn(row, i);
            grid.Children.Add(row);
        }
        return grid;
    }

    Grid Bars(List<WeekBar> bars)
    {
        var grid = Columns();
        grid.IsHitTestVisible = false;
        var (shown, more) = Rules.FitWeek(bars, fits.Lanes);
        foreach (var bar in shown)
        {
            // (one that goes on from the week before or into the next has a straight end there, up to the edge)
            double left = bar.OpenLeft ? 0 : 1, right = bar.OpenRight ? 0 : 1;
            var chip = ChipOf(bar.Title, bar.Stripe != "" ? Ui.Color(bar.Stripe) : Ui.AccentFill,
                bar.Stripe != "" ? Ui.Color(Rules.TextOn(bar.Stripe)) : Ui.OnAccent, bar.Lane, bar.Done);
            chip.CornerRadius = new CornerRadius(left * Ui.BarCorner, right * Ui.BarCorner, right * Ui.BarCorner, left * Ui.BarCorner);
            chip.Margin = new Thickness(left, chip.Margin.Top, right, 0);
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
            var chip = ChipOf("+" + more[i].Count, more[i].Own ? Ui.AccentFill : Ui.Transparent, more[i].Own ? Ui.OnAccent : Ui.Secondary,
                fits.Lanes - 1, false);
            chip.CornerRadius = new CornerRadius(Ui.BarCorner);
            ((TextBlock)chip.Child).HorizontalAlignment = HorizontalAlignment.Center;
            SetColumn(chip, i);
            grid.Children.Add(chip);
        }
        return grid;
    }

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
            VerticalAlignment = VerticalAlignment.Top
        };
    }
}
