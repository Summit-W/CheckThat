using CheckThat.Core;
using Windows.Foundation;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Animation;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Shapes;

namespace CheckThat;

/// <summary>
/// The widget's content, laid out like the Plasma widget: a bold Tasks / Calendar / Countdowns
/// switch with the logo (it syncs) and the settings; the month, or the add field, the rows by group (Overdue, Today, Tomorrow, Next 7 days,
/// Later, No date; a click on a heading folds it), and a status line at the bottom.
/// The rows are rebuilt from the store whenever what they show changed. A day of the month
/// slides over it from the bottom; the settings open in place of all that.
/// </summary>
sealed class WidgetView : Grid
{
    readonly Widget widget;
    readonly Store store;
    readonly Rules rules;
    readonly string lang;
    readonly Dictionary<string, Button> tabs;
    readonly MonthView month;
    readonly QuickAdd taskAdd;
    readonly QuickAdd countdownAdd;
    readonly ScrollViewer scroller;
    readonly StackPanel list = new() { Spacing = 0 };
    readonly StackPanel empty;
    readonly TextBlock emptyText;
    readonly UIElement emptyHelp;
    readonly TextBlock status;
    readonly Grid main = new() { RowSpacing = 8 };
    readonly Button gear;
    readonly StackPanel settings;
    readonly Button back;
    readonly LogoButton logo;
    readonly StackPanel names;
    readonly Ui.SettingRow calendarsRow;
    CalendarsView? calendars;
    readonly Ui.SettingRow visibilityRow;
    VisibilityView? visibility;
    UIElement behindCalendars;
    readonly Border undo;
    readonly TextBlock undoText = Ui.Text("", 13);
    string signature = "";
    // The open day of the calendar
    Grid? dayPanel;
    string day = "";
    QuickAdd? dayAdd;
    StackPanel dayList = new();
    string daySignature = "";

