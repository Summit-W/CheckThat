using CheckThat.Core;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Windows.Foundation;

namespace CheckThat;

/// <summary>What a panel holds: its name, what scrolls, something above and over that, and the buttons at the bottom.</summary>
sealed class SheetContent : Grid
{
    /// <summary>What the keyboard starts on.</summary>
    public Control? First { get; init; }
    /// <summary>A click above the panel doesn't throw it away.</summary>
    public Func<bool> Unsaved { get; init; } = () => false;
    /// <summary>Esc closes what is unfolded first; true when something was.</summary>
    public Func<bool> Fold { get; init; } = () => false;
    /// <summary>Enter in a field of one line.</summary>
    public Action? Enter { get; init; }
    public Button Cross { get; }
    /// <summary>What is above the panel stays in reach (an open day under the calendar): it isn't darker, the height is the
    /// same whatever is in it, and pulled down by its heading it closes.</summary>
    public bool Aside { get; init; }
    internal Grid Head { get; }

    readonly TextBlock title;
    readonly ScrollViewer scroll;

    public SheetContent(string lang, string name, UIElement body, UIElement? above, UIElement? over, params Button[] buttons)
    {
        RowSpacing = 10;
        foreach (var height in new[] { GridLength.Auto, GridLength.Auto, new GridLength(1, GridUnitType.Star), GridLength.Auto })
            RowDefinitions.Add(new RowDefinition { Height = height });
        var head = Head = new Grid { ColumnSpacing = 8, Background = Ui.Transparent };
        head.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        head.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        title = Ui.Wrapped(name, 16);
        title.IsTextSelectionEnabled = false;
        title.FontWeight = FontWeights.SemiBold;
        title.VerticalAlignment = VerticalAlignment.Center;
        head.Children.Add(title);
        Cross = Ui.IconButton(Ui.Icon(Ui.GlyphClose, 12), Texts.T(lang, "close"));
        Cross.VerticalAlignment = VerticalAlignment.Top;
        SetColumn(Cross, 1);
        head.Children.Add(Cross);
        Children.Add(head);
        if (above is FrameworkElement top)
        {
            SetRow(top, 1);
            Children.Add(top);
        }
        // (what scrolls doesn't tell the panel that it has changed its height)
        if (body is FrameworkElement inside)
        {
            inside.VerticalAlignment = VerticalAlignment.Top;
            inside.SizeChanged += (_, _) => (Parent as Panel)?.InvalidateMeasure();
        }
        // (the bar of the scrolling stands beside what scrolls)
        scroll = new ScrollViewer
        {
            Content = body,
            VerticalScrollBarVisibility = ScrollBarVisibility.Auto,
            HorizontalScrollBarVisibility = ScrollBarVisibility.Disabled,
            Padding = new Thickness(0, 0, 12, 0),
            Margin = new Thickness(0, 0, -12, 0)
        };
        SetRow(scroll, 2);
        Children.Add(scroll);
        if (over is FrameworkElement bar)
        {
            SetRow(bar, 2);
            Children.Add(bar);
        }
        if (buttons.Length > 0)
        {
            var row = new SheetButtons();
            foreach (var button in buttons)
                row.Children.Add(button);
            SetRow(row, 3);
            Children.Add(row);
        }
    }

    /// <summary>Something else is in it: its name, from the top.</summary>
    public void Rename(string name)
    {
        title.Text = name;
        scroll.ChangeView(null, 0, null, disableAnimation: true);
    }
}

/// <summary>The buttons at the bottom: side by side and equally wide, or under each other when their whole texts
/// don't fit so.</summary>
sealed class SheetButtons : Panel
{
    const double Gap = 8;
    bool stacked;

    protected override Size MeasureOverride(Size available)
    {
        double widest = 0, highest = 0;
        foreach (var button in Children)
        {
            button.Measure(new Size(double.PositiveInfinity, double.PositiveInfinity));
            widest = Math.Max(widest, button.DesiredSize.Width);
            highest = Math.Max(highest, button.DesiredSize.Height);
        }
        var n = Children.Count;
        stacked = n * (widest + Gap) - Gap > available.Width;
        return new Size(double.IsInfinity(available.Width) ? n * (widest + Gap) - Gap : available.Width,
            stacked ? n * (highest + Gap) - Gap : highest);
    }

    protected override Size ArrangeOverride(Size final)
    {
        var n = Children.Count;
        var width = stacked ? final.Width : (final.Width - (n - 1) * Gap) / n;
        var height = stacked ? (final.Height - (n - 1) * Gap) / n : final.Height;
        for (var i = 0; i < n; i++)
            Children[i].Arrange(stacked ? new Rect(0, i * (height + Gap), width, height) : new Rect(i * (width + Gap), 0, width, height));
        return final;
    }

