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
/// The widget's content, laid out like the Plasma widget: a bold Agenda / Calendar / Countdowns
/// switch with the logo (it syncs) and the settings; the month, or the add field, the rows by group (Overdue, Today, Tomorrow, Next 7 days,
/// Later, No date; a click on a heading folds it), and a status line at the bottom.
/// The rows are filled from the store whenever what they show changed (RowList). What opens over
/// them comes from below (Sheets); the settings open in place of all that.
/// </summary>
sealed class WidgetView : Grid
{
    readonly Widget widget;
    readonly Store store;
    readonly Rules rules;
    readonly string lang;
    readonly Dictionary<string, Button> tabs;
    readonly WeeksView month;
    readonly QuickAdd taskAdd;
    readonly QuickAdd countdownAdd;
    // The pages of the three tabs lie over each other; two are seen only while they slide
    readonly Grid pages = new();
    readonly ListPage taskPage;
    readonly ListPage countdownPage;
    readonly Waiting waits;
    bool quiet;  // rows that can't be seen any more go without a motion
    FrameworkElement? page;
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
    FrameworkElement behindCalendars;
    readonly UndoBar undo;
    // The open day of the calendar
    Sheets.Sheet? daySheet;
    UndoBar? dayUndo;
    string day = "";
    RowList dayList = new();
    QuickAdd? dayAdd;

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

        // ── heading: Agenda / Kalendář / Odpočty and the settings ──
        var heading = new Grid();
        heading.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        heading.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        heading.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        tabs = new()
        {
            ["tasks"] = Tab(Texts.T(lang, "agenda"), "tasks"),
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
        taskAdd.FormRequested += text =>
        {
            taskAdd.Focus();  // (the cursor comes back there)
            _ = widget.OpenNewTaskAsync(text, "", () =>
            {
                taskAdd.Reset();
                widget.Dismiss();
            });
        };
        countdownAdd = new QuickAdd(rules, lang, countdowns: true);
        countdownAdd.CountdownRequested += name => _ = widget.OpenCountdownAsync(null, name, () => countdownAdd.Reset());

        // ── the pages ──
        taskPage = new ListPage(widget, taskAdd);
        countdownPage = new ListPage(widget, countdownAdd);
        waits = new Waiting(taskPage.List, () => Rules.Listed(store.Rows), keys => Quietly(() => store.DropTicks(keys)));
        month = new WeeksView(store, rules, OpenDay, CloseDay, () => ShowCalendars(true));
        foreach (var one in new FrameworkElement[] { taskPage, month, countdownPage })
        {
            one.Visibility = Visibility.Collapsed;
            pages.Children.Add(one);
        }
        Motion.Clip(pages);
        SetRow(pages, 1);
        SetRowSpan(pages, 2);
        main.Children.Add(pages);

        status = Ui.Wrapped("", 12, Ui.Tertiary);
        status.IsTextSelectionEnabled = false;
        AutomationProperties.SetLiveSetting(status, Microsoft.UI.Xaml.Automation.Peers.AutomationLiveSetting.Polite);
        SetRow(status, 3);
        main.Children.Add(status);

        // ── over the end of the list for a few seconds: 'Dokončeno: Nákup   Vrátit zpět' ──
        undo = new UndoBar(store, lang);
        SetRow(undo, 2);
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
            Sub = string.Join(" · ", new[] { "agenda", "title_calendar" }.Select(key => Texts.T(lang, key)))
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

        // Over all of it, to the edges of the window
        Sheets = new Sheets(() => (Page == "calendar" ? (Action)month.FocusDay : (Page == "tasks" ? taskAdd : countdownAdd).Focus)())
        {
            Margin = new Thickness(-Padding.Left, -Padding.Top, -Padding.Right, -Padding.Bottom)
        };
        Sheets.SizeChanged += (_, _) =>
        {
            if (day != "")
                PlaceDay();
        };
        Canvas.SetZIndex(Sheets, 1);
        Children.Add(Sheets);

        store.Changed += Refresh;
        Unloaded += (_, _) => store.Changed -= Refresh;
        Refresh();
    }

