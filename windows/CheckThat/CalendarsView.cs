using System.Text;
using CheckThat.Core;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Shapes;
using Windows.System;

namespace CheckThat;

/// <summary>
/// The background calendars, in place of the lists: their state, a switch to show each, their order
/// (drag the handle, or the up and down arrows on it), and the form to add or edit one, from an
/// address or from an .ics file. They are kept on the server, so nothing here works without a connection.
/// </summary>
sealed class CalendarsView : Grid
{
    readonly Widget widget;
    readonly Store store;
    readonly Rules rules;
    readonly string lang;
    readonly Action close;

    readonly Grid listPage = Page();
    readonly StackPanel list = new();
    readonly TextBlock shownText = Ui.Text("", 12, Ui.Tertiary);
    readonly TextBlock problem = Ui.Wrapped("", 12, Ui.Critical);
    readonly TextBlock hint = Ui.Wrapped("", 12, Ui.Tertiary);
    readonly Button add;
    string signature = "";
    FrameworkElement? dragged;
    Form? form;

    public CalendarsView(Widget widget, Action close)
    {
        this.widget = widget;
        this.close = close;
        store = widget.Store;
        rules = widget.Rules;
        lang = store.Lang;

        listPage.Children.Add(Head(lang, Texts.T(lang, "background"), close, shownText));
        var content = new StackPanel { Spacing = 8 };
        foreach (var part in new UIElement[] { problem, list, hint })
            content.Children.Add(part);
        problem.IsTextSelectionEnabled = hint.IsTextSelectionEnabled = false;
        problem.Visibility = Visibility.Collapsed;
        listPage.Children.Add(Scroll(content));
        add = new Button { HorizontalAlignment = HorizontalAlignment.Stretch, Content = WithIcon(Ui.GlyphAdd, Texts.T(lang, "add_calendar")) };
        AutomationProperties.SetName(add, Texts.T(lang, "add_calendar"));
        add.Click += (_, _) => Open("");
        SetRow(add, 2);
        listPage.Children.Add(add);
        Children.Add(listPage);

        KeyDown += (_, e) =>
        {
            if (e.Key != VirtualKey.Escape)
                return;
            e.Handled = true;
            if (form != null)
                form.Back();
            else
                close();
        };
        store.Changed += Refresh;
        Unloaded += (_, _) => store.Changed -= Refresh;
        Loaded += (_, _) => add.Focus(FocusState.Programmatic);
        Refresh();
    }

    // ── shared by both pages ─────────────────────────────────────

    // The head, what scrolls, and the buttons at the bottom
    internal static Grid Page()
    {
        var page = new Grid { RowSpacing = 8 };
        page.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        page.RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
        page.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        return page;
    }

    internal static Grid Head(string lang, string title, Action goBack, TextBlock? under = null)
    {
        var head = new Grid { ColumnSpacing = 8 };
        head.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        head.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        var back = Ui.IconButton(Ui.GlyphBack, Texts.T(lang, "back"));
        back.Click += (_, _) => goBack();
        head.Children.Add(back);
        var texts = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
        texts.Children.Add(Ui.Text(title, under != null ? 18 : 20, Ui.Primary, FontWeights.SemiBold));
        if (under != null)
            texts.Children.Add(under);
        SetColumn(texts, 1);
        head.Children.Add(texts);
        return head;
    }

    internal static ScrollViewer Scroll(UIElement content)
    {
        var scroll = new ScrollViewer
        {
            Content = content,
            VerticalScrollBarVisibility = ScrollBarVisibility.Auto,
            HorizontalScrollBarVisibility = ScrollBarVisibility.Disabled
        };
        SetRow(scroll, 1);
        return scroll;
    }

