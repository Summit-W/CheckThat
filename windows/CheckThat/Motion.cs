using System.Numerics;
using System.Runtime.CompilerServices;
using Microsoft.UI.Composition;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Hosting;
using Microsoft.UI.Xaml.Media;

namespace CheckThat;

/// <summary>
/// How things move, the same as in the app and the other widgets: by the compositor, so nothing waits for it. A new
/// movement takes over from wherever the last one got to. None when animations are switched off in Windows.
/// </summary>
static class Motion
{
    public static readonly TimeSpan Change = TimeSpan.FromMilliseconds(180);
    public static readonly TimeSpan Appear = TimeSpan.FromMilliseconds(280);
    public static readonly TimeSpan Vanish = TimeSpan.FromMilliseconds(200);
    public static readonly TimeSpan Hover = TimeSpan.FromMilliseconds(120);

    static readonly Windows.UI.ViewManagement.UISettings system = new();
    static readonly ConditionalWeakTable<UIElement, object> latest = new();

    public static bool Still => !system.AnimationsEnabled;

    static Compositor Compositor => CompositionTarget.GetCompositorForCurrentThread();
    static CompositionEasingFunction? easing;
    static CompositionEasingFunction Easing => easing ??= Compositor.CreateCubicBezierEasingFunction(new Vector2(0.215f, 0.61f), new Vector2(0.355f, 1));

    /// <summary>For a property that changes by itself (Opacity, Rotation).</summary>
    public static ScalarTransition? Scalar(TimeSpan time) => Still ? null : new ScalarTransition { Duration = time };

    public static BrushTransition? Brush() => Still ? null : new BrushTransition { Duration = Hover };

    /// <summary>Puts an element away from its place, before it is moved to it.</summary>
    public static void Place(UIElement element, double x, double y, double opacity)
    {
        latest.AddOrUpdate(element, new object());  // (what was to be done after the movement it stops, isn't)
        ElementCompositionPreview.SetIsTranslationEnabled(element, true);
        var visual = ElementCompositionPreview.GetElementVisual(element);
        visual.StopAnimation("Translation");
        visual.StopAnimation("Opacity");
        visual.Properties.InsertVector3("Translation", new Vector3((float)x, (float)y, 0));
        visual.Opacity = (float)opacity;
    }

    /// <param name="done">Once it is there; not when another movement took over.</param>
    public static void Move(UIElement element, double x, double y, double opacity, TimeSpan time, Action? done = null)
    {
        var turn = new object();
        latest.AddOrUpdate(element, turn);
        if (Still)
        {
            Place(element, x, y, opacity);
            done?.Invoke();
            return;
        }
        ElementCompositionPreview.SetIsTranslationEnabled(element, true);
        var visual = ElementCompositionPreview.GetElementVisual(element);
        var batch = Compositor.CreateScopedBatch(CompositionBatchTypes.Animation);
        var move = Compositor.CreateVector3KeyFrameAnimation();
        move.InsertKeyFrame(1, new Vector3((float)x, (float)y, 0), Easing);
        move.Duration = time;
        visual.StartAnimation("Translation", move);
        var fade = Compositor.CreateScalarKeyFrameAnimation();
        fade.InsertKeyFrame(1, (float)opacity, Easing);
        fade.Duration = time;
        visual.StartAnimation("Opacity", fade);
        batch.End();
        batch.Completed += (_, _) =>
        {
            if (latest.TryGetValue(element, out var last) && ReferenceEquals(last, turn))
                done?.Invoke();
        };
    }

    /// <summary>One page takes the place of another beside it: from the right (side 1) or from the left.</summary>
    /// <param name="gone">The one before is out of sight.</param>
    public static void Swap(FrameworkElement from, FrameworkElement to, int side, double width, Action gone)
    {
        // (one still on its way out turns back from where it is)
        if (to.Visibility == Visibility.Collapsed || !latest.TryGetValue(to, out _))
            Place(to, side * width, 0, 1);
        to.Visibility = Visibility.Visible;
        from.IsHitTestVisible = false;
        to.IsHitTestVisible = true;
        Move(from, -side * width, 0, 1, Appear, gone);
        Move(to, 0, 0, 1, Appear);
    }

    /// <summary>A page comes from the right over another, which goes a little to the left.</summary>
    public static void Cover(FrameworkElement under, FrameworkElement page, double width)
    {
        if (page.Visibility == Visibility.Collapsed || !latest.TryGetValue(page, out _))
            Place(page, width, 0, 0);
        page.Visibility = Visibility.Visible;
        page.IsHitTestVisible = true;
        under.IsHitTestVisible = false;
        Move(page, 0, 0, 1, Appear);
        Move(under, -width / 3, 0, 0, Appear, () => under.Visibility = Visibility.Collapsed);
    }

    /// <summary>And back.</summary>
    public static void Uncover(FrameworkElement under, FrameworkElement page, double width, Action gone)
    {
        under.Visibility = Visibility.Visible;
        under.IsHitTestVisible = true;
        page.IsHitTestVisible = false;
        Move(under, 0, 0, 1, Vanish);
        Move(page, width, 0, 0, Vanish, gone);
    }

    /// <summary>What slides out of an element isn't seen beside it.</summary>
    public static void Clip(FrameworkElement element) => element.SizeChanged += (_, e) =>
        element.Clip = new RectangleGeometry { Rect = new Windows.Foundation.Rect(0, 0, e.NewSize.Width, e.NewSize.Height) };

    // ── the rows of a list ───────────────────────────────────────

    static ImplicitAnimationCollection? reposition;

    /// <summary>From now on the row slides to each new place the list gives it.</summary>
    public static void Slides(UIElement row, bool moving)
    {
        var visual = ElementCompositionPreview.GetElementVisual(row);
        if (!moving)
        {
            visual.ImplicitAnimations = null;
            return;
        }
        if (reposition == null)
        {
            var move = Compositor.CreateVector3KeyFrameAnimation();
            move.Target = "Offset";
            move.InsertExpressionKeyFrame(1, "this.FinalValue", Easing);
            move.Duration = Appear;
            reposition = Compositor.CreateImplicitAnimationCollection();
            reposition["Offset"] = move;
        }
        visual.ImplicitAnimations = reposition;
    }

    /// <summary>The row fades in once it is added.</summary>
    public static void FadesIn(UIElement row) => ElementCompositionPreview.SetImplicitShowAnimation(row, Fade(0, 1, Appear));

    /// <summary>The row fades away where it was once it is removed.</summary>
    public static void FadesOut(UIElement row) => ElementCompositionPreview.SetImplicitHideAnimation(row, Fade(1, 0, Vanish));

    static ScalarKeyFrameAnimation Fade(float from, float to, TimeSpan time)
    {
        var fade = Compositor.CreateScalarKeyFrameAnimation();
        fade.Target = "Opacity";
        fade.InsertKeyFrame(0, from);
        fade.InsertKeyFrame(1, to, Easing);
        fade.Duration = time;
        return fade;
    }
}
