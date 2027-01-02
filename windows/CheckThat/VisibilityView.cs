using CheckThat.Core;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Windows.System;

namespace CheckThat;

/// <summary>How far ahead the tasks and the background calendars show in each tab, on this computer; in place of the settings.</summary>
sealed class VisibilityView : Grid
{
    public VisibilityView(Widget widget, Action close)
    {
        var lang = widget.Store.Lang;
        var settings = widget.Settings;
        var page = CalendarsView.Page();
        page.Children.Add(CalendarsView.Head(lang, Texts.T(lang, "visibility"), close));
        var content = new StackPanel { Spacing = 8 };
        void Tab(string name) => content.Children.Add(
            Ui.Text(Texts.T(lang, "tab_named", "name", Texts.T(lang, name)), 14, Ui.Primary, FontWeights.SemiBold));
        ComboBox Row(string tab, string label, string range, Action<string> pick)
        {
            var ranges = Rules.Ranges(background: label == "background");
            var box = new ComboBox { Header = Texts.T(lang, label), HorizontalAlignment = HorizontalAlignment.Stretch };
            foreach (var one in ranges)
                box.Items.Add(Rules.RangeText(one, lang));
            box.SelectedIndex = Array.IndexOf(ranges, range);
            // (the same name stands in both tabs)
            AutomationProperties.SetName(box, Texts.T(lang, tab) + ": " + Texts.T(lang, label));
            box.SelectionChanged += (_, _) =>
            {
                if (box.SelectedIndex >= 0)
                    pick(ranges[box.SelectedIndex]);
            };
            content.Children.Add(box);
            return box;
        }
        Tab("agenda");
        var first = Row("agenda", "title", settings.TaskRange, range => widget.SetRanges(range, settings.BackgroundRange, settings.CalendarRange));
        Row("agenda", "background", settings.BackgroundRange, range => widget.SetRanges(settings.TaskRange, range, settings.CalendarRange));
        Tab("title_calendar");
        Row("title_calendar", "background", settings.CalendarRange, range => widget.SetRanges(settings.TaskRange, settings.BackgroundRange, range));
        page.Children.Add(CalendarsView.Scroll(content));
        Children.Add(page);

        KeyDown += (_, e) =>
        {
            if (e.Key != VirtualKey.Escape)
                return;
            e.Handled = true;
            close();
        };
        Loaded += (_, _) => first.Focus(FocusState.Programmatic);
    }
}
