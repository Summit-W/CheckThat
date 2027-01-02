using CheckThat.Core;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Markup;
using Microsoft.UI.Xaml.Media;
using Windows.System;
using Windows.UI.Text;

namespace CheckThat;

/// <summary>Small helpers for building the controls in code, with the theme's own brushes.</summary>
static class Ui
{
    public static Brush Brush(string key) => (Brush)Application.Current.Resources[key];

    public static Brush Primary => Brush("TextFillColorPrimaryBrush");
    public static Brush Secondary => Brush("TextFillColorSecondaryBrush");
    public static Brush Tertiary => Brush("TextFillColorTertiaryBrush");
    public static Brush Critical => Brush("SystemFillColorCriticalBrush");
    public static Brush Accent => Brush("AccentTextFillColorPrimaryBrush");
    public static Brush AccentFill => Brush("AccentFillColorDefaultBrush");
    public static Brush OnAccent => Brush("TextOnAccentFillColorPrimaryBrush");
    public static Brush Hover => Brush("SubtleFillColorSecondaryBrush");
    public static Brush Pressed => Brush("SubtleFillColorTertiaryBrush");
    public static Brush Divider => Brush("DividerStrokeColorDefaultBrush");
    public static Brush Transparent { get; } = new SolidColorBrush(Microsoft.UI.Colors.Transparent);

    /// <summary>How round things are, the same in every widget (look.js in Plasma): a bar and '+N' in the calendar, a day
    /// under the mouse, the field that adds.</summary>
    public const double BarCorner = 4;
    public static readonly CornerRadius DayCorner = new(7), FieldCorner = new(9);

    public static TextBlock Text(string text, double size = 14, Brush? brush = null, FontWeight? weight = null) => new()
    {
        Text = text,
        FontSize = size,
        Foreground = brush ?? Primary,
        FontWeight = weight ?? FontWeights.Normal,
        TextTrimming = TextTrimming.CharacterEllipsis,
        TextWrapping = TextWrapping.NoWrap,
        VerticalAlignment = VerticalAlignment.Center
    };

    public static TextBlock Wrapped(string text, double size = 14, Brush? brush = null) => new()
    {
        Text = text,
        FontSize = size,
        Foreground = brush ?? Primary,
        TextWrapping = TextWrapping.Wrap,
        IsTextSelectionEnabled = true
    };

    public static FontIcon Icon(string glyph, double size = 16, Brush? brush = null) => new()
    {
        Glyph = glyph,
        FontSize = size,
        Foreground = brush ?? Secondary
    };

    // Segoe Fluent Icons (Windows 11) / Segoe MDL2 Assets (Windows 10)
    public const string GlyphBack = "\uE72B";
    public const string GlyphCalendar = "";
    public const string GlyphSettings = "";
    public const string GlyphClose = "";
    public const string GlyphChevronLeft = "\uE76B";
    public const string GlyphChevronDown = "";
    public const string GlyphChevronRight = "";
    public const string GlyphAdd = "\uE710";
    public const string GlyphRepeat = "";

