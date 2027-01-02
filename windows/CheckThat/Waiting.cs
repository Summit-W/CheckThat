using System.Numerics;
using CheckThat.Core;
using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Media;

namespace CheckThat;

/// <summary>
/// The ticked rows of the list that wait to be taken back (<see cref="TicksWaiting"/>), and those that leave
/// (<see cref="Ticking.LeavingPlaces"/>). Runs only while there are some.
/// </summary>
sealed class Waiting
{
    readonly RowList list;
    readonly Func<IReadOnlyList<(string Key, string Heading, Row? Row)>> listed;
    readonly Action<IReadOnlyCollection<string>> gone;
    readonly Frames frames;
    readonly DispatcherQueueTimer wake;
    readonly Dictionary<FrameworkElement, (double Height, double Least)> whole = [];
    TicksWaiting waiting = TicksWaiting.None;
    (IReadOnlyCollection<string> Keys, Dictionary<string, int> Places, double Start, int Length)? leaving;

    /// <param name="listed">What the list shows, with the headings.</param>
    /// <param name="gone">The rows with these keys have left: they are to go from the list.</param>
    public Waiting(RowList list, Func<IReadOnlyList<(string Key, string Heading, Row? Row)>> listed, Action<IReadOnlyCollection<string>> gone)
    {
        this.list = list;
        this.listed = listed;
        this.gone = gone;
        frames = new Frames(list, Step);
        wake = DispatcherQueue.GetForCurrentThread().CreateTimer();
        wake.IsRepeating = false;
        wake.Tick += (_, _) => Step();
        list.Unloaded += (_, _) => Clear();
    }

    static double Now => TickBox.Now;

    public void Ticked(string key)
    {
        waiting = waiting.Ticked(key, Now, Motion.Still);
        Step();
    }

    public void Back(IReadOnlyCollection<string> keys)
    {
        waiting = waiting.Back(keys);
        Step();
    }

    /// <summary>The list was left: nothing waits any more.</summary>
    public void Clear()
    {
        waiting = TicksWaiting.None;
        End();
        Plan(Now);
    }

    /// <summary>The mouse or the keyboard left a row: the others may leave now.</summary>
    public void Released()
    {
        if (waiting.Any && Now >= waiting.Due)
            Wake(1);
    }

    public bool Goes(string key) => leaving?.Places.ContainsKey(key) == true;

    public double Left(string key) => Motion.Still ? waiting.LeftBySeconds(key, Now) : waiting.Left(key, Now);

    public double Beat(string key) => Motion.Still || !waiting.Rows.ContainsKey(key) ? 0 : waiting.Beat(Now);

    void Step()
    {
        var now = Now;
        if (leaving is { } last)
        {
            if (now - last.Start < last.Length)
            {
                Place(now - last.Start, last.Places);
                Plan(now);
                return;
            }
            End(() => gone(last.Keys));
        }
        var rows = list.Rows.Where(row => waiting.Rows.ContainsKey(row.Key)).Select(row => row.Row).OfType<TaskRow>().ToList();
        // (one group after another, and never from under the mouse or the keyboard)
        if (waiting.Any && now >= waiting.Due && !rows.Any(row => row.Held))
        {
            var keys = waiting.Rows.Keys.ToList();
            waiting = TicksWaiting.None;
            if (Motion.Still)
            {
                gone(keys);
            }
            else
            {
                var places = Ticking.LeavingPlaces(listed(), keys);
                leaving = (keys, places, now, Ticking.LeavingLength(keys.Count(places.ContainsKey)));
            }
        }
        foreach (var row in rows)
            row.Step();
        Plan(now);
    }

    // To the side, and the gap closes after it
    void Place(double t, Dictionary<string, int> places)
    {
        foreach (var (key, row) in list.Rows)
        {
            Motion.Slides(row, false);  // (they follow the closing gap by themselves; a change of the list turns it on)
            if (!places.TryGetValue(key, out var place))
                continue;
            if (!whole.TryGetValue(row, out var full))
                whole[row] = full = (row.ActualHeight, row.MinHeight);
            double away = Ticking.RowAway(t, place), shut = Ticking.GapShut(t, place);
            row.Translation = new Vector3((float)(Ticking.RowWay * away), 0, 0);
            row.Opacity = 1 - away;
            if (shut <= 0)
                continue;
            row.MinHeight = 0;
            row.Height = full.Height * (1 - shut);
            row.Clip = new RectangleGeometry { Rect = new Windows.Foundation.Rect(0, 0, row.ActualWidth, row.Height) };
        }
    }

    // The leaving is over; a row that is still in the list after `change` (it is open again) is whole
    void End(Action? change = null)
    {
        leaving = null;
        change?.Invoke();
        foreach (var (row, full) in whole)
        {
            row.Translation = Vector3.Zero;
            row.Opacity = 1;
            row.MinHeight = full.Least;
            row.Height = double.NaN;
            row.Clip = null;
        }
        whole.Clear();
    }

    // What wakes it next: frames, and the time itself (also when no frames come)
    // (the time the step went by: with a later one the end could pass between the two, and nothing would wake it)
    void Plan(double now)
    {
        var runs = waiting.Any && now < waiting.Due;
        frames.Run(!Motion.Still && (leaving != null || runs));
        if (leaving is { } last)
            Wake(Math.Max(1, last.Start + last.Length - now) + 5);
        else if (runs)
            Wake((Motion.Still ? waiting.NextSecond(now) : waiting.Due - now) + 5);
        else
            wake.Stop();
    }

    void Wake(double ms)
    {
        wake.Stop();
        wake.Interval = TimeSpan.FromMilliseconds(ms);
        wake.Start();
    }
}
