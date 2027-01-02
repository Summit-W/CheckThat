using CheckThat.Core;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Shapes;
using Windows.Foundation;
using Path = Microsoft.UI.Xaml.Shapes.Path;

namespace CheckThat;

/// <summary>
/// The box that ticks a task off: how it moves is in <see cref="TickMark"/>. An empty one at rest is Windows's own
/// check box; a ticked one is painted over it, only while something moves. The ring and the rays reach over the box
/// and take no clicks.
/// </summary>
sealed class TickBox : Grid
{
    const double Side = 20;  // of the check box

    readonly CheckBox check = new() { MinWidth = 0, MinHeight = 0, Padding = new Thickness(0), IsTabStop = false, VerticalAlignment = VerticalAlignment.Center };
    readonly Func<double?> left;
    readonly Func<double> beat;
    readonly Frames frames;
    TickMark mark;
    Picture? picture;
    bool following;

    /// <summary>It was clicked: ticked, or the tick taken back.</summary>
    public event Action<bool>? Toggle;
    /// <summary>For the rest of the row.</summary>
    public event Action<TickFrame>? Drawn;
    /// <summary>It can't be clicked now (the row is leaving).</summary>
    public Func<bool> Locked { get; init; } = () => false;

    public bool Done => mark.Done;

    public static double Now => Environment.TickCount64;

    /// <param name="left">How much of the time to take it back is left; null: such a time isn't here.</param>
    public TickBox(bool done, Func<double?> left, Func<double> beat)
    {
        this.left = left;
        this.beat = beat;
        mark = new TickMark(done);
        Width = Side;
        VerticalAlignment = VerticalAlignment.Center;
        check.IsChecked = done;
        Children.Add(check);
        frames = new Frames(this, Step);
        check.Checked += (_, _) => Toggled();
        check.Unchecked += (_, _) => Toggled();
        check.Tapped += (_, e) => e.Handled = true;
        Loaded += (_, _) => Step();
    }

    /// <summary>What a screen reader and the pointer are told it does.</summary>
    public void Call(string action, string title)
    {
        Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(check, action + ": " + title);
        ToolTipService.SetToolTip(check, action);
    }

    public bool CanTick
    {
        get => check.IsEnabled;
        set => check.IsEnabled = value;
    }

    /// <summary>As a click on it does.</summary>
    public void Tap()
    {
        if (check.IsEnabled)
            check.IsChecked = !mark.Done;
    }

    void Toggled()
    {
        if (following)
            return;
        if (Locked())
        {
            Show();
            return;
        }
        mark = mark.Tap(Now, Motion.Still);
        Step();
        Toggle?.Invoke(mark.Done);
    }

    /// <summary>What the data say, when it isn't what the box shows already.</summary>
    public void Follow(bool done)
    {
        mark = mark.Follow(done, Now, Motion.Still);
        Show();
        Step();
    }

    void Show()
    {
        following = true;
        check.IsChecked = mark.Done;
        following = false;
    }

    /// <summary>After a change, and with every frame while it moves or its row waits.</summary>
    public void Step()
    {
        var moves = mark.Moves(Now);
        frames.Run(moves);
        var frame = mark.Frame(Now);
        // (only a ticked one is painted, so the others cost nothing)
        if (mark.Done || moves)
        {
            if (picture == null)
                Children.Add(picture = new Picture());
            picture.Paint(frame, left(), beat());
            check.Opacity = 0;
        }
        else if (picture != null)
        {
            Children.Remove(picture);
            picture = null;
            check.Opacity = 1;
        }
        Drawn?.Invoke(frame);
    }

    /// <summary>A frame of the motion, in the colours of the theme; 0, 0 is the middle of the box.</summary>
    sealed class Picture : Canvas
    {
        const double Unit = Side / Ticking.Box;

