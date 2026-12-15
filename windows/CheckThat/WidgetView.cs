using CheckThat.Core;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Shapes;

namespace CheckThat;

/// <summary>
/// The widget's content, laid out like the Plasma widget: a bold Tasks / Countdowns switch
/// with a ⋯ menu, the add field, the rows by group (Overdue, Today, Tomorrow, Next 7 days,
/// Later, No date; a click on a heading folds it), and a status line at the bottom.
/// The rows are rebuilt from the store whenever what they show changed.
/// </summary>
sealed class WidgetView : Grid
{
    readonly Widget widget;
    readonly Store store;
    readonly Rules rules;
    readonly string lang;
    readonly Button tasksTab;
    readonly Button countdownsTab;
    readonly QuickAdd taskAdd;
    readonly QuickAdd countdownAdd;
    readonly ScrollViewer scroller;
    readonly StackPanel list = new() { Spacing = 0 };
    readonly StackPanel empty;
    readonly TextBlock emptyText;
    readonly UIElement emptyHelp;
    readonly TextBlock status;
    string signature = "";

    public WidgetView(Widget widget)
    {
        this.widget = widget;
        store = widget.Store;
        rules = widget.Rules;
        lang = store.Lang;
        Padding = new Thickness(12, 10, 12, 8);
        RowSpacing = 8;
        RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
        RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });

        // ── heading: Úkoly / Odpočty and ⋯ ──
        var heading = new Grid();
        heading.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        heading.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        var tabs = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 14, Padding = new Thickness(4, 0, 0, 0) };
        tasksTab = Tab(Texts.T(lang, "title"), "tasks");
        countdownsTab = Tab(Texts.T(lang, "title_countdowns"), "countdowns");
        tabs.Children.Add(tasksTab);
        tabs.Children.Add(countdownsTab);
        heading.Children.Add(tabs);
        var more = Ui.IconButton(Ui.GlyphMore, Texts.T(lang, "more"));
        more.Flyout = MoreMenu();
        SetColumn(more, 1);
        heading.Children.Add(more);
        Children.Add(heading);

        // ── the add fields ──
        taskAdd = new QuickAdd(rules, lang, countdowns: false);
        taskAdd.Submitted += fields => store.Add(fields);
        taskAdd.Done += widget.Dismiss;
        countdownAdd = new QuickAdd(rules, lang, countdowns: true);
        countdownAdd.CountdownRequested += name => _ = widget.OpenCountdownAsync(null, name, () => countdownAdd.Reset());
        SetRow(taskAdd, 1);
        SetRow(countdownAdd, 1);
        Children.Add(taskAdd);
        Children.Add(countdownAdd);

        // ── the list ──
        scroller = new ScrollViewer
        {
            Content = list,
            VerticalScrollBarVisibility = ScrollBarVisibility.Auto,
            HorizontalScrollBarVisibility = ScrollBarVisibility.Disabled
        };
        SetRow(scroller, 2);
        Children.Add(scroller);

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
        Children.Add(empty);

        status = Ui.Wrapped("", 12, Ui.Tertiary);
        status.IsTextSelectionEnabled = false;
        SetRow(status, 3);
        Children.Add(status);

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
            Refresh();
        }
        taskAdd.Focus();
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
            Refresh();
            (page == "tasks" ? taskAdd : countdownAdd).Focus();
        };
        return button;
    }

    MenuFlyout MoreMenu()
    {
        var menu = new MenuFlyout();
        var refresh = new MenuFlyoutItem { Text = Texts.T(lang, "refresh"), Icon = new FontIcon { Glyph = Ui.GlyphRefresh } };
        refresh.Click += (_, _) => _ = store.RefreshAsync();
        var settings = new MenuFlyoutItem { Text = Texts.T(lang, "configure"), Icon = new FontIcon { Glyph = Ui.GlyphSettings } };
        settings.Click += (_, _) => _ = widget.OpenSettingsAsync();
        var quit = new MenuFlyoutItem { Text = Texts.T(lang, "quit"), Icon = new FontIcon { Glyph = Ui.GlyphClose } };
        quit.Click += (_, _) => widget.Quit();
        menu.Opening += (_, _) =>
        {
            refresh.IsEnabled = store.Configured;
            refresh.Text = store.LastUpdate != "" ? Texts.T(lang, "updated", "time", store.LastUpdate) : Texts.T(lang, "refresh");
        };
        menu.Items.Add(refresh);
        menu.Items.Add(settings);
        menu.Items.Add(new MenuFlyoutSeparator());
        menu.Items.Add(quit);
        return menu;
    }

    // ── rebuilding ───────────────────────────────────────────────

    void Refresh()
    {
        var tasks = Page == "tasks";
        tasksTab.Foreground = tasks ? Ui.Primary : Ui.Tertiary;
        countdownsTab.Foreground = tasks ? Ui.Tertiary : Ui.Primary;
        taskAdd.Visibility = tasks ? Visibility.Visible : Visibility.Collapsed;
        countdownAdd.Visibility = tasks ? Visibility.Collapsed : Visibility.Visible;
        taskAdd.IsHitTestVisible = countdownAdd.IsHitTestVisible = store.Configured;
        taskAdd.Opacity = countdownAdd.Opacity = store.Configured ? 1 : 0.5;

        var count = tasks ? store.Rows.Count : store.CountdownRows.Count;
        empty.Visibility = count == 0 ? Visibility.Visible : Visibility.Collapsed;
        scroller.Visibility = count == 0 ? Visibility.Collapsed : Visibility.Visible;
        emptyText.Text = Texts.T(lang, !store.Configured ? "not_configured" : tasks ? "empty" : "countdowns_empty");
        emptyHelp.Visibility = store.Configured ? Visibility.Collapsed : Visibility.Visible;

        status.Text = store.StatusText;
        status.Visibility = store.StatusText != "" ? Visibility.Visible : Visibility.Collapsed;
        status.Foreground = store.Error != "" && !store.Offline && store.Notice == "" ? Ui.Critical : Ui.Tertiary;

        // The rows only when what they show changed (keeps the scroll position and the hover)
        var next = Page + "|" + string.Join("\n", tasks
            ? store.Rows.Select(r => $"{r.TaskId}|{r.Title}|{r.Date}|{r.Tone}|{r.Note}|{r.Group}|{r.Stripe}|{r.Placeholder}|{store.Counts[r.Group]}")
            : store.CountdownRows.Select(r => $"{r.CountdownId}|{r.Name}|{r.Sub}|{r.Days}|{r.Word}|{r.Birthday}"));
        if (next == signature)
            return;
        signature = next;
        list.Children.Clear();
        if (tasks)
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
                    list.Children.Add(row.Stripe != "" ? EventRow(row) : TaskRow(row));
            }
        }
        else
        {
            foreach (var row in store.CountdownRows)
                list.Children.Add(CountdownRow(row));
        }
    }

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
        Ui.HoverHighlight(panel);
        var color = group == "overdue" ? Ui.Critical : Ui.Secondary;
        panel.Children.Add(Ui.Icon(folded ? Ui.GlyphChevronRight : Ui.GlyphChevronDown, 10, color));
        var name = Texts.T(lang, "group_" + group);
        panel.Children.Add(Ui.Text(name, 12, color, FontWeights.SemiBold));
        var n = store.Counts[group];
        if (n > 0)  // the user's own items only; a day with nothing but background events shows none
            panel.Children.Add(Ui.Text(n.ToString(), 12, Ui.Tertiary));
        AutomationProperties.SetName(panel, n > 0 ? name + " " + n : name);
        panel.Tapped += (_, _) => store.ToggleGroup(group);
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
        Ui.HoverHighlight(grid);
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

    static TextBlock DateText(Row row)
    {
        var date = Ui.Text(row.Date, 12, row.Tone == "overdue" ? Ui.Critical : row.Tone == "today" ? Ui.Accent : Ui.Secondary);
        Grid.SetColumn(date, 2);
        return date;
    }

    // An item: the check box ticks, the rest of the row opens the edit window
    UIElement TaskRow(Row row)
    {
        var grid = RowGrid();
        var check = new CheckBox
        {
            MinWidth = 0,
            MinHeight = 0,
            Padding = new Thickness(0),
            VerticalAlignment = VerticalAlignment.Center,
        };
        AutomationProperties.SetName(check, Texts.T(lang, "mark_done") + ": " + row.Title);
        ToolTipService.SetToolTip(check, Texts.T(lang, "mark_done"));
        check.Checked += (_, _) => _ = store.CompleteAsync(row.TaskId);
        check.Tapped += (_, e) => e.Handled = true;
        grid.Children.Add(check);
        grid.Children.Add(Titles(row.Title, row.Note, Ui.Primary));
        grid.Children.Add(DateText(row));
        AutomationProperties.SetName(grid, row.Title + (row.Date != "" ? ", " + row.Date : ""));
        grid.Tapped += (_, _) => _ = widget.OpenTaskAsync(row.TaskId);
        return grid;
    }

    // A background event: a stripe in its calendar's colour, a dimmer title; a click shows its detail
    UIElement EventRow(Row row)
    {
        var grid = RowGrid();
        var stripe = new Rectangle
        {
            Width = 4,
            Height = 18,
            RadiusX = 2,
            RadiusY = 2,
            Fill = Ui.Color(row.Stripe),
            HorizontalAlignment = HorizontalAlignment.Center,
            VerticalAlignment = VerticalAlignment.Center
        };
        grid.Children.Add(stripe);
        grid.Children.Add(Titles(row.Title, "", Ui.Secondary));
        grid.Children.Add(DateText(row));
        AutomationProperties.SetName(grid, row.Title + ", " + row.Date);
        grid.Tapped += (_, _) => _ = widget.OpenEventAsync(row.TaskId);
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
        grid.Tapped += (_, _) => _ = widget.OpenCountdownAsync(row.CountdownId, "", null);
        return grid;
    }
}