    // The app's own gear (ic_settings), the same in every widget
    const string Gear = "M7.9,12L7.99,11.17L8.22,10.4L8.6,9.71L9.1,9.1L9.71,8.6L10.4,8.22L11.17,7.99L12,7.9L12.83,7.99L13.6,8.22L14.29,8.6L14.9,9.1L15.4,9.71L15.78,10.4L16.01,11.17L16.1,12L16.01,12.83L15.78,13.6L15.4,14.29L14.9,14.9L14.29,15.4L13.6,15.78L12.83,16.01L12,16.1L11.17,16.01L10.4,15.78L9.71,15.4L9.1,14.9L8.6,14.29L8.22,13.6L7.99,12.83L7.9,12ZM9.7,12L9.74,12.46L9.88,12.89L10.09,13.29L10.37,13.63L10.71,13.91L11.11,14.12L11.54,14.26L12,14.3L12.46,14.26L12.89,14.12L13.29,13.91L13.63,13.63L13.91,13.29L14.12,12.89L14.26,12.46L14.3,12L14.26,11.54L14.12,11.11L13.91,10.71L13.63,10.37L13.29,10.09L12.89,9.88L12.46,9.74L12,9.7L11.54,9.74L11.11,9.88L10.71,10.09L10.37,10.37L10.09,10.71L9.88,11.11L9.74,11.54L9.7,12ZM18.81,14.16L18.76,14.14L18.75,14.11L18.7,14.07L18.7,14.07L18.7,14.07L18.64,13.96L18.6,13.91L18.59,13.87L18.55,13.81L18.5,13.5L18.5,13.5L18.51,13.41L18.52,13.32L18.52,13.32L18.62,12.67L18.65,12L18.62,11.33L18.52,10.67L18.51,10.59L18.5,10.5L18.6,10.08L18.87,9.77L18.87,9.77L20.12,8.85L19.01,6.93L17.54,7.53L17.38,7.58L17.2,7.6L16.62,7.36L16.61,7.37L15.53,6.59L14.32,6.05L13.91,5.77L13.71,5.32L13.71,5.32L13.52,3.9L10.49,3.9L10.29,5.32L10.09,5.7L10.03,5.84L10.01,5.84L9.99,5.88L9.67,6L9.68,6.05L8.47,6.6L7.4,7.38L7.12,7.54L6.8,7.6L6.62,7.58L6.46,7.53L6.46,7.53L4.99,6.93L3.88,8.85L5.13,9.78L5.19,9.84L5.24,9.86L5.26,9.92L5.29,9.96L5.3,9.93L5.3,9.93L5.36,10.04L5.4,10.09L5.41,10.13L5.45,10.19L5.5,10.5L5.49,10.51L5.46,10.65L5.48,10.68L5.38,11.33L5.35,12L5.38,12.67L5.48,13.33L5.49,13.41L5.5,13.5L5.4,13.92L5.13,14.23L5.13,14.23L3.88,15.15L4.99,17.07L6.46,16.47L6.62,16.42L6.8,16.4L7.38,16.64L7.39,16.63L8.47,17.41L9.68,17.95L10.09,18.23L10.29,18.68L10.29,18.68L10.48,20.11L13.51,20.11L13.71,18.68L14,18.13L14.33,18.01L14.31,17.95L15.53,17.41L16.6,16.63L16.87,16.47L17.2,16.41L17.48,16.52L17.54,16.47L19.01,17.07L20.12,15.15L18.86,14.22L18.81,14.16ZM7.47,17.85L7.46,17.89L7.49,17.87L7.47,17.85ZM14.86,18.01L14.86,18.02L14.87,17.97L14.86,18.01ZM20.37,13.1L21.83,14.18L22.1,14.49L22.2,14.91L22.17,15.14L22.08,15.35L22.08,15.35L20.18,18.65L19.85,18.98L19.4,19.11L19.22,19.09L19.06,19.04L19.06,19.04L17.31,18.32L16.43,18.96L15.42,19.42L15.19,21.13L14.89,21.68L14.3,21.91L9.7,21.91L9.1,21.68L8.81,21.13L8.81,21.13L8.57,19.41L7.57,18.95L6.68,18.32L4.94,19.04L4.78,19.09L4.6,19.1L4.14,18.98L3.82,18.65L3.82,18.65L1.92,15.35L1.83,15.14L1.8,14.9L1.9,14.49L2.17,14.18L2.17,14.18L3.63,13.1L3.59,12.85L3.55,12L3.59,11.15L3.63,10.9L2.17,9.82L1.9,9.51L1.8,9.1L1.83,8.86L1.92,8.65L1.92,8.65L3.82,5.35L4.14,5.02L4.6,4.9L4.91,5.03L4.94,4.97L6.69,5.68L7.57,5.05L8.57,4.59L8.81,2.88L9.11,2.32L9.7,2.1L14.3,2.1L14.94,2.36L15.15,2.88L15.19,2.88L15.43,4.59L16.43,5.05L17.32,5.68L19.06,4.96L19.22,4.91L19.4,4.9L20.04,5.16L20.12,5.37L20.18,5.35L22.08,8.65L22.17,8.86L22.2,9.1L22.1,9.51L21.83,9.82L21.83,9.82L20.37,10.9L20.41,11.15L20.45,12L20.41,12.85L20.37,13.1Z";