    public WidgetView(Widget widget)
    {
        this.widget = widget;
        store = widget.Store;
        rules = widget.Rules;
        lang = store.Lang;
        behindCalendars = main;
        Padding = new Thickness(12, 10, 12, 8);
        main.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        main.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        main.RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
        main.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });

        // ── heading: Úkoly / Kalendář / Odpočty and the settings ──
        var heading = new Grid();
        heading.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        heading.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        heading.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        tabs = new()
        {
            ["tasks"] = Tab(Texts.T(lang, "title"), "tasks"),
            ["calendar"] = Tab(Texts.T(lang, "title_calendar"), "calendar"),
            ["countdowns"] = Tab(Texts.T(lang, "title_countdowns"), "countdowns")
        };
        names = new StackPanel { Orientation = Orientation.Horizontal, Padding = new Thickness(4, 0, 0, 0) };
        foreach (var tab in tabs.Values)
            names.Children.Add(tab);
        var scrolled = new ScrollViewer
        {
            Content = names,
            VerticalScrollMode = ScrollMode.Disabled,
            VerticalScrollBarVisibility = ScrollBarVisibility.Disabled,
            HorizontalScrollMode = ScrollMode.Auto,
            HorizontalScrollBarVisibility = ScrollBarVisibility.Hidden
        };
        scrolled.SizeChanged += (_, e) => FitTabs(e.NewSize.Width);
        heading.Children.Add(scrolled);
        logo = new LogoButton(store, lang);
        logo.Told += ShowStatus;
        AutomationProperties.SetLiveSetting(status, Microsoft.UI.Xaml.Automation.Peers.AutomationLiveSetting.Polite);
        SetColumn(logo, 1);
        heading.Children.Add(logo);
        gear = Ui.IconButton(Ui.GearIcon(18), Texts.T(lang, "settings"));
        gear.Click += (_, _) => ShowSettings(true);
        SetColumn(gear, 2);
        heading.Children.Add(gear);
        main.Children.Add(heading);

        // ── the add fields ──
        taskAdd = new QuickAdd(rules, lang, countdowns: false);
        taskAdd.Submitted += fields => store.Add(fields);
        taskAdd.Done += widget.Dismiss;
        taskAdd.Escaped += widget.Dismiss;
        taskAdd.FormRequested += async text =>
        {
            await widget.OpenNewTaskAsync(text, "", () =>
            {
                taskAdd.Reset();
                widget.Dismiss();
            });
            taskAdd.Focus();
        };
        countdownAdd = new QuickAdd(rules, lang, countdowns: true);
        countdownAdd.CountdownRequested += name => _ = widget.OpenCountdownAsync(null, name, () => countdownAdd.Reset());
        SetRow(taskAdd, 1);
        SetRow(countdownAdd, 1);
        main.Children.Add(taskAdd);
        main.Children.Add(countdownAdd);

        // ── the calendar ──
        month = new MonthView(store, rules, OpenDay, () => ShowCalendars(true));
        SetRow(month, 1);
        SetRowSpan(month, 2);
        main.Children.Add(month);

        // ── the list ──
        scroller = new ScrollViewer
        {
            Content = list,
            VerticalScrollBarVisibility = ScrollBarVisibility.Auto,
            HorizontalScrollBarVisibility = ScrollBarVisibility.Disabled
        };
        SetRow(scroller, 2);
        main.Children.Add(scroller);

        emptyText = Ui.Wrapped("", 15, Ui.Secondary);
        emptyText.TextAlignment = TextAlignment.Center;
        emptyText.IsTextSelectionEnabled = false;
        var help = Ui.Wrapped(Texts.T(lang, "not_configured_help"), 12, Ui.Tertiary);
        help.TextAlignment = TextAlignment.Center;
        var configure = new Button { Content = Texts.T(lang, "configure"), HorizontalAlignment = HorizontalAlignment.Center };
        configure.Click += (_, _) => _ = widget.OpenSettingsAsync();
        var helpPanel = new StackPanel { Spacing = 12 };
        helpPanel.Children.Add(help);
        helpPanel.Children.Add(configure);
        emptyHelp = helpPanel;
        empty = new StackPanel { Spacing = 12, VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(24, 0, 24, 0) };
        empty.Children.Add(emptyText);
        empty.Children.Add(emptyHelp);
        SetRow(empty, 2);
        main.Children.Add(empty);

        status = Ui.Wrapped("", 12, Ui.Tertiary);
        status.IsTextSelectionEnabled = false;
        SetRow(status, 3);
        main.Children.Add(status);

        // ── over the end of the list for a few seconds: 'Dokončeno: Nákup   Vrátit zpět' ──
        var undoRow = new Grid { ColumnSpacing = 8 };
        undoRow.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        undoRow.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        undoText.TextWrapping = TextWrapping.Wrap;
        undoText.MaxLines = 2;
        undoRow.Children.Add(undoText);
        var undoButton = new HyperlinkButton { Content = Texts.T(lang, "undo"), FontWeight = FontWeights.SemiBold, Padding = new Thickness(8, 4, 8, 4) };
        undoButton.Click += (_, _) => store.TakeBack();
        SetColumn(undoButton, 1);
        undoRow.Children.Add(undoButton);
        undo = new Border
        {
            Child = undoRow,
            Background = Ui.Brush("SolidBackgroundFillColorQuarternaryBrush"),
            BorderBrush = Ui.Divider,
            BorderThickness = new Thickness(1),
            CornerRadius = new CornerRadius(8),
            Padding = new Thickness(12, 4, 4, 4),
            VerticalAlignment = VerticalAlignment.Bottom,
            Visibility = Visibility.Collapsed
        };
        SetRow(undo, 2);
        Canvas.SetZIndex(undo, 1);  // over an open day too
        main.Children.Add(undo);
        Children.Add(main);

        // ── the settings ──
        settings = new StackPanel { Spacing = 4, Visibility = Visibility.Collapsed };
        var head = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 8 };
        back = Ui.IconButton(Ui.GlyphBack, Texts.T(lang, "back"));
        back.Click += (_, _) => ShowSettings(false);
        head.Children.Add(back);
        head.Children.Add(Ui.Text(Texts.T(lang, "settings"), 20, Ui.Primary, FontWeights.SemiBold));
        settings.Children.Add(head);
        visibilityRow = new Ui.SettingRow(Texts.T(lang, "visibility"), Ui.EyeIcon(16))
        {
            Sub = string.Join(" · ", new[] { "title", "title_calendar" }.Select(key => Texts.T(lang, key)))
        };
        visibilityRow.Click += (_, _) => ShowVisibility(true);
        settings.Children.Add(visibilityRow);
        calendarsRow = new Ui.SettingRow(Texts.T(lang, "background"), Ui.CalendarLinkIcon(16)) { IsEnabled = store.Configured };
        calendarsRow.Click += (_, _) => ShowCalendars(true);
        settings.Children.Add(calendarsRow);
        var moreSettings = new Ui.SettingRow(Texts.T(lang, "more_settings"), Ui.Icon(Ui.GlyphSettings))
        {
            Sub = string.Join(" · ", new[] { "server", "language", "look" }.Select(key => Texts.T(lang, key)))
        };
        moreSettings.Click += (_, _) => _ = widget.OpenSettingsAsync();
        settings.Children.Add(moreSettings);
        settings.Children.Add(new Border { Height = 1, Background = Ui.Divider, Margin = new Thickness(0, 6, 0, 6) });
        var quit = new Ui.SettingRow(Texts.T(lang, "quit"), Ui.Icon(Ui.GlyphClose), arrow: false);
        quit.Click += (_, _) => widget.Quit();
        settings.Children.Add(quit);
        settings.KeyDown += (_, e) =>
        {
            if (e.Key != Windows.System.VirtualKey.Escape)
                return;
            e.Handled = true;
            ShowSettings(false);
        };
        Children.Add(settings);

        store.Changed += Refresh;
        Unloaded += (_, _) => store.Changed -= Refresh;
        Refresh();
    }

    string Page => widget.Settings.View;

    /// <summary>The add shortcut: the tasks, with the cursor in the add field.</summary>
    public void Summon()
    {
        if (Page != "tasks")
        {
            widget.ShowPage("tasks");
            CloseDay();
            Refresh();
        }
        ShowCalendars(false);
        ShowVisibility(false);
        ShowSettings(false);
        taskAdd.Focus();
    }

    void ShowSettings(bool shown)
    {
        main.Visibility = shown ? Visibility.Collapsed : Visibility.Visible;
        settings.Visibility = shown ? Visibility.Visible : Visibility.Collapsed;
        (shown ? back : gear).Focus(FocusState.Programmatic);
    }

    void ShowVisibility(bool shown)
    {
        if (shown == (visibility != null))
            return;
        settings.Visibility = shown ? Visibility.Collapsed : Visibility.Visible;
        if (shown)
        {
            Children.Add(visibility = new VisibilityView(widget, () => ShowVisibility(false)));
            return;
        }
        Children.Remove(visibility);
        visibility = null;
        visibilityRow.Focus(FocusState.Programmatic);
    }

    // The background calendars, opened from the settings or from the month; back to where from
    void ShowCalendars(bool shown)
    {
        if (shown == (calendars != null))
            return;
        if (shown)
        {
            behindCalendars = settings.Visibility == Visibility.Visible ? settings : main;
            behindCalendars.Visibility = Visibility.Collapsed;
            calendars = new CalendarsView(widget, () => ShowCalendars(false));
            Children.Add(calendars);
            return;
        }
        Children.Remove(calendars);
        calendars = null;
        behindCalendars.Visibility = Visibility.Visible;
        if (behindCalendars == settings)
            calendarsRow.Focus(FocusState.Programmatic);
        else
            month.FocusDay();
    }

    // (what is wrong shows only once the logo stands crossed out)
    void ShowStatus()
    {
        var before = status.Visibility == Visibility.Visible ? status.Text : "";
        status.Text = store.StatusText;
        status.Visibility = store.StatusText != "" && logo.Tells ? Visibility.Visible : Visibility.Collapsed;
        status.Foreground = store.Error != "" && !store.Offline && store.Notice == "" ? Ui.Critical : Ui.Tertiary;
        // Read out by screen readers when it appears
        if (status.Visibility == Visibility.Visible && status.Text != before)
            Microsoft.UI.Xaml.Automation.Peers.FrameworkElementAutomationPeer.CreatePeerForElement(status)
                .RaiseAutomationEvent(Microsoft.UI.Xaml.Automation.Peers.AutomationEvents.LiveRegionChanged);
    }

    // Smaller gaps, then smaller letters in the languages whose names would not fit; the rest scrolls
    void FitTabs(double width)
    {
        const double Full = 20;
        double all = 0;
        foreach (var tab in tabs.Values)
        {
            var text = Ui.Text((string)tab.Content, Full, weight: FontWeights.SemiBold);
            text.Measure(new Size(double.PositiveInfinity, double.PositiveInfinity));
            all += Math.Ceiling(text.DesiredSize.Width);
        }
        var (gap, font) = Rules.FitTabs(width - names.Padding.Left, all, 14, 8, Full, 14);
        names.Spacing = gap;
        foreach (var tab in tabs.Values)
            tab.FontSize = font;
    }

    Button Tab(string text, string page)
    {
        var button = new Button
        {
            Content = text,
            FontSize = 20,
            FontWeight = FontWeights.SemiBold,
            Padding = new Thickness(0),
            Background = Ui.Transparent,
            BorderThickness = new Thickness(0),
        };
        AutomationProperties.SetName(button, text);
        button.Click += (_, _) =>
        {
            widget.ShowPage(page);
            CloseDay();
            Refresh();
            button.StartBringIntoView();
            if (page == "calendar")
                month.FocusDay();
            else
                (page == "tasks" ? taskAdd : countdownAdd).Focus();
        };
        return button;
    }

    // ── rebuilding ───────────────────────────────────────────────

    void Refresh()
    {
        var tasks = Page == "tasks";
        var calendar = Page == "calendar" && store.Configured;
        foreach (var (page, tab) in tabs)
            tab.Foreground = page == Page ? Ui.Primary : Ui.Tertiary;
        month.Visibility = calendar ? Visibility.Visible : Visibility.Collapsed;
        if (calendar)
            month.Refresh();
        RefreshDay();
        taskAdd.Visibility = tasks ? Visibility.Visible : Visibility.Collapsed;
        countdownAdd.Visibility = Page == "countdowns" ? Visibility.Visible : Visibility.Collapsed;
        taskAdd.IsHitTestVisible = countdownAdd.IsHitTestVisible = store.Configured;
        taskAdd.Opacity = countdownAdd.Opacity = store.Configured ? 1 : 0.5;

        var count = tasks ? store.Rows.Count : store.CountdownRows.Count;
        empty.Visibility = count == 0 && !calendar ? Visibility.Visible : Visibility.Collapsed;
        scroller.Visibility = count == 0 || calendar ? Visibility.Collapsed : Visibility.Visible;
        emptyText.Text = Texts.T(lang, !store.Configured ? "not_configured" : tasks ? "empty" : "countdowns_empty");
        emptyHelp.Visibility = store.Configured ? Visibility.Collapsed : Visibility.Visible;

        ShowStatus();

        undoText.Text = store.UndoText;
        undo.Visibility = store.UndoText != "" ? Visibility.Visible : Visibility.Collapsed;
        calendarsRow.Sub = Rules.CalendarsShown(store.Cache.Calendars, lang);

        // The rows only when what they show changed (keeps the scroll position and the hover)
        var next = Page + "|" + string.Join("\n", tasks
            ? store.Rows.Select(r => $"{r.TaskId}|{r.Title}|{r.Date}|{r.Tone}|{r.Note}|{r.Group}|{r.Stripe}|{r.Placeholder}|{store.Counts[r.Group]}")
            : store.CountdownRows.Select(r => $"{r.CountdownId}|{r.Name}|{r.Sub}|{r.Days}|{r.Word}|{r.Birthday}"));
        if (next == signature)
            return;
        signature = next;
        KeepingFocus(list, () =>
        {
            if (tasks)
                AddTaskRows();
            else
                foreach (var row in store.CountdownRows)
                    list.Children.Add(CountdownRow(row));
        });
    }

    void AddTaskRows()
    {
        string? group = null;
        foreach (var row in store.Rows)
        {
            if (row.Group != group)
            {
                group = row.Group;
                list.Children.Add(Header(row.Group));
            }
            if (!row.Placeholder)
                list.Children.Add(row.Stripe != "" ? EventRow(row.TaskId, row.Title, "", row.Date, row.Stripe)
                    : TaskRow(new DayRow(row.TaskId, row.Title, row.Note, row.Date, row.Tone, "", false, false, true)));
        }
    }

    // Fills a list again: the keyboard stays on the same row, or goes to the one that took its place
    void KeepingFocus(StackPanel list, Action fill)
    {
        var focused = XamlRoot != null ? FocusManager.GetFocusedElement(XamlRoot) as DependencyObject : null;
        while (focused != null && VisualTreeHelper.GetParent(focused) is { } parent && !ReferenceEquals(parent, list))
            focused = parent;
        var index = focused is UIElement row_ ? list.Children.IndexOf(row_) : -1;
        var tag = index >= 0 ? ((FrameworkElement)list.Children[index]).Tag as string : null;
        list.Children.Clear();
        fill();
        if (index >= 0 && list.Children.Count > 0)
            (list.Children.FirstOrDefault(row => ((FrameworkElement)row).Tag as string == tag)
                ?? list.Children[Math.Min(index, list.Children.Count - 1)]).Focus(FocusState.Keyboard);
    }

    // ── an open day of the calendar ──────────────────────────────

    // Slides over the month from the bottom: the day, the field that adds to it, and what is on it
    void OpenDay(string opened)
    {
        CloseDay();
        day = opened;
        dayList = new StackPanel();
        var add = dayAdd = new QuickAdd(rules, lang, countdowns: false, day);
        add.Submitted += fields => store.Add(fields);
        add.Escaped += CloseDay;
        add.FormRequested += async text =>
        {
            await widget.OpenNewTaskAsync(text, opened, add.Reset);
            add.Focus();
        };
        var head = new Grid();
        head.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        head.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        head.Children.Add(Ui.Text(rules.DayTitle(day, DateTimeOffset.Now, lang), 16, Ui.Primary, FontWeights.SemiBold));
        var close = Ui.IconButton(Ui.Icon(Ui.GlyphClose, 12), Texts.T(lang, "close"));
        close.Click += (_, _) => CloseDay();
        SetColumn(close, 1);
        head.Children.Add(close);
        var rows = new ScrollViewer
        {
            Content = dayList,
            VerticalScrollBarVisibility = ScrollBarVisibility.Auto,
            HorizontalScrollBarVisibility = ScrollBarVisibility.Disabled
        };
        var content = new Grid { RowSpacing = 8 };
        content.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        content.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        content.RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
        SetRow(add, 1);
        SetRow(rows, 2);
        foreach (var part in new UIElement[] { head, add, rows })
            content.Children.Add(part);

        dayPanel = new Grid { Margin = new Thickness(-Padding.Left, -Padding.Top, -Padding.Right, -Padding.Bottom), TabFocusNavigation = KeyboardNavigationMode.Cycle };
        dayPanel.RowDefinitions.Add(new RowDefinition { Height = new GridLength(2, GridUnitType.Star), MaxHeight = 280 });
        dayPanel.RowDefinitions.Add(new RowDefinition { Height = new GridLength(3, GridUnitType.Star) });
        // A click on the month behind it closes the day
        var behind = new Border { Background = Ui.Brush("ContentDialogSmokeFill") };
        behind.Tapped += (_, _) => CloseDay();
        SetRowSpan(behind, 2);
        dayPanel.Children.Add(behind);
        var sheet = new Border
        {
            Child = content,
            Background = Ui.Brush("SolidBackgroundFillColorBaseBrush"),
            CornerRadius = new CornerRadius(8, 8, 0, 0),
            Padding = new Thickness(12, 8, 12, 8),
            Transitions = new TransitionCollection { new EdgeUIThemeTransition { Edge = EdgeTransitionLocation.Bottom } }
        };
        SetRow(sheet, 1);
        dayPanel.Children.Add(sheet);
        dayPanel.KeyDown += (_, e) =>
        {
            if (e.Key != Windows.System.VirtualKey.Escape)
                return;
            e.Handled = true;
            CloseDay();
        };
        SetRowSpan(dayPanel, 4);
        main.Children.Add(dayPanel);
        daySignature = "";
        RefreshDay();
        add.Loaded += (_, _) => add.Focus();
    }

    void CloseDay()
    {
        if (dayPanel == null)
            return;
        main.Children.Remove(dayPanel);
        dayPanel = null;
        month.FocusDay();
    }

    void RefreshDay()
    {
        if (dayPanel == null)
            return;
        var rows = store.DayRows(day);
        var next = "|" + string.Join("\n", rows);
        if (next == daySignature)
            return;
        daySignature = next;
        KeepingFocus(dayList, () =>
        {
            foreach (var row in rows)
                dayList.Children.Add(row.Stripe != "" ? EventRow(row.TaskId, row.Title, row.Note, row.Date, row.Stripe, row.Dim) : TaskRow(row));
            if (rows.Count > 0)
                return;
            var nothing = Ui.Text(Texts.T(lang, "nothing_planned"), 14, Ui.Secondary);
            nothing.HorizontalAlignment = HorizontalAlignment.Center;
            nothing.Margin = new Thickness(0, 24, 0, 0);
            dayList.Children.Add(nothing);
        });
    }

    // ── rows ─────────────────────────────────────────────────────

    // '⌄ Prošlé 1' above each group; a click folds the group away
    UIElement Header(string group)
    {
        var folded = store.Collapsed.GetValueOrDefault(group);
        var panel = new StackPanel
        {
            Orientation = Orientation.Horizontal,
            Spacing = 6,
            Padding = new Thickness(4, 8, 4, 3),
            CornerRadius = new CornerRadius(4)
        };
        var color = group == "overdue" ? Ui.Critical : Ui.Secondary;
        panel.Children.Add(Ui.Icon(folded ? Ui.GlyphChevronRight : Ui.GlyphChevronDown, 10, color));
        var name = Texts.T(lang, "group_" + group);
        panel.Children.Add(Ui.Text(name, 12, color, FontWeights.SemiBold));
        var n = store.Counts[group];
        if (n > 0)  // the user's own items only; a day with nothing but background events shows none
            panel.Children.Add(Ui.Text(n.ToString(), 12, Ui.Tertiary));
        AutomationProperties.SetName(panel, n > 0 ? name + " " + n : name);
        Ui.Pressable(panel, () => store.ToggleGroup(group));
        panel.Tag = group;
        return panel;
    }

    static Grid RowGrid()
    {
        var grid = new Grid
        {
            MinHeight = 36,
            Padding = new Thickness(6, 3, 6, 3),
            ColumnSpacing = 10,
            CornerRadius = new CornerRadius(4)
        };
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(20) });
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        return grid;
    }

    static StackPanel Titles(string title, string note, Brush titleBrush)
    {
        var texts = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
        texts.Children.Add(Ui.Text(title, 14, titleBrush));
        if (note != "")
            texts.Children.Add(Ui.Text(note, 12, Ui.Tertiary));
        Grid.SetColumn(texts, 1);
        return texts;
    }

    static TextBlock DateText(string text, string tone = "")
    {
        var date = Ui.Text(text, 12, tone == "overdue" ? Ui.Critical : tone == "today" ? Ui.Accent : Ui.Secondary);
        Grid.SetColumn(date, 2);
        return date;
    }

    // An item: the check box ticks (in a day of the calendar also unticks), the rest of the row opens the edit window
    UIElement TaskRow(DayRow row)
    {
        var grid = RowGrid();
        var check = new CheckBox
        {
            MinWidth = 0,
            MinHeight = 0,
            Padding = new Thickness(0),
            VerticalAlignment = VerticalAlignment.Center,
            IsTabStop = false,
            IsChecked = row.Done,
            IsEnabled = row.CanTick
        };
        var tick = Texts.T(lang, row.Done ? "undo" : "mark_done");
        AutomationProperties.SetName(check, tick + ": " + row.Title);
        ToolTipService.SetToolTip(check, tick);
        if (row.Done)
            check.Unchecked += (_, _) => store.Reopen(row.TaskId);
        else
            check.Checked += (_, _) => _ = store.CompleteAsync(row.TaskId);
        check.Tapped += (_, e) => e.Handled = true;
        grid.Children.Add(check);
        var titles = Titles(row.Title, row.Note, row.Dim ? Ui.Tertiary : Ui.Primary);
        if (row.Done)
            ((TextBlock)titles.Children[0]).TextDecorations = Windows.UI.Text.TextDecorations.Strikethrough;
        grid.Children.Add(titles);
        grid.Children.Add(DateText(row.Date, row.Tone));
        AutomationProperties.SetName(grid, row.Title + (row.Date != "" ? ", " + row.Date : ""));
        // (Space ticks, Enter opens)
        Ui.Pressable(grid, () => _ = widget.OpenTaskAsync(row.TaskId), () =>
        {
            if (row.CanTick)
                check.IsChecked = !row.Done;
        });
        grid.Tag = row.TaskId;
        return grid;
    }

    // A background event: a stripe in its calendar's colour, a dimmer title; a click shows its detail
    UIElement EventRow(string key, string title, string note, string date, string color, bool over = false)
    {
        var grid = RowGrid();
        var stripe = new Rectangle
        {
            Width = 4,
            Height = 18,
            RadiusX = 2,
            RadiusY = 2,
            Fill = Ui.Color(color),
            HorizontalAlignment = HorizontalAlignment.Center,
            VerticalAlignment = VerticalAlignment.Center
        };
        grid.Children.Add(stripe);
        grid.Children.Add(Titles(title, note, over ? Ui.Tertiary : Ui.Secondary));
        grid.Children.Add(DateText(date));
        AutomationProperties.SetName(grid, title + ", " + date);
        Ui.Pressable(grid, () => _ = widget.OpenEventAsync(key));
        grid.Tag = key;
        return grid;
    }

    // A countdown: a round badge, the name with '28. 12. · bude 21' under it, the days left on the right
    UIElement CountdownRow(CountdownRow row)
    {
        var grid = RowGrid();
        grid.MinHeight = 48;
        grid.ColumnDefinitions[0].Width = new GridLength(32);
        var badge = new Grid
        {
            Width = 32,
            Height = 32,
            CornerRadius = new CornerRadius(16),
            Background = Ui.Color(row.Birthday ? "#2E8C86" : "#B8466F"),
            VerticalAlignment = VerticalAlignment.Center
        };
        badge.Children.Add(new TextBlock
        {
            Text = row.Birthday ? "🎂" : "🎉",
            FontSize = 15,
            HorizontalAlignment = HorizontalAlignment.Center,
            VerticalAlignment = VerticalAlignment.Center
        });
        grid.Children.Add(badge);
        grid.Children.Add(Titles(row.Name, row.Sub, Ui.Primary));
        var days = new StackPanel { VerticalAlignment = VerticalAlignment.Center, MinWidth = 36 };
        var number = Ui.Text(row.Days.ToString(), 18, Ui.Accent, FontWeights.SemiBold);
        number.HorizontalAlignment = HorizontalAlignment.Center;
        var word = Ui.Text(row.Word, 11, Ui.Tertiary);
        word.HorizontalAlignment = HorizontalAlignment.Center;
        days.Children.Add(number);
        days.Children.Add(word);
        SetColumn(days, 2);
        grid.Children.Add(days);
        AutomationProperties.SetName(grid, row.Name + ", " + row.Sub + ", " + row.Days + " " + row.Word);
        Ui.Pressable(grid, () => _ = widget.OpenCountdownAsync(row.CountdownId, "", null));
        grid.Tag = row.CountdownId;
        return grid;
    }
}