    /// <summary>What is open over the lists.</summary>
    public Sheets Sheets { get; }

    string Page => widget.Settings.View;

    /// <summary>The add shortcut: the tasks, with the cursor in the add field.</summary>
    public void Summon()
    {
        if (Sheets.Unsaved)  // (what is being written stays)
            return;
        for (var i = 0; i < 4 && Sheets.Top is { } top; i++)
            top.Back();
        if (Page != "tasks")
        {
            widget.ShowPage("tasks");
            CloseDay();
            Refresh(sliding: false);
        }
        ShowCalendars(false);
        ShowVisibility(false);
        ShowSettings(false);
        taskAdd.Focus();
    }

    void ShowSettings(bool shown)
    {
        if (shown)
        {
            CloseDay();  // (in reach above an open day as well)
            ForgetTicks();
            Motion.Cover(main, settings, ActualWidth);
        }
        else if (settings.Visibility == Visibility.Visible)
            Motion.Uncover(main, settings, ActualWidth, () => settings.Visibility = Visibility.Collapsed);
        (shown ? back : gear).Focus(FocusState.Programmatic);
    }

    void ShowVisibility(bool shown)
    {
        if (shown == (visibility != null))
            return;
        if (shown)
        {
            Children.Add(visibility = new VisibilityView(widget, () => ShowVisibility(false)));
            Motion.Cover(settings, visibility, ActualWidth);
            return;
        }
        var closed = visibility!;
        visibility = null;
        Motion.Uncover(settings, closed, ActualWidth, () => Children.Remove(closed));
        visibilityRow.Focus(FocusState.Programmatic);
    }