    // Its calendar with a link (ic_calendar_link) and the handle to drag by (ic_drag)
    const string CalendarLink = "F1 M19.9 11V7.5A3.4 3.4 0 0 0 16.5 4.1H6A3.4 3.4 0 0 0 2.6 7.5V17A3.4 3.4 0 0 0 6 20.4H8.8A.9.9 0 0 0 8.8 18.6H6A1.6 1.6 0 0 1 4.4 17V10.4H18.1V11A.9.9 0 0 0 19.9 11ZM4.4 8.6V7.5A1.6 1.6 0 0 1 6 5.9H16.5A1.6 1.6 0 0 1 18.1 7.5V8.6ZM8.9 2.8A.9.9 0 0 0 7.1 2.8V6.8A.9.9 0 0 0 8.9 6.8ZM15.4 2.8A.9.9 0 0 0 13.6 2.8V6.8A.9.9 0 0 0 15.4 6.8ZM14.9 20.5H13.9A3.5 3.5 0 0 1 13.9 13.5H14.9A.9.9 0 0 1 14.9 15.3H13.9A1.7 1.7 0 0 0 13.9 18.7H14.9A.9.9 0 0 1 14.9 20.5ZM18.1 13.5H19.1A3.5 3.5 0 0 1 19.1 20.5H18.1A.9.9 0 0 1 18.1 18.7H19.1A1.7 1.7 0 0 0 19.1 15.3H18.1A.9.9 0 0 1 18.1 13.5ZM15 16.1H18A.9.9 0 0 1 18 17.9H15A.9.9 0 0 1 15 16.1Z";
    const string Drag = "F1 M5 8H19A1 1 0 0 1 19 10H5A1 1 0 0 1 5 8ZM5 14H19A1 1 0 0 1 19 16H5A1 1 0 0 1 5 14Z";

    const string Eye = "F0 M12 4.9C5.6 4.9 2.1 11.4 2 11.6A.9.9 0 0 0 2 12.4C2.1 12.6 5.6 19.1 12 19.1S21.9 12.6 22 12.4A.9.9 0 0 0 22 11.6C21.9 11.4 18.4 4.9 12 4.9ZM12 6.7C16.2 6.7 19 10.3 20.1 12 19 13.7 16.2 17.3 12 17.3S5 13.7 3.9 12C5 10.3 7.8 6.7 12 6.7ZM12 8.3A3.7 3.7 0 1 0 12 15.7 3.7 3.7 0 1 0 12 8.3ZM12 10.1A1.9 1.9 0 1 1 12 13.9 1.9 1.9 0 1 1 12 10.1Z";

    public static UIElement GearIcon(double size) => PathOf(Gear, size);

    public static UIElement CalendarLinkIcon(double size) => PathOf(CalendarLink, size);

    public static UIElement DragIcon(double size) => PathOf(Drag, size);

    public static UIElement EyeIcon(double size) => PathOf(Eye, size);

    // (drawn in a field of 24 × 24)
    static UIElement PathOf(string data, double size) => new Viewbox
    {
        Width = size,
        Height = size,
        Child = new Grid
        {
            Width = 24,
            Height = 24,
            Children = { new PathIcon { Data = (Geometry)XamlBindingHelper.ConvertValue(typeof(Geometry), data), Foreground = Secondary } }
        }
    };

    /// <summary>A button with only an icon, no frame until hovered.</summary>
    public static Button IconButton(string glyph, string name) => IconButton(Icon(glyph), name);

    public static Button IconButton(UIElement icon, string name)
    {
        var button = new Button
        {
            Content = icon,
            Width = 32,
            Height = 32,
            Padding = new Thickness(0),
            Background = Transparent,
            BorderThickness = new Thickness(0),
            VerticalAlignment = VerticalAlignment.Center
        };
        Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(button, name);
        ToolTipService.SetToolTip(button, name);
        return button;
    }

    /// <summary>A colour from '#RRGGBB'; the stripe grey when it can't be read.</summary>
    public static SolidColorBrush Color(string hex)
    {
        hex = hex.TrimStart('#');
        if (hex.Length == 6 && uint.TryParse(hex, System.Globalization.NumberStyles.HexNumber, null, out var rgb))
            return new SolidColorBrush(Windows.UI.Color.FromArgb(255, (byte)(rgb >> 16), (byte)(rgb >> 8), (byte)rgb));
        return new SolidColorBrush(Windows.UI.Color.FromArgb(255, 0x8F, 0x88, 0x9B));
    }

