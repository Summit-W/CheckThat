using CheckThat.Core;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;

namespace CheckThat;

/// <param name="Data">What the row shows: another one is built when it differs, or the row changes itself by
/// <paramref name="Update"/>.</param>
sealed record RowItem(string Key, string Data, Func<FrameworkElement> Build, Action<FrameworkElement>? Update = null);

/// <summary>
/// Rows known by their keys: filled again, only what changed is built, what comes or goes fades and the others slide.
/// The first filling is just there. The keyboard stays on its row, or goes to the one that took its place.
/// </summary>
sealed class RowList : StackPanel
{
    readonly List<(string Key, string Data)> shown = [];

    public IEnumerable<(string Key, FrameworkElement Row)> Rows => shown.Select((row, i) => (row.Key, (FrameworkElement)Children[i]));

    /// <param name="quiet">Nothing moves.</param>
    public void Fill(IReadOnlyList<RowItem> items, bool quiet = false)
    {
        var changes = Rules.ListChanges(shown.Select(row => row.Key), items.Select(item => item.Key));
        var moving = shown.Count > 0 && ActualHeight > 0 && !Motion.Still && !quiet;
        if (changes.Count > 0 && shown.Count > 0)
            foreach (var row in Children)
                Motion.Slides(row, moving);

        var focused = XamlRoot != null ? FocusManager.GetFocusedElement(XamlRoot) as DependencyObject : null;
        while (focused != null && VisualTreeHelper.GetParent(focused) is { } parent && !ReferenceEquals(parent, this))
            focused = parent;
        var index = focused is UIElement one ? Children.IndexOf(one) : -1;
        var key = index >= 0 ? shown[index].Key : "";

        foreach (var (op, at, to) in changes)
        {
            if (op == "remove")
            {
                if (moving)
                    Motion.FadesOut(Children[at]);
                Children.RemoveAt(at);
                shown.RemoveAt(at);
            }
            else if (op == "insert")
            {
                var row = items[at].Build();
                if (moving)
                    Motion.FadesIn(row);
                Children.Insert(at, row);
                shown.Insert(at, (items[at].Key, items[at].Data));
            }
            else
            {
                Children.Move((uint)at, (uint)to);
                var moved = shown[at];
                shown.RemoveAt(at);
                shown.Insert(to, moved);
            }
        }
        for (var i = 0; i < items.Count; i++)
        {
            var item = items[i];
            var row = (FrameworkElement)Children[i];
            if (shown[i].Data == item.Data)
                continue;
            shown[i] = (item.Key, item.Data);
            if (item.Update != null)
                item.Update(row);
            else
                Children[i] = item.Build();
        }

        if (index < 0 || items.Count == 0)
            return;
        var now = shown.FindIndex(row => row.Key == key);
        var target = Children[now >= 0 ? now : Math.Min(index, items.Count - 1)];
        if (!ReferenceEquals(target, focused))
            target.Focus(FocusState.Keyboard);
    }

    public void Clear()
    {
        Children.Clear();
        shown.Clear();
    }
}