    // The background calendars, opened from the settings or from the month; back to where from
    void ShowCalendars(bool shown)
    {
        if (shown == (calendars != null))
            return;
        if (shown)
        {
            behindCalendars = settings.Visibility == Visibility.Visible && settings.IsHitTestVisible ? settings : main;
            CloseDay();
            calendars = new CalendarsView(widget, () => ShowCalendars(false));
            Children.Add(calendars);
            ForgetTicks();
            Motion.Cover(behindCalendars, calendars, ActualWidth);
            return;
        }
        var closed = calendars!;
        calendars = null;
        Motion.Uncover(behindCalendars, closed, ActualWidth, () => Children.Remove(closed));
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
            Foreground = Ui.Primary,
            OpacityTransition = Motion.Scalar(Motion.Change)
        };
        AutomationProperties.SetName(button, text);
        button.Click += (_, _) =>
        {
            // (the calendar open already: back to today)
            var again = page == "calendar" && ReferenceEquals(this.page, month);
            widget.ShowPage(page);
            CloseDay();
            if (again)
                month.Home();
            Refresh();
            button.StartBringIntoView();
            if (page == "calendar")
                month.FocusDay();
            else
                (page == "tasks" ? taskAdd : countdownAdd).Focus();
        };
        return button;
    }

    // ── filling ──────────────────────────────────────────────────

    void Refresh() => Refresh(sliding: true);

    void Refresh(bool sliding)
    {
        var tasks = Page == "tasks";
        var calendar = Page == "calendar" && store.Configured;
        foreach (var (page, tab) in tabs)
            tab.Opacity = page == Page ? 1 : 0.5;
        ShowPage(calendar ? month : Page == "countdowns" ? countdownPage : taskPage, sliding);
        if (calendar)
            month.Refresh();
        RefreshDay();
        taskAdd.Visibility = tasks || store.Configured ? Visibility.Visible : Visibility.Collapsed;
        taskAdd.IsHitTestVisible = countdownAdd.IsHitTestVisible = store.Configured;
        taskAdd.Opacity = countdownAdd.Opacity = store.Configured ? 1 : 0.5;

        ShowStatus();

        undo.Show(store.UndoText);
        dayUndo?.Show(store.UndoText);
        calendarsRow.Sub = Rules.CalendarsShown(store.Cache.Calendars, lang);

        if (!calendar)
            (Page == "countdowns" ? countdownPage : taskPage).Fill(!store.Configured ? []
                : tasks ? Rules.Listed(store.Rows).Select(TaskItem).ToList()
                : store.CountdownRows.Select(row => new RowItem(row.CountdownId, row.ToString(), () => CountdownRow(row))).ToList(),
                Texts.T(lang, !store.Configured ? "not_configured" : tasks ? "empty" : "countdowns_empty"), !store.Configured, quiet);
    }

    void Quietly(Action change)
    {
        quiet = true;
        try
        {
            change();
        }
        finally
        {
            quiet = false;
        }
    }

    // The ticked rows wait only while they are seen: then, and when a day of the calendar closes, they go
    void ForgetTicks()
    {
        waits.Clear();
        Quietly(() => store.DropTicks());
    }

    RowItem TaskItem((string Key, string Heading, Row? Row) one)
    {
        if (one.Row is not { } row)
            return new RowItem(one.Key, $"{store.Counts[one.Heading]}|{store.Collapsed.GetValueOrDefault(one.Heading)}",
                () => Header(one.Heading), header => UpdateHeader(header, one.Heading));
        return row.Stripe != "" ? new RowItem(row.Key, row.ToString(), () => EventRow(row.TaskId, row.Title, "", row.Date, row.Stripe))
            : TaskItem(new DayRow(row.Key, row.TaskId, row.Title, row.Note, row.Date, row.Tone, "", row.Done, false, true), waits);
    }

    RowItem DayItem(DayRow row) => row.Stripe != ""
        ? new RowItem(row.Key, row.ToString(), () => EventRow(row.TaskId, row.Title, row.Note, row.Date, row.Stripe, row.Dim))
        : TaskItem(row, null);

    RowItem TaskItem(DayRow row, Waiting? waiting) => new(row.Key, row.ToString(),
        () => new TaskRow(store, row, waiting, () => _ = widget.OpenTaskAsync(row.TaskId)), shown => ((TaskRow)shown).Update(row));

    // The page of the chosen tab comes from the side where its tab is; the list left behind is emptied
    void ShowPage(FrameworkElement next, bool sliding)
    {
        if (ReferenceEquals(page, next))
            return;
        var last = page;
        page = next;
        ForgetTicks();
        void Leave(UIElement one)
        {
            one.Visibility = Visibility.Collapsed;
            (one as ListPage)?.List.Clear();
            (one as WeeksView)?.Stop();
        }
        foreach (var other in pages.Children.Where(one => !ReferenceEquals(one, next) && (!sliding || !ReferenceEquals(one, last))))
            Leave(other);
        if (last != null && sliding)
        {
            Motion.Swap(last, next, Math.Sign(pages.Children.IndexOf(next) - pages.Children.IndexOf(last)), pages.ActualWidth, () => Leave(last));
            return;
        }
        Motion.Place(next, 0, 0, 1);
        next.IsHitTestVisible = true;
        next.Visibility = Visibility.Visible;
    }

    /// <summary>Over the end of the list for a few seconds: 'Dokončeno: Nákup   Vrátit zpět'; comes up from below and
    /// goes back.</summary>
    sealed class UndoBar : Grid
    {
        readonly TextBlock text = Ui.Text("", 13);

        public UndoBar(Store store, string lang)
        {
            ColumnSpacing = 8;
            ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            text.TextWrapping = TextWrapping.Wrap;
            text.MaxLines = 2;
            Children.Add(text);
            var take = new HyperlinkButton { Content = Texts.T(lang, "undo"), FontWeight = FontWeights.SemiBold, Padding = new Thickness(8, 4, 8, 4) };
            take.Click += (_, _) => store.TakeBack();
            SetColumn(take, 1);
            Children.Add(take);
            Background = Ui.Brush("SolidBackgroundFillColorQuarternaryBrush");
            BorderBrush = Ui.Divider;
            BorderThickness = new Thickness(1);
            CornerRadius = new CornerRadius(8);
            Padding = new Thickness(12, 4, 4, 4);
            VerticalAlignment = VerticalAlignment.Bottom;
            Visibility = Visibility.Collapsed;
        }

        public void Show(string said)
        {
            var shown = said != "";
            if (shown)  // (still written there while the bar goes away)
                text.Text = said;
            if (shown == IsHitTestVisible && shown == (Visibility == Visibility.Visible))
                return;
            if (shown && Visibility == Visibility.Collapsed)
                Motion.Place(this, 0, 20, 0);
            IsHitTestVisible = shown;
            if (shown)
                Visibility = Visibility.Visible;
            Motion.Move(this, 0, shown ? 0 : 20, shown ? 1 : 0, shown ? Motion.Appear : Motion.Vanish,
                () => Visibility = shown ? Visibility.Visible : Visibility.Collapsed);
        }
    }

    /// <summary>An add field with the list under it, or what stands there when it is empty.</summary>
    sealed class ListPage : Grid
    {
        public RowList List { get; } = new();
        readonly ScrollViewer scroller;
        readonly StackPanel empty = new() { Spacing = 12, VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(24, 0, 24, 0) };
        readonly TextBlock text = Ui.Wrapped("", 15, Ui.Secondary);
        readonly StackPanel help = new() { Spacing = 12 };

        public ListPage(Widget widget, QuickAdd add)
        {
            var lang = widget.Store.Lang;
            RowSpacing = 8;
            RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
            RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
            Children.Add(add);
            scroller = new ScrollViewer
            {
                Content = List,
                VerticalScrollBarVisibility = ScrollBarVisibility.Auto,
                HorizontalScrollBarVisibility = ScrollBarVisibility.Disabled
            };
            text.TextAlignment = TextAlignment.Center;
            text.IsTextSelectionEnabled = false;
            var more = Ui.Wrapped(Texts.T(lang, "not_configured_help"), 12, Ui.Tertiary);
            more.TextAlignment = TextAlignment.Center;
            var configure = new Button { Content = Texts.T(lang, "configure"), HorizontalAlignment = HorizontalAlignment.Center };
            configure.Click += (_, _) => _ = widget.OpenSettingsAsync();
            help.Children.Add(more);
            help.Children.Add(configure);
            empty.Children.Add(text);
            empty.Children.Add(help);
            empty.OpacityTransition = Motion.Scalar(Motion.Change);
            foreach (var part in new FrameworkElement[] { scroller, empty })
            {
                SetRow(part, 1);
                Children.Add(part);
            }
        }

        public void Fill(List<RowItem> items, string nothing, bool helped, bool quiet)
        {
            List.Fill(items, quiet);
            // (the last row fades away under the text)
            empty.Opacity = items.Count == 0 ? 1 : 0;
            empty.IsHitTestVisible = items.Count == 0;
            text.Text = items.Count == 0 ? nothing : "";
            help.Visibility = helped ? Visibility.Visible : Visibility.Collapsed;
        }
    }

    // ── an open day of the calendar ──────────────────────────────

    // The day, the field that adds to it, and what is on it, in a panel under the calendar. That stays in reach: another
    // day only changes what is in the panel (what is typed stays and goes with it), the same one again closes it
    void OpenDay(string opened)
    {
        if (daySheet != null && opened == day)
        {
            CloseDay();
            return;
        }
        ForgetTicks();
        day = opened;
        var name = rules.DayTitle(day, DateTimeOffset.Now, lang);
        if (daySheet is { } sheet && dayAdd != null)
        {
            sheet.Shown.Rename(name);
            dayAdd.ShowDay(day);
            RefreshDay(quiet: true);
            Motion.Place(dayList, 0, 0, 0);
            Motion.Move(dayList, 0, 0, 1, Motion.Change);
            dayAdd.Focus();
        }
        else
        {
            dayList = new RowList();
            var add = dayAdd = new QuickAdd(rules, lang, countdowns: false, day);
            add.Submitted += fields => store.Add(fields);
            add.Escaped += CloseDay;
            add.FormRequested += text =>
            {
                add.Focus();  // (the cursor comes back there)
                _ = widget.OpenNewTaskAsync(text, day, add.Reset);
            };
            dayUndo = new UndoBar(store, lang);
            RefreshDay();
            daySheet = Sheets.Open(new SheetContent(lang, name, dayList, add, dayUndo) { First = add.Input, Aside = true }, CloseDay);
        }
        PlaceDay();
    }

    void PlaceDay() => month.SetOpen(day, Sheets, Sheets.ActualHeight - Sheets.DayHeight);

    void CloseDay()
    {
        if (daySheet is not { } closed)
            return;
        daySheet = null;
        dayUndo = null;
        dayAdd = null;
        day = "";
        month.SetOpen("");
        ForgetTicks();
        Sheets.Close(closed);
    }

    void RefreshDay(bool quiet = false)
    {
        if (day == "")
            return;
        var rows = store.DayRows(day);
        dayList.Fill(rows.Count > 0 ? rows.Select(DayItem).ToList() : [new RowItem("nothing", "", () =>
        {
            var nothing = Ui.Text(Texts.T(lang, "nothing_planned"), 14, Ui.Secondary);
            nothing.HorizontalAlignment = HorizontalAlignment.Center;
            nothing.Margin = new Thickness(0, 24, 0, 0);
            return nothing;
        })], quiet);
    }

    // ── rows ─────────────────────────────────────────────────────

    // '⌄ Prošlé 1' above each group; a click folds the group away
    FrameworkElement Header(string group)
    {
        var panel = new StackPanel
        {
            Orientation = Orientation.Horizontal,
            Spacing = 6,
            Padding = new Thickness(4, 8, 4, 3),
            CornerRadius = new CornerRadius(4)
        };
        var color = group == "overdue" ? Ui.Critical : Ui.Secondary;
        // (one arrow, turned)
        var arrow = Ui.Icon(Ui.GlyphChevronRight, 10, color);
        arrow.Width = arrow.Height = 10;
        arrow.VerticalAlignment = VerticalAlignment.Center;
        arrow.CenterPoint = new System.Numerics.Vector3(5, 5, 0);
        arrow.Rotation = store.Collapsed.GetValueOrDefault(group) ? 0 : 90;
        arrow.RotationTransition = Motion.Scalar(Motion.Change);
        panel.Children.Add(arrow);
        var name = Texts.T(lang, "group_" + group);
        panel.Children.Add(Ui.Text(name, 12, color, FontWeights.SemiBold));
        panel.Children.Add(Ui.Text("", 12, Ui.Tertiary));
        Ui.Pressable(panel, () => store.ToggleGroup(group));
        UpdateHeader(panel, group);
        return panel;
    }

    // Its count and which way the arrow points
    void UpdateHeader(FrameworkElement header, string group)
    {
        var parts = ((StackPanel)header).Children;
        parts[0].Rotation = store.Collapsed.GetValueOrDefault(group) ? 0 : 90;
        var n = store.Counts[group];
        ((TextBlock)parts[2]).Text = n > 0 ? n.ToString() : "";  // the user's own items only; a day with nothing but background events shows none
        var name = Texts.T(lang, "group_" + group);
        AutomationProperties.SetName(header, n > 0 ? name + " " + n : name);
    }

    static Grid RowGrid() => Shape(new Grid());

    internal static Grid Shape(Grid grid)
    {
        grid.MinHeight = 36;
        grid.Padding = new Thickness(6, 3, 6, 3);
        grid.ColumnSpacing = 10;
        grid.CornerRadius = new CornerRadius(4);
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

    internal static Brush DateBrush(string tone) => tone == "overdue" ? Ui.Critical : tone == "today" ? Ui.Accent : Ui.Secondary;

    internal static TextBlock DateText(string text)
    {
        var date = Ui.Text(text, 12, Ui.Secondary);
        Grid.SetColumn(date, 2);
        return date;
    }

    // A background event: a stripe in its calendar's colour, a dimmer title; a click shows its detail
    FrameworkElement EventRow(string key, string title, string note, string date, string color, bool over = false)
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
        return grid;
    }

    // A countdown: a round badge, the name with '28. 12. · bude 21' under it, the days left on the right
    FrameworkElement CountdownRow(CountdownRow row)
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
        return grid;
    }
}