    public static Button Button(string text, Action press, string? style = null)
    {
        var button = new Button { Content = text, HorizontalAlignment = HorizontalAlignment.Stretch, VerticalAlignment = VerticalAlignment.Stretch };
        if (style != null)
            button.Style = (Style)Application.Current.Resources[style];
        button.Click += (_, _) => press();
        return button;
    }
}

/// <summary>
/// The panels from below that everything in the widget opens in (docs/design/desktop/vysouvaci-panel.html), the same
/// as in the other widgets: as tall as what is in them, in a low widget over all of it, each over the one before it.
/// The widget's window cuts off what hasn't come up yet.
/// </summary>
sealed class Sheets : Grid
{
    /// <summary>Asks to be as tall as what it holds, and says when that changes.</summary>
    internal sealed class Holder(Action changed) : Panel
    {
        public double Natural { get; private set; }

        protected override Size MeasureOverride(Size available)
        {
            var child = Children[^1];
            child.Measure(new Size(available.Width, double.PositiveInfinity));
            if (child.DesiredSize.Height != Natural)
            {
                Natural = child.DesiredSize.Height;
                DispatcherQueue.TryEnqueue(() => changed());
            }
            child.Measure(available);
            return new Size(available.Width, double.IsInfinity(available.Height) ? Natural : available.Height);
        }

        protected override Size ArrangeOverride(Size final)
        {
            Children[^1].Arrange(new Rect(0, 0, final.Width, final.Height));
            return final;
        }
    }

    public sealed class Sheet
    {
        internal required Grid Layer;
        internal required Border Smoke;
        internal required Border Panel;
        internal required Holder Holder;
        internal Control? From;
        internal double Height, Start, Goal;
        internal long Since;
        internal bool Open, Closing;
        public required SheetContent Shown { get; internal set; }
        public required Action Back { get; internal set; }
    }

    static readonly Thickness Inside = new(16, 12, 16, 16);
    readonly List<Sheet> sheets = [];
    readonly Action nowhere;
    double line;
    bool following;

    /// <param name="nowhere">Takes the keyboard when what the last panel was opened from isn't there any more.</param>
    public Sheets(Action nowhere)
    {
        this.nowhere = nowhere;
        SizeChanged += (_, _) => Fit();
        Unloaded += (_, _) => Follow(false);
    }

    public Sheet? Top => sheets.LastOrDefault(sheet => !sheet.Closing);

    /// <summary>Something typed in them would be lost.</summary>
    public bool Unsaved => sheets.Any(sheet => !sheet.Closing && sheet.Shown.Unsaved());

    /// <param name="back">Esc, the cross and a click above it.</param>
    public Sheet Open(SheetContent content, Action back)
    {
        var smoke = new Border { Background = Ui.Brush("ContentDialogSmokeFill") };
        var holder = new Holder(Fit);
        var panel = new Border
        {
            Child = holder,
            Background = Ui.Brush("SolidBackgroundFillColorBaseBrush"),
            BorderBrush = Ui.Divider,
            BorderThickness = new Thickness(0, 1, 0, 0),
            CornerRadius = new CornerRadius(8, 8, 0, 0),
            Padding = Inside,
            VerticalAlignment = VerticalAlignment.Bottom
        };
        // (the keyboard stays in it)
        var layer = new Grid { TabFocusNavigation = KeyboardNavigationMode.Cycle, Children = { smoke, panel } };
        var sheet = new Sheet { Layer = layer, Smoke = smoke, Panel = panel, Holder = holder, Shown = content, Back = back };
        sheet.From = XamlRoot != null ? FocusManager.GetFocusedElement(XamlRoot) as Control : null;
        smoke.Tapped += (_, _) =>
        {
            if (!sheet.Shown.Unsaved())
                sheet.Back();
        };
        layer.KeyDown += (_, e) =>
        {
            if (e.Key == Windows.System.VirtualKey.Escape)
            {
                e.Handled = true;
                if (!sheet.Shown.Fold())
                    sheet.Back();
            }
            else if (e.Key == Windows.System.VirtualKey.Enter && e.OriginalSource is TextBox { AcceptsReturn: false } or PasswordBox && sheet.Shown.Enter is { } enter)
            {
                e.Handled = true;
                enter();
            }
        };
        if (content.Aside)
        {
            smoke.Visibility = Visibility.Collapsed;
            Pullable(sheet, content.Head);
        }
        sheets.Add(sheet);
        // (out of sight until it is known how tall it is)
        if (!Motion.Still)
        {
            Motion.Place(panel, 0, 2000, 1);
            Motion.Place(smoke, 0, 0, 0);
        }
        Children.Add(layer);
        Show(sheet, content, back);
        return sheet;
    }

    const double Pull = 64;

