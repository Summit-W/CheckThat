using CheckThat.Core;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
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
    public static Brush Hover => Brush("SubtleFillColorSecondaryBrush");
    public static Brush Divider => Brush("DividerStrokeColorDefaultBrush");
    public static Brush Transparent { get; } = new SolidColorBrush(Microsoft.UI.Colors.Transparent);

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
    public const string GlyphMore = "";
    public const string GlyphCalendar = "";
    public const string GlyphBell = "";
    public const string GlyphRefresh = "";
    public const string GlyphSettings = "";
    public const string GlyphClose = "";
    public const string GlyphChevronDown = "";
    public const string GlyphChevronRight = "";
    public const string GlyphPlace = "";
    public const string GlyphRepeat = "";
    public const string GlyphClock = "";
    public const string GlyphNotes = "";

    /// <summary>A button with only an icon, no frame until hovered.</summary>
    public static Button IconButton(string glyph, string name)
    {
        var button = new Button
        {
            Content = Icon(glyph),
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

    public static string T(string lang, string key) => Texts.T(lang, key);

    public static void HoverHighlight(Panel panel)
    {
        panel.Background = Transparent;
        panel.PointerEntered += (_, _) => panel.Background = Hover;
        panel.PointerExited += (_, _) => panel.Background = Transparent;
        panel.PointerCanceled += (_, _) => panel.Background = Transparent;
    }
}
