using System.Runtime.InteropServices.WindowsRuntime;
using CheckThat.Core;
using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Imaging;

namespace CheckThat;

/// <summary>
/// The logo beside the gear, the one button that syncs: how it moves is in <see cref="Logo"/>. It is drawn only
/// while it moves; at rest nothing runs. The ring and the rays reach over the button and take no clicks.
/// </summary>
sealed class LogoButton : Button
{
    // The logo's 24 units, and the units around it with room for the ring and the rays
    const double Side = 22, Field = 46, Room = Side * Field / 24;

    readonly Store store;
    readonly string lang;
    readonly Image image = new() { Width = Room, Height = Room, IsHitTestVisible = false };
    readonly DispatcherQueueTimer wake;
    readonly Windows.UI.ViewManagement.UISettings system = new();
    XamlRoot? root;
    Logo logo;
    LogoPicture? picture;
    WriteableBitmap? bitmap;
    Windows.UI.Color drawnIn;
    bool moving, told = true;

    /// <summary>What is wrong may be told now, or no longer.</summary>
    public event Action? Told;
    public bool Tells => logo.Tells;

    public LogoButton(Store store, string lang)
    {
        this.store = store;
        this.lang = lang;
        logo = Logo.AtRest(store.Failed);
        Width = Height = 32;
        Padding = new Thickness(0);
        Background = Ui.Transparent;
        BorderThickness = new Thickness(0);
        VerticalAlignment = VerticalAlignment.Center;
        // (a canvas lets the picture reach over its edges)
        var canvas = new Canvas { Width = Side, Height = Side };
        Canvas.SetLeft(image, (Side - Room) / 2);
        Canvas.SetTop(image, (Side - Room) / 2);
        canvas.Children.Add(image);
        Content = canvas;
        Canvas.SetZIndex(this, 1);
        wake = DispatcherQueue.GetForCurrentThread().CreateTimer();
        wake.IsRepeating = false;
        wake.Tick += (_, _) => Step();
        Click += (_, _) =>
        {
            var tapped = logo.Tap(store.Finished, Now, Still);
            if (ReferenceEquals(tapped, logo))
                return;
            logo = tapped;
            _ = store.RefreshAsync();
            Step();
        };
        Loaded += (_, _) =>
        {
            store.Changed += Step;
            store.SyncChanged += Step;
            root = XamlRoot;
            root.Changed += Rescaled;
            system.ColorValuesChanged += Recolored;
            Draw();
            Step();
        };
        Unloaded += (_, _) =>
        {
            store.Changed -= Step;
            store.SyncChanged -= Step;
            if (root != null)
                root.Changed -= Rescaled;
            root = null;
            system.ColorValuesChanged -= Recolored;
            wake.Stop();
            Move(false);
        };
        ActualThemeChanged += (_, _) => Draw();
        ShowName();
    }

    static double Now => Environment.TickCount64;
    bool Still => !system.AnimationsEnabled;

    void Rescaled(XamlRoot root, XamlRootChangedEventArgs e)
    {
        if (IsLoaded)
            Draw();
    }

    // (comes from another thread, before the theme's own colours have changed)
    void Recolored(Windows.UI.ViewManagement.UISettings sender, object e) =>
        DispatcherQueue.TryEnqueue(DispatcherQueuePriority.Low, () => { if (IsLoaded) Draw(); });

    void Frame(object? sender, object e) => Step();

    void Move(bool on)
    {
        if (on == moving)
            return;
        moving = on;
        if (on)
            CompositionTarget.Rendering += Frame;
        else
            CompositionTarget.Rendering -= Frame;
    }

    // After anything that happened, and with every frame while the logo moves
    void Step()
    {
        var before = logo;
        logo = logo.Next(store.Configured, store.Busy, store.Finished, store.Failed, Now, Still);
        var at = logo.WakeAt;
        Move(at == 0);
        wake.Stop();
        if (at > 0)
        {
            wake.Interval = TimeSpan.FromMilliseconds(Math.Max(1, at - Now));
            wake.Start();
        }
        if (moving || !ReferenceEquals(before, logo) || drawnIn != Accent)
            Draw();
        if (!moving || !ReferenceEquals(before, logo))
            ShowName();
        if (told == logo.Tells)
            return;
        told = logo.Tells;
        Told?.Invoke();
    }

    // 'Synchronizovat · Synchronizováno 15:42', for the pointer and for screen readers
    void ShowName()
    {
        IsEnabled = store.Configured;
        Opacity = store.Configured ? 1 : 0.4;
        var name = Texts.T(lang, "sync") + (logo.Tells && store.SyncText != "" ? " · " + store.SyncText : "");
        if (AutomationProperties.GetName(this) == name)
            return;
        AutomationProperties.SetName(this, name);
        ToolTipService.SetToolTip(this, name);
    }

    static Windows.UI.Color Accent => Ui.Accent is SolidColorBrush brush ? brush.Color : Microsoft.UI.Colors.Gray;

    void Draw()
    {
        var scale = XamlRoot?.RasterizationScale ?? 1;
        var pixels = (int)Math.Round(Room * scale);
        image.Width = image.Height = pixels / scale;  // (a pixel for a pixel, or it would be blurred)
        if (bitmap?.PixelWidth != pixels)
        {
            picture = new LogoPicture(pixels, Field);
            image.Source = bitmap = new WriteableBitmap(pixels, pixels);
        }
        drawnIn = Accent;
        picture!.Paint(logo.Picture(Now), (drawnIn.R / 255.0, drawnIn.G / 255.0, drawnIn.B / 255.0));
        picture.Pixels.CopyTo(bitmap!.PixelBuffer);
        bitmap.Invalidate();
    }
}