    // Pulled down by its heading further than that it closes, else it goes back
    void Pullable(Sheet sheet, Grid head)
    {
        double? from = null;
        double pulled = 0;
        head.PointerPressed += (_, e) =>
        {
            if (sheet.Closing || from != null || !e.GetCurrentPoint(this).Properties.IsLeftButtonPressed || !head.CapturePointer(e.Pointer))
                return;
            e.Handled = true;
            (from, pulled) = (e.GetCurrentPoint(this).Position.Y, 0);
        };
        head.PointerMoved += (_, e) =>
        {
            if (from is not { } start || sheet.Closing)
                return;
            pulled = Math.Max(0, e.GetCurrentPoint(this).Position.Y - start);
            Motion.Place(sheet.Panel, 0, pulled, 1);
        };
        head.PointerReleased += (_, e) => head.ReleasePointerCapture(e.Pointer);
        head.PointerCaptureLost += (_, _) =>
        {
            from = null;
            if (sheet.Closing || pulled == 0)
                return;
            if (pulled > Pull)
                sheet.Back();
            else
                Motion.Move(sheet.Panel, 0, 0, 1, Motion.Change);
            pulled = 0;
        };
    }

    /// <summary>How tall an open day is.</summary>
    public double DayHeight => Rules.DayHeight(ActualHeight, Line());

    /// <summary>Another content in the same panel, or one that was there before.</summary>
    public void Show(Sheet sheet, SheetContent content, Action back, Control? focus = null)
    {
        sheet.Shown = content;
        sheet.Back = back;
        sheet.Holder.Children.Clear();
        sheet.Holder.Children.Add(content);
        content.Cross.Click -= Crossed;
        content.Cross.Click += Crossed;
        void Focus()
        {
            var to = focus ?? content.First ?? content.Cross;
            to.Focus(FocusState.Programmatic);
            (to as TextBox)?.Select(((TextBox)to).Text.Length, 0);
        }
        void Loaded(object sender, RoutedEventArgs e)
        {
            content.Loaded -= Loaded;
            if (ReferenceEquals(Top, sheet) && ReferenceEquals(sheet.Shown, content))
                Focus();
        }
        content.Loaded += Loaded;
    }

    void Crossed(object sender, RoutedEventArgs e) => Top?.Back();

    public void Close(Sheet sheet)
    {
        if (sheet.Closing)
            return;
        sheet.Closing = true;
        sheet.Layer.IsHitTestVisible = false;
        if (sheet.From is not { IsLoaded: true } from || !from.Focus(FocusState.Programmatic))
        {
            if (Top is { } under)
                (under.Shown.First ?? under.Shown.Cross).Focus(FocusState.Programmatic);
            else
                nowhere();
        }
        Motion.Move(sheet.Smoke, 0, 0, 0, Motion.Vanish);
        Motion.Move(sheet.Panel, 0, Math.Max(sheet.Height, sheet.Panel.ActualHeight), 1, Motion.Vanish, () =>
        {
            Children.Remove(sheet.Layer);
            sheets.Remove(sheet);
        });
    }

    // The height of a line of text
    double Line()
    {
        if (line == 0)
        {
            var text = Ui.Text("X");
            text.Measure(new Size(double.PositiveInfinity, double.PositiveInfinity));
            line = text.DesiredSize.Height;
        }
        return line;
    }

    // What is in a panel has changed its height, or the widget its size: an open one goes there smoothly
    void Fit()
    {
        if (ActualHeight <= 0)
            return;
        foreach (var sheet in sheets)
        {
            if (sheet.Closing || sheet.Holder.Natural <= 0)
                continue;
            var goal = sheet.Shown.Aside ? DayHeight
                : Rules.SheetHeight(sheet.Holder.Natural + Inside.Top + Inside.Bottom + 1, ActualHeight, Line());
            if (!sheet.Open)
            {
                sheet.Open = true;
                sheet.Panel.Height = sheet.Height = sheet.Goal = goal;
                if (Motion.Still)
                    continue;
                Motion.Place(sheet.Panel, 0, goal, 1);
                Motion.Move(sheet.Panel, 0, 0, 1, Motion.Appear);
                Motion.Move(sheet.Smoke, 0, 0, 1, Motion.Appear);
            }
            else if (goal != sheet.Goal)
            {
                sheet.Goal = goal;
                sheet.Start = sheet.Height;
                sheet.Since = Environment.TickCount64;
                if (Motion.Still)
                    sheet.Panel.Height = sheet.Height = goal;
                else
                    Follow(true);
            }
        }
    }

    void Follow(bool on)
    {
        if (on == following)
            return;
        following = on;
        if (on)
            CompositionTarget.Rendering += Step;
        else
            CompositionTarget.Rendering -= Step;
    }

    void Step(object? sender, object e)
    {
        var moving = false;
        foreach (var sheet in sheets)
        {
            if (sheet.Height == sheet.Goal)
                continue;
            var left = 1 - Math.Min(1, (Environment.TickCount64 - sheet.Since) / Motion.Appear.TotalMilliseconds);
            sheet.Height = left == 0 ? sheet.Goal : sheet.Goal + (sheet.Start - sheet.Goal) * left * left * left;
            sheet.Panel.Height = sheet.Height;
            moving |= left > 0;
        }
        if (!moving)
            Follow(false);
    }
}
