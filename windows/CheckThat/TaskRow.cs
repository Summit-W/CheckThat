using CheckThat.Core;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Shapes;
using Windows.UI.Text;

namespace CheckThat;

/// <summary>An item: the check box ticks (and takes the tick back), the rest of the row opens the edit window. The row
/// changes in place, so its box goes on with its motion.</summary>
sealed class TaskRow : Grid
{
    readonly string lang;
    readonly TickBox box;
    readonly TextBlock title = Ui.Text("");
    readonly Rectangle line = new()
    {
        Height = 1, Fill = Ui.Primary, HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top,
        Visibility = Visibility.Collapsed
    };
    readonly TextBlock note = Ui.Text("", 12, Ui.Tertiary);
    readonly TextBlock date = WidgetView.DateText("");
    DayRow row;
    bool over;

    /// <param name="waits">Of the list, where ticked rows leave after a while; null in a day of the calendar, where they stay.</param>
    public TaskRow(Store store, DayRow row, Waiting? waits, Action open)
    {
        lang = store.Lang;
        this.row = row;
        WidgetView.Shape(this);
        box = new TickBox(row.Done, () => waits == null ? null : waits.Left(this.row.Key), () => waits?.Beat(this.row.Key) ?? 0)
        {
            Locked = () => waits?.Goes(this.row.Key) == true
        };
        box.Drawn += Draw;
        box.Toggle += done =>
        {
            Call();
            if (!done)
            {
                var keys = store.Untick(this.row.Key, this.row.TaskId);
                waits?.Back(keys);
            }
            else if (store.Complete(this.row.TaskId, later: waits == null))
            {
                waits?.Ticked(this.row.Key);
            }
            else
            {
                box!.Follow(this.row.Done);  // (there was nothing to tick any more)
            }
        };
        Children.Add(box);
        var struck = new Grid { Children = { title, line } };
        var texts = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Children = { struck, note } };
        SetColumn(texts, 1);
        Children.Add(texts);
        date.MaxWidth = 170;  // (the next date of a ticked repeating item is long)
        Children.Add(date);
        // (Space ticks, Enter opens)
        Ui.Pressable(this, open, box.Tap);
        if (waits != null)
        {
            PointerEntered += (_, _) => over = true;
            PointerExited += (_, _) => { over = false; waits.Released(); };
            PointerCanceled += (_, _) => { over = false; waits.Released(); };
            LostFocus += (_, _) => waits.Released();
            Unloaded += (_, _) => over = false;
        }
        Update(row);
    }

    /// <summary>It is under the mouse or has the keyboard.</summary>
    public bool Held => over || FocusState == FocusState.Keyboard;

    public void Step() => box.Step();

    public void Update(DayRow next)
    {
        row = next;
        title.Text = row.Title;
        note.Text = row.Note;
        note.Visibility = row.Note != "" ? Visibility.Visible : Visibility.Collapsed;
        date.Text = row.Date;
        date.Foreground = WidgetView.DateBrush(row.Tone);
        box.CanTick = row.CanTick;
        box.Follow(row.Done);
        Call();
    }

    void Call()
    {
        box.Call(Texts.T(lang, box.Done ? "undo" : "mark_done"), row.Title);
        AutomationProperties.SetName(this, string.Join(", ", new[] { row.Title, row.Date, row.Done ? Texts.T(lang, "completed") : "" }.Where(text => text != "")));
    }

    // The title struck through from the left: on the way by a line of ours, then by the letters' own
    void Draw(TickFrame frame)
    {
        title.Opacity = line.Opacity = 1 - 0.55 * frame.Grey;
        title.TextDecorations = frame.Strike >= 1 ? TextDecorations.Strikethrough : TextDecorations.None;
        var drawing = frame.Strike is > 0 and < 1;
        line.Visibility = drawing ? Visibility.Visible : Visibility.Collapsed;
        if (!drawing)
            return;
        line.Width = title.DesiredSize.Width * frame.Strike;
        line.Margin = new Thickness(0, Math.Round(title.BaselineOffset - title.FontSize * 0.27), 0, 0);
    }
}