    public static string Capitalized(string text) => Rules.Capitalized(text);

    /// <summary>A panel that acts as a button: a click, or Tab to it and Enter or Space
    /// (<paramref name="space"/> when that does something else).</summary>
    public static void Pressable(Panel panel, Action press, Action? space = null)
    {
        HoverHighlight(panel);
        panel.IsTabStop = true;
        panel.UseSystemFocusVisuals = true;
        panel.Tapped += (_, _) => press();
        panel.KeyDown += (_, e) =>
        {
            if (!ReferenceEquals(e.OriginalSource, panel) || e.Key is not (VirtualKey.Enter or VirtualKey.Space))
                return;
            e.Handled = true;
            (e.Key == VirtualKey.Space && space != null ? space : press)();
        };
    }

    /// <summary>A row of the settings or a form: the label (a text under it) and the value on the right.</summary>
    public sealed class SettingRow : Button
    {
        readonly TextBlock value = Text("", 14, Secondary);
        readonly TextBlock sub = Text("", 12, Tertiary);
        readonly StackPanel texts = new() { VerticalAlignment = VerticalAlignment.Center };
        readonly string label;
        readonly FontIcon chevron = Icon(GlyphChevronRight, 10, Tertiary);

        public SettingRow(string label, UIElement? icon = null, bool arrow = true)
        {
            this.label = label;
            HorizontalAlignment = HorizontalAlignment.Stretch;
            HorizontalContentAlignment = HorizontalAlignment.Stretch;
            Background = Transparent;
            BorderThickness = new Thickness(0);
            Padding = new Thickness(8, 8, 8, 8);
            // (without an icon the label starts at the edge)
            var grid = new Grid { ColumnSpacing = 12, Margin = new Thickness(icon != null ? 0 : -12, 0, 0, 0) };
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            if (icon != null)
                grid.Children.Add(icon);
            texts.Children.Add(Text(label));
            sub.TextWrapping = TextWrapping.Wrap;
            sub.Visibility = Visibility.Collapsed;
            texts.Children.Add(sub);
            Grid.SetColumn(texts, 1);
            grid.Children.Add(texts);
            value.HorizontalAlignment = HorizontalAlignment.Right;
            Grid.SetColumn(value, 2);
            grid.Children.Add(value);
            if (arrow)
            {
                chevron.Width = chevron.Height = 10;
                chevron.CenterPoint = new System.Numerics.Vector3(5, 5, 0);
                chevron.RotationTransition = Motion.Scalar(Motion.Change);
                Grid.SetColumn(chevron, 3);
                grid.Children.Add(chevron);
            }
            Content = grid;
            SetName();
        }

        /// <summary>The arrow points down: what belongs to the row is unfolded under it.</summary>
        public bool Turned
        {
            set => chevron.Rotation = value ? 90 : 0;
        }

        public string Value
        {
            set
            {
                this.value.Text = value;
                SetName();
            }
        }

        /// <summary>The text under the label; it takes the place of a value.</summary>
        public string Sub
        {
            set
            {
                sub.Text = value;
                sub.Visibility = value != "" ? Visibility.Visible : Visibility.Collapsed;
                Grid.SetColumnSpan(texts, 2);  // (sub.Parent is null until the row is in a window)
                SetName();
            }
        }

        void SetName() => Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(this,
            string.Join(": ", new[] { label, value.Text, sub.Text }.Where(text => text != "")));
    }

    public static void HoverHighlight(Panel panel)
    {
        panel.Background = Transparent;
        panel.PointerEntered += (_, _) =>
        {
            panel.BackgroundTransition ??= Motion.Brush();  // (only for the rows a pointer reaches: it takes memory)
            panel.Background = Hover;
        };
        panel.PointerPressed += (_, _) => panel.Background = Pressed;
        panel.PointerReleased += (_, _) => panel.Background = Hover;
        panel.PointerExited += (_, _) => panel.Background = Transparent;
        panel.PointerCanceled += (_, _) => panel.Background = Transparent;
    }
}