    static StackPanel WithIcon(string glyph, string text)
    {
        var panel = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 8 };
        panel.Children.Add(Ui.Icon(glyph, 14));
        panel.Children.Add(Ui.Text(text));
        return panel;
    }

    static Visibility When(bool shown) => shown ? Visibility.Visible : Visibility.Collapsed;

    (string Field, string Text) Said(Store.Problem refused) => Rules.CalendarProblem(refused.Status, refused.Text, refused.Code, lang);

    // ── the list ─────────────────────────────────────────────────

    void Refresh() => Fill(false);

    void Fill(bool always)
    {
        var rows = rules.CalendarRows(store.Cache.Calendars, DateTimeOffset.Now, lang);
        var next = string.Join("\n", rows);
        if (dragged != null || !always && next == signature && list.Children.Count > 0)
            return;
        signature = next;
        // The keyboard stays on the same part of the same row
        var focused = XamlRoot != null ? FocusManager.GetFocusedElement(XamlRoot) as FrameworkElement : null;
        var tag = focused?.Tag as string;
        list.Children.Clear();
        foreach (var row in rows)
            list.Children.Add(Row(row));
        if (tag != null)
            list.Children.Cast<Grid>().SelectMany(row => row.Children).OfType<Control>().Concat<UIElement>(
                    list.Children.Cast<Grid>().Select(row => row.Children[0]))
                .FirstOrDefault(part => ((FrameworkElement)part).Tag as string == tag)?.Focus(FocusState.Keyboard);
        shownText.Text = Rules.CalendarsShown(store.Cache.Calendars, lang);
        hint.Text = rows.Count > 0 ? Texts.T(lang, "calendars_hint")
            : Texts.T(lang, "connect_calendar") + "\n\n" + Texts.T(lang, "background_intro");
    }

    Grid Row(CalendarRow row)
    {
        var grid = new Grid { ColumnSpacing = 4, BorderBrush = Ui.Divider, BorderThickness = new Thickness(0, 0, 0, 1), Padding = new Thickness(0, 2, 0, 2) };
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

        var handle = new Grid { Width = 28, Height = 36, CornerRadius = new CornerRadius(4), IsTabStop = true, UseSystemFocusVisuals = true, Tag = "handle " + row.CalendarId };
        handle.Children.Add(Ui.DragIcon(16));
        Ui.HoverHighlight(handle);
        AutomationProperties.SetName(handle, $"{row.Name}: {Texts.T(lang, "move_up")} (↑), {Texts.T(lang, "move_down")} (↓)");
        handle.KeyDown += (_, e) =>
        {
            var step = e.Key == VirtualKey.Up ? -1 : e.Key == VirtualKey.Down ? 1 : 0;
            if (step == 0)
                return;
            e.Handled = true;
            Move(row.CalendarId, list.Children.IndexOf(grid) + step);
        };
        Dragging(handle, grid, row.CalendarId);
        grid.Children.Add(handle);

        var texts = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
        texts.Children.Add(Ui.Text(row.Name, 14, row.Shown ? Ui.Primary : Ui.Tertiary));
        var state = Ui.Wrapped(row.State, 12, row.Failed ? Ui.Critical : Ui.Tertiary);
        state.IsTextSelectionEnabled = false;
        state.Visibility = When(row.State != "");
        texts.Children.Add(state);
        var name = new Grid { ColumnSpacing = 10 };
        name.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        name.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        name.Children.Add(new Ellipse { Width = 12, Height = 12, Fill = Ui.Color(row.Color), Opacity = row.Shown ? 1 : 0.45, VerticalAlignment = VerticalAlignment.Center });
        SetColumn(texts, 1);
        name.Children.Add(texts);
        var open = new Button
        {
            Content = name,
            HorizontalAlignment = HorizontalAlignment.Stretch,
            HorizontalContentAlignment = HorizontalAlignment.Stretch,
            Background = Ui.Transparent,
            BorderThickness = new Thickness(0),
            Padding = new Thickness(6),
            Tag = "open " + row.CalendarId
        };
        AutomationProperties.SetName(open, row.Name + ", " + row.State);
        open.Click += (_, _) => Open(row.CalendarId);
        SetColumn(open, 1);
        grid.Children.Add(open);

        var shown = new ToggleSwitch { IsOn = row.Shown, OnContent = "", OffContent = "", MinWidth = 0, Tag = "shown " + row.CalendarId };
        AutomationProperties.SetName(shown, Texts.T(lang, "show_calendar", "name", row.Name));
        shown.Toggled += async (_, _) => Failed(await store.SetCalendarShownAsync(row.CalendarId, shown.IsOn));
        SetColumn(shown, 2);
        grid.Children.Add(shown);
        return grid;
    }

    // Dragged by the handle, the row takes the place under the pointer; the order is sent on release
    void Dragging(Grid handle, Grid row, string id)
    {
        handle.ManipulationMode = ManipulationModes.TranslateY;
        handle.ManipulationStarting += (_, e) =>
        {
            e.Container = list;
            dragged = row;
            row.Opacity = 0.7;
        };
        handle.ManipulationDelta += (_, e) =>
        {
            e.Handled = true;
            var at = list.Children.IndexOf(row);
            var to = 0;
            for (var bottom = 0.0; to < list.Children.Count - 1; to++)
            {
                bottom += ((FrameworkElement)list.Children[to]).ActualHeight;
                if (e.Position.Y < bottom)
                    break;
            }
            // The others move around it: taken out of the list, it would lose the pointer
            while (at != to)
            {
                var step = to > at ? 1 : -1;
                var other = list.Children[at + step];
                list.Children.RemoveAt(at + step);
                list.Children.Insert(at, other);
                at += step;
            }
        };
        void End()
        {
            if (dragged != row)
                return;
            dragged = null;
            row.Opacity = 1;
            Move(id, list.Children.IndexOf(row));
        }
        handle.ManipulationCompleted += (_, _) => End();
        handle.PointerReleased += (_, _) => DispatcherQueue.TryEnqueue(End);  // (a press without a move)
        handle.PointerCanceled += (_, _) => DispatcherQueue.TryEnqueue(End);
        handle.Unloaded += (_, _) => dragged = dragged == row ? null : dragged;
    }

    async void Move(string id, int to)
    {
        if (Rules.MovedCalendar(store.Cache.Calendars, id, to) is { } ids)
            Failed(await store.OrderCalendarsAsync(ids));
        else
            Refresh();  // (what changed during the drag)
    }

    void Failed(Store.Problem? refused)
    {
        problem.Text = refused != null ? Said(refused).Text : "";
        problem.Visibility = When(refused != null);
        if (refused != null)
            Fill(true);  // (the switch back as it was)
    }

    // ── the form ─────────────────────────────────────────────────

    void Open(string id)
    {
        problem.Visibility = Visibility.Collapsed;
        form = new Form(this, id);
        listPage.Visibility = Visibility.Collapsed;
        Children.Add(form);
    }

    void CloseForm()
    {
        if (form == null)
            return;
        Children.Remove(form);
        form = null;
        listPage.Visibility = Visibility.Visible;
        add.Focus(FocusState.Programmatic);
    }

    // What the server refuses is written at the field it is about, and the form stays filled in
    sealed class Form : Grid
    {
        readonly CalendarsView view;
        readonly string id;
        readonly string lang;
        CalendarForm form;
        string file = "";
        bool busy, asking;

        readonly ToggleButton fromAddress, fromFile;
        readonly TextBox url, name;
        readonly Button choose = new() { HorizontalAlignment = HorizontalAlignment.Stretch };
        readonly TextBlock sourceNote = Note(), nameNote = Note(), colorNote = Note(), generalNote = Note();
        readonly List<(CalendarColor Color, Button Button)> colors = [];
        readonly Rectangle stripe = new() { Width = 4, Height = 18, RadiusX = 2, RadiusY = 2 };
        readonly StackPanel actions = new() { Spacing = 6 };
        readonly Grid buttons = new() { ColumnSpacing = 8 };
        readonly Button save = new() { HorizontalAlignment = HorizontalAlignment.Stretch };
        readonly ProgressBar progress = new() { IsIndeterminate = true, Visibility = Visibility.Collapsed };

        static TextBlock Note()
        {
            var note = Ui.Wrapped("", 12, Ui.Tertiary);
            note.IsTextSelectionEnabled = false;
            note.Visibility = Visibility.Collapsed;
            return note;
        }

        public Form(CalendarsView view, string id)
        {
            this.view = view;
            this.id = id;
            lang = view.lang;
            var calendars = view.store.Cache.Calendars;
            form = Rules.CalendarForm(calendars, id);
            RowSpacing = 8;
            RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
            RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
            RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
            Children.Add(Head(lang, Texts.T(lang, id == "" ? "add_calendar" : "edit_calendar"), Back));

            var sources = Halves();
            fromAddress = Source("from_address", false);
            fromFile = Source("from_file", true);
            SetColumn(fromFile, 1);
            sources.Children.Add(fromAddress);
            sources.Children.Add(fromFile);
            sources.Visibility = When(id == "");

            url = new TextBox { Header = Texts.T(lang, "calendar_url"), PlaceholderText = "https://…/calendar.ics", Text = form.Url };
            url.TextChanged += (_, _) => Change(form with { Url = url.Text });
            choose.Click += (_, _) => _ = ChooseAsync();
            name = new TextBox
            {
                Header = Texts.T(lang, "name"),
                PlaceholderText = id == "" ? Texts.T(lang, "name_from_calendar") : "",
                Text = form.Name,
                MaxLength = 100
            };
            name.TextChanged += (_, _) => Change(form with { Name = name.Text });
            foreach (var field in new[] { url, name })
                field.KeyDown += (_, e) =>
                {
                    if (e.Key != VirtualKey.Enter)
                        return;
                    e.Handled = true;
                    if (!asking)
                        _ = SaveAsync();
                };

            var sample = new Grid { ColumnSpacing = 10, Padding = new Thickness(10, 8, 10, 8), CornerRadius = new CornerRadius(4), Background = Ui.Hover };
            sample.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            sample.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            sample.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            var title = Ui.Text(Texts.T(lang, "sample_event"), 14, Ui.Secondary);
            var time = Ui.Text("9:15–10:45", 12, Ui.Secondary);
            SetColumn(title, 1);
            SetColumn(time, 2);
            foreach (var part in new UIElement[] { stripe, title, time })
                sample.Children.Add(part);

            var panel = new StackPanel { Spacing = 8, Padding = new Thickness(0, 0, 12, 0) };
            foreach (var part in new UIElement[] { sources, url, choose, sourceNote, name, nameNote, Ui.Text(Texts.T(lang, "color")),
                         Colors(calendars.GetValueOrDefault(id)), colorNote, sample, actions, generalNote })
                panel.Children.Add(part);
            Children.Add(Scroll(panel));

            buttons.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            buttons.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            save.Content = Texts.T(lang, id == "" ? "add" : "save");
            save.Style = (Style)Application.Current.Resources["AccentButtonStyle"];
            save.Click += (_, _) => _ = SaveAsync();
            var cancel = Wide("cancel", Back);
            SetColumn(cancel, 1);
            buttons.Children.Add(save);
            buttons.Children.Add(cancel);
            SetRow(buttons, 2);
            Children.Add(buttons);
            progress.VerticalAlignment = VerticalAlignment.Top;
            SetRow(progress, 2);
            Children.Add(progress);

            if (id != "")
                ShowActions();
            Say(null);
            Show();
            Loaded += (_, _) =>
            {
                var first = id == "" ? url : name;
                first.Focus(FocusState.Programmatic);
                first.Select(first.Text.Length, 0);
            };
        }

        static Grid Halves()
        {
            var grid = new Grid { ColumnSpacing = 6 };
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            return grid;
        }

        ToggleButton Source(string text, bool file)
        {
            var button = new ToggleButton { Content = Texts.T(lang, text), HorizontalAlignment = HorizontalAlignment.Stretch };
            button.Click += (_, _) =>
            {
                Change(form with { FromFile = file });
                Say(null);
            };
            return button;
        }

        Button Wide(string text, Action click)
        {
            var button = new Button { Content = Texts.T(lang, text), HorizontalAlignment = HorizontalAlignment.Stretch };
            button.Click += (_, _) => click();
            return button;
        }

        // Eight in a row; one stop for Tab, then the arrows and Space
        Grid Colors(System.Text.Json.Nodes.JsonObject? calendar)
        {
            const int columns = 8;
            var grid = new Grid { TabFocusNavigation = KeyboardNavigationMode.Once, XYFocusKeyboardNavigation = XYFocusKeyboardNavigationMode.Enabled };
            for (var i = 0; i < columns; i++)
                grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            foreach (var color in Rules.CalendarColors(calendar, lang))
            {
                var at = colors.Count;
                if (at % columns == 0)
                    grid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
                var button = new Button
                {
                    Content = new Ellipse { Width = 22, Height = 22, Fill = Ui.Color(color.Color) },
                    Width = 32,
                    Height = 32,
                    Padding = new Thickness(0),
                    CornerRadius = new CornerRadius(16),
                    Background = Ui.Transparent,
                    BorderThickness = new Thickness(2),
                    HorizontalAlignment = HorizontalAlignment.Center
                };
                ToolTipService.SetToolTip(button, color.Name);
                button.Click += (_, _) => Change(form with { Color = color.Color, Palette = color.Palette });
                SetColumn(button, at % columns);
                SetRow(button, at / columns);
                grid.Children.Add(button);
                colors.Add((color, button));
            }
            return grid;
        }

        void Change(CalendarForm next)
        {
            form = next;
            Show();
        }

        void Show()
        {
            fromAddress.IsChecked = !form.FromFile;
            fromFile.IsChecked = form.FromFile;
            url.Visibility = When(!form.FromFile);
            choose.Visibility = When(id == "" && form.FromFile);
            var text = form.FileName != "" ? form.FileName : Texts.T(lang, "pick_file");
            choose.Content = Ui.Text(text);
            AutomationProperties.SetName(choose, text);
            foreach (var (color, button) in colors)
            {
                var on = Rules.SameColor(color.Color, color.Palette, form);
                button.BorderBrush = on ? Ui.Primary : Ui.Transparent;
                AutomationProperties.SetName(button, color.Name + (on ? " ✓" : ""));
            }
            stripe.Fill = Ui.Color(form.Color);
            save.IsEnabled = !busy && Rules.CalendarFormReady(form);
            choose.IsEnabled = !busy;
            foreach (var button in actions.Children.OfType<Button>())
                button.IsEnabled = !busy;
            progress.Visibility = When(busy);
        }

        // What was refused, at the field it is about; null clears it
        void Say((string Field, string Text)? problem)
        {
            void At(TextBlock note, string field, string hint = "")
            {
                var wrong = problem?.Field == field;
                note.Text = wrong ? problem!.Value.Text : hint;
                note.Foreground = wrong ? Ui.Critical : Ui.Tertiary;
                note.Visibility = When(note.Text != "");
                if (wrong)
                    note.StartBringIntoView();
            }
            At(sourceNote, "source", !form.FromFile ? Texts.T(lang, "calendar_url_hint") : id == "" ? Texts.T(lang, "file_hint") : "");
            At(nameNote, "name");
            At(colorNote, "color");
            At(generalNote, "");
        }

        // The form stays as it is unless it went well
        async Task<bool> SendAsync(Func<Task<Store.Problem?>> call)
        {
            if (busy)
                return false;
            busy = true;
            Say(null);
            Show();
            var refused = await call();
            busy = false;
            Show();
            if (refused != null)
                Say(view.Said(refused));
            return refused == null && view.form == this;
        }

        async Task SaveAsync()
        {
            if (busy || !Rules.CalendarFormReady(form))
                return;
            if (id == "")
            {
                if (await SendAsync(() => view.store.AddCalendarAsync(form, file)))
                    view.CloseForm();
                return;
            }
            var changes = view.store.Cache.Calendars.TryGetValue(id, out var now) ? Rules.CalendarChanges(form, now) : [];
            if (changes.Count == 0 || await SendAsync(() => view.store.ChangeCalendarAsync(id, changes)))
                view.CloseForm();
        }

        // The system's window for a file; closed without choosing, nothing changes
        async Task ChooseAsync()
        {
            string text, fileName;
            try
            {
                var picked = await view.widget.PickCalendarFileAsync();
                if (picked == null)
                    return;
                fileName = picked.Name;
                if ((await picked.GetBasicPropertiesAsync()).Size > Rules.MaxCalendarSize)
                {
                    Say(Rules.CalendarProblem(413, "", "too_large", lang));
                    return;
                }
                using var reader = new StreamReader(await picked.OpenStreamForReadAsync(), Encoding.UTF8);
                text = await reader.ReadToEndAsync();
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException or System.Runtime.InteropServices.COMException)
            {
                Say(("source", Texts.T(lang, "calendar_error_other")));
                return;
            }
            if (id == "")
            {
                file = text;
                Say(null);
                Change(form with { FileName = fileName });
                if (name.Text.Trim() == "")
                    name.Text = Rules.CalendarNameOf(text, fileName);
                return;
            }
            async void Replace()
            {
                if (!await SendAsync(() => view.store.UploadCalendarAsync(id, text)))
                    return;
                Change(form with { FromFile = true });
                Say(null);
                ShowActions();
            }
            // The downloads from its address end with that: not without asking
            if (form.FromFile)
                Replace();
            else
                Ask(Texts.T(lang, "replace_address"), "upload_newer", Replace);
        }

        void ShowActions()
        {
            asking = false;
            buttons.Visibility = Visibility.Visible;
            actions.Children.Clear();
            if (!form.FromFile)
                actions.Children.Add(Wide("refresh_now", () => _ = SendAsync(() => view.store.RefreshCalendarAsync(id))));
            actions.Children.Add(Wide("upload_newer", () => _ = ChooseAsync()));
            actions.Children.Add(Wide("delete", () => Ask(
                Texts.T(lang, "delete_calendars", "n", 1) + " " + Texts.T(lang, "delete_calendars_hint"), "delete", async () =>
                {
                    if (await SendAsync(() => view.store.DeleteCalendarAsync(id)))
                        view.CloseForm();
                })));
        }

        void Ask(string question, string yes, Action run)
        {
            asking = true;
            buttons.Visibility = Visibility.Collapsed;
            actions.Children.Clear();
            var text = Ui.Wrapped(question);
            text.IsTextSelectionEnabled = false;
            actions.Children.Add(text);
            actions.Children.Add(Wide(yes, () =>
            {
                ShowActions();
                run();
            }));
            var no = Wide("cancel", Back);
            no.Loaded += (_, _) =>
            {
                no.Focus(FocusState.Programmatic);
                no.StartBringIntoView();
            };
            actions.Children.Add(no);
        }

        /// <summary>Esc and the arrow back: from a question to the form, from the form to the list.</summary>
        public void Back()
        {
            if (!asking)
            {
                view.CloseForm();
                return;
            }
            ShowActions();
            ((Button)actions.Children[0]).Focus(FocusState.Programmatic);
        }
    }
}