        readonly Canvas box = new();
        readonly ScaleTransform scale = new();
        readonly Rectangle edge = new() { Width = Side, Height = Side, RadiusX = 4, RadiusY = 4, StrokeThickness = 1, Stroke = Ui.Brush("ControlStrongStrokeColorDefaultBrush") };
        readonly Rectangle fill = new() { Fill = Ui.AccentFill };
        readonly Polyline pen = Pen(Ui.AccentFill), ink = Pen(Ui.OnAccent);
        readonly ArcSegment arc = new() { SweepDirection = SweepDirection.Clockwise };
        readonly PathFigure start = new() { IsClosed = false };
        readonly Path ring = new() { Stroke = Ui.AccentFill };
        readonly Path rays = new()
        {
            Stroke = Ui.AccentFill, StrokeThickness = Ticking.RayWidth * Unit, StrokeStartLineCap = PenLineCap.Round, StrokeEndLineCap = PenLineCap.Round
        };

        public Picture()
        {
            IsHitTestVisible = false;
            Width = Height = 0;
            HorizontalAlignment = HorizontalAlignment.Center;
            VerticalAlignment = VerticalAlignment.Center;
            SetLeft(edge, -Side / 2);
            SetTop(edge, -Side / 2);
            box.RenderTransform = scale;
            foreach (var part in new UIElement[] { edge, pen, fill, ink })
                box.Children.Add(part);
            start.Segments.Add(arc);
            ring.Data = new PathGeometry { Figures = { start } };
            foreach (var part in new UIElement[] { box, ring, rays })
                Children.Add(part);
        }

        static Polyline Pen(Brush brush) => new()
        {
            Stroke = brush,
            StrokeThickness = Ticking.PenWidth * Unit,
            StrokeStartLineCap = PenLineCap.Round,
            StrokeEndLineCap = PenLineCap.Round,
            StrokeLineJoin = PenLineJoin.Round
        };

        static Point On(double angle, double radius) => new(Math.Cos(angle) * radius, Math.Sin(angle) * radius);

        public void Paint(TickFrame f, double? left, double beat)
        {
            // Done means faded, the box as a whole
            box.Opacity = 1 - 0.4 * f.Grey;
            scale.ScaleX = scale.ScaleY = f.Scale;
            edge.Opacity = f.Edge;
            fill.Opacity = f.Fill;
            fill.Width = fill.Height = Side * f.Size;
            fill.RadiusX = fill.RadiusY = 4 * f.Size;
            SetLeft(fill, -Side * f.Size / 2);
            SetTop(fill, -Side * f.Size / 2);
            pen.Opacity = f.Ink < 1 ? 1 : 0;
            ink.Opacity = f.Ink;
            foreach (var line in new[] { pen, ink })
            {
                var points = new PointCollection();
                for (var i = 0; i < f.Pen.Length; i += 2)
                    points.Add(new Point((f.Pen[i] - 12) * Unit, (f.Pen[i + 1] - 12) * Unit));
                line.Points = points;
            }

            // It runs out clockwise: what is left ends at the top
            ring.Opacity = left == null ? f.Rays : left > 0 ? f.Ring : 0;
            ring.StrokeThickness = (f.RingWidth + 1.3 * beat) * Unit;
            var share = Math.Min(left ?? 1, 0.9999);
            var radius = f.RingRadius * Unit;
            start.StartPoint = On((1.5 - 2 * share) * Math.PI, radius);
            arc.Point = On(1.5 * Math.PI, radius);
            arc.Size = new Size(radius, radius);
            arc.IsLargeArc = share > 0.5;

            rays.Opacity = f.Rays;
            if (f.Rays <= 0)
                return;
            var lines = new GeometryGroup();
            for (var i = 0; i < 8; i++)
                lines.Children.Add(new LineGeometry
                {
                    StartPoint = On((i + 0.5) * Math.PI / 4, f.RayFrom * Unit),
                    EndPoint = On((i + 0.5) * Math.PI / 4, (f.RayFrom + f.RayLength) * Unit)
                });
            rays.Data = lines;
        }
    }
}

/// <summary>Calls back with every frame while it runs; none for an element that isn't in the window.</summary>
sealed class Frames
{
    readonly FrameworkElement of;
    readonly Action step;
    bool on;

    public Frames(FrameworkElement of, Action step)
    {
        this.of = of;
        this.step = step;
        of.Unloaded += (_, _) => Run(false);
    }

    public void Run(bool run)
    {
        run = run && of.IsLoaded;
        if (run == on)
            return;
        on = run;
        if (run)
            CompositionTarget.Rendering += Frame;
        else
            CompositionTarget.Rendering -= Frame;
    }

    void Frame(object? sender, object e) => step();
}
