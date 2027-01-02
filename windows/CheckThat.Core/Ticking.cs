namespace CheckThat.Core;

/// <summary>What is drawn of a box at one moment, in units of the logo's field (the box is <see cref="Ticking.Box"/> wide).</summary>
/// <param name="Scale">Of the box with the tick.</param>
/// <param name="Edge">The empty box.</param>
/// <param name="Fill">The full one, grown to <paramref name="Size"/>.</param>
/// <param name="Pen">The written part of the tick: x, y, x, y…</param>
/// <param name="Ink">The same over the full box, in the colour read on it.</param>
/// <param name="Strike">How much of the title is struck through.</param>
/// <param name="Grey">How far the row has gone grey.</param>
public sealed record TickFrame(double Scale, double Edge, double Fill, double Size, double[] Pen, double Ink, double Ring, double RingRadius,
    double RingWidth, double Rays, double RayFrom, double RayLength, double Strike, double Grey)
{
    public static readonly TickFrame Rest = new(1, 1, 0, 1, [], 0, 0, 0, 0, 0, 0, 0, 0, 0);
}

/// <summary>
/// The motion of ticking off, the same as in logic.js (tickFrame…): a pen writes the tick, a bang fills the box, and the
/// ring of the bang settles round it as a clock that runs out. Times in ms.
/// </summary>
public static class Ticking
{
    public const double Box = 21.7, PenWidth = 2.7, RayWidth = 1.6;
    public const int Length = 800, UntickLength = 200, QuietLength = 180;
    /// <summary>How long a ticked row waits after the bang before it leaves.</summary>
    public const int Wait = 5000;
    /// <summary>How far to the side a row goes.</summary>
    public const int RowWay = 130;
    internal const int Hit = 330, RingSettled = 460;
    const int Down = 60, Corner = 165;
    const int Away = 260, ShutFrom = 182, Shut = 240, NextRow = 45;

    internal static double Between(double t, double from, double to) => Logo.Part((t - from) / (to - from));
    internal static double Soft(double x) => x * x * (3 - 2 * x);
    internal static double EaseOut(double x) => 1 - Math.Pow(1 - x, 3);

    // One stroke of a pen: down by a, a turn, and up by b (0-1), `past` the end
    static double[] Stroke(double a, double b, double past)
    {
        if (a <= 0)
            return [];
        double x = 19 + 2.6 * past, y = 7 - 2.9 * past;
        double[] down = [5, 12, 5 + 5 * a, 12 + 5 * a];
        return b > 0 ? [.. down, 10 + (x - 10) * b, 17 + (y - 17) * b] : down;
    }

    static TickFrame Rounded(TickFrame f)
    {
        static double R(double x) => Logo.Thousandths(x);
        return new(R(f.Scale), R(f.Edge), R(f.Fill), R(f.Size), f.Pen.Select(R).ToArray(), R(f.Ink), R(f.Ring), R(f.RingRadius), R(f.RingWidth),
            R(f.Rays), R(f.RayFrom), R(f.RayLength), R(f.Strike), R(f.Grey));
    }

    static TickFrame At(double t)
    {
        if (t <= 0)
            return TickFrame.Rest;
        var after = t - Hit;
        var hit = Between(t, Hit, Hit + 70);
        var wave = Between(t, Hit, Hit + 380);
        return new(
            Scale: t >= Length ? 1 : after < 0 ? 1 - 0.14 * EaseOut(Between(t, 0, 110))
                : 1 + 0.24 * Math.Exp(-after / 95) * Math.Cos(after / 62 + 0.9) * Math.Min(1, after / 40) - 0.14 * Math.Max(0, 1 - after / 40),
            Edge: 1 - hit,
            Fill: after > 0 ? 1 : 0,
            Size: 0.3 + 0.7 * EaseOut(hit),
            // The flick starts slowly and runs a little past its end
            Pen: Stroke(Soft(Between(t, Down, Corner)), Math.Pow(Between(t, Corner + 15, Hit), 1.9),
                Between(t, 290, Hit) * (1 - EaseOut(Between(t, Hit, Hit + 130)))),
            Ink: after > 0 ? 1 : 0,
            Ring: after > 0 ? 1 - 0.25 * wave : 0,
            RingRadius: 11 + 7.5 * EaseOut(Between(t, Hit, Hit + 220)) - 3 * Soft(Between(t, Hit + 180, Hit + RingSettled)),
            RingWidth: 1.7 + 1.5 * (1 - wave),
            Rays: after > 0 ? 1 - wave : 0,
            RayFrom: 15 + 6 * EaseOut(wave),
            RayLength: 3.5 * (1 - wave),
            Strike: EaseOut(Between(t, Hit, Hit + 230)),
            Grey: Soft(Between(t, Hit + 120, Length)));
    }

    /// <summary>The time <paramref name="t"/> after the tap that ticked the box off.</summary>
    public static TickFrame Tick(double t) => Rounded(At(t));

    /// <summary>After the tick was taken back, which had got to <paramref name="from"/> before: everything goes the way it came.</summary>
    public static TickFrame Untick(double t, double from)
    {
        if (t >= UntickLength)
            return TickFrame.Rest;
        var k = 1 - Soft(Between(t, 0, UntickLength));
        // Not filled yet: the pen goes back
        if (from <= Hit)
            return Tick(from * k);
        var f = At(from);
        return Rounded(f with
        {
            Scale = 1 + (f.Scale - 1) * k - 0.08 * Math.Sin(Math.PI * Between(t, 0, UntickLength)),
            Edge = 1 - (1 - f.Edge) * k,
            Fill = k,
            Ink = k,
            Pen = Stroke(Between(k, 0, 0.35), Between(k, 0.35, 1), 0),
            Ring = f.Ring * k,
            Rays = f.Rays * k,
            Strike = f.Strike * k,
            Grey = f.Grey * k
        });
    }

    /// <summary>A short change without the bang, <paramref name="k"/> 0-1: one that came from elsewhere.</summary>
    public static TickFrame Quiet(double k) => k <= 0 ? TickFrame.Rest : Rounded(TickFrame.Rest with
    {
        Edge = 1 - k, Fill = k, Strike = k, Grey = k, Ink = 1, Pen = Stroke(Between(k, 0, 1.0 / 3), Between(k, 1.0 / 3, 1), 0)
    });

    // ── the rows that leave ──────────────────────────────────────

    /// <summary>Which rows of the list leave, and their place in the order. A heading goes with the last row of its
    /// group, when all of them go; a folded group keeps its heading.</summary>
    public static Dictionary<string, int> LeavingPlaces(IReadOnlyList<(string Key, string Heading, Row? Row)> rows, IReadOnlyCollection<string> keys)
    {
        var places = new Dictionary<string, int>();
        var count = 0;
        var heading = "";
        var stays = true;
        void Close()
        {
            if (!stays)
                places[heading] = count - 1;
        }
        for (var i = 0; i < rows.Count; i++)
        {
            if (rows[i].Heading != "")
            {
                Close();
                heading = rows[i].Key;
                stays = i + 1 >= rows.Count || rows[i + 1].Heading != "";
            }
            else if (keys.Contains(rows[i].Key))
            {
                places[rows[i].Key] = count++;
            }
            else
            {
                stays = true;
            }
        }
        Close();
        return places;
    }

    /// <summary>How far the row number <paramref name="i"/> of those that leave has gone to the side.</summary>
    public static double RowAway(double t, int i) => Logo.Thousandths(Soft(Between(t - i * NextRow, 0, Away)));

    /// <summary>And how far its gap has closed.</summary>
    public static double GapShut(double t, int i) => Logo.Thousandths(Soft(Between(t - i * NextRow, ShutFrom, ShutFrom + Shut)));

    public static int LeavingLength(int rows) => ShutFrom + Shut + Math.Max(0, rows - 1) * NextRow;
}

/// <summary>One box: whether it is ticked and how it got there.</summary>
/// <param name="Kind">"tick", "untick", "quiet", "" at rest.</param>
/// <param name="At">Since when.</param>
/// <param name="From">Where the tick it takes back had got to.</param>
public sealed record TickMark(bool Done, string Kind = "", double At = 0, double From = 0)
{
    int Length => Kind switch { "tick" => Ticking.Length, "untick" => Ticking.UntickLength, "quiet" => Ticking.QuietLength, _ => 0 };

    public bool Moves(double now) => now - At < Length;

    /// <param name="still">Animations are switched off.</param>
    public TickMark Tap(double now, bool still) => new(!Done, still ? "" : Done ? "untick" : "tick", now,
        Done && Kind == "tick" ? Math.Min(now - At, Ticking.Length) : Ticking.Length);

    /// <summary>What the data say, when it isn't what the box shows already.</summary>
    public TickMark Follow(bool done, double now, bool still) => Done == done ? this : new(done, still ? "" : "quiet", now);

    public TickFrame Frame(double now)
    {
        if (!Moves(now))
            return Done ? Ticking.Tick(Ticking.Length) : TickFrame.Rest;
        var t = now - At;
        if (Kind == "tick")
            return Ticking.Tick(t);
        if (Kind == "untick")
            return Ticking.Untick(t, From);
        var k = Ticking.Soft(Ticking.Between(t, 0, Ticking.QuietLength));
        return Ticking.Quiet(Done ? k : 1 - k);
    }
}

/// <summary>
/// The ticked rows that wait for a moment when they can still be taken back. All of them leave together,
/// <see cref="Ticking.Wait"/> after the last tick, so the list never moves while more are being ticked off.
/// </summary>
/// <param name="Rows">Was: how much of its ring a row had left at Reset, when it started to fill up again.</param>
public sealed record TicksWaiting(IReadOnlyDictionary<string, (double Was, double Reset)> Rows, double Due)
{
    public static readonly TicksWaiting None = new(new Dictionary<string, (double, double)>(), 0);

    public bool Any => Rows.Count > 0;

    public TicksWaiting Ticked(string key, double now, bool still)
    {
        var rows = Rows.Keys.ToDictionary(id => id, id => (Left(id, now), now));
        rows[key] = (1, now);
        return new(rows, now + Ticking.Wait + (still ? 0 : Ticking.Hit));
    }

    public TicksWaiting Back(IReadOnlyCollection<string> keys) =>
        this with { Rows = Rows.Where(row => !keys.Contains(row.Key)).ToDictionary(row => row.Key, row => row.Value) };

    /// <summary>How much of the ring of a row is left, 0-1.</summary>
    public double Left(string key, double now)
    {
        if (!Rows.TryGetValue(key, out var row))
            return 0;
        var real = Logo.Part((Due - now) / (Ticking.Wait - Ticking.RingSettled));
        return Logo.Thousandths(row.Was + (real - row.Was) * Ticking.EaseOut(Ticking.Between(now - row.Reset, 0, 220)));
    }

    /// <summary>The same by whole seconds, with animations switched off.</summary>
    public double LeftBySeconds(string key, double now) =>
        Rows.ContainsKey(key) ? Logo.Part(Math.Ceiling((Due - now) / 1000) * 1000 / Ticking.Wait) : 0;

    /// <summary>In how long the next of them begins.</summary>
    public double NextSecond(double now) => Due - now <= 0 ? 0 : (Due - now - 1) % 1000 + 1;

    /// <summary>The ring swells a little with every second.</summary>
    public double Beat(double now)
    {
        var left = Due - now;
        return !Any || left <= 0 || left > Ticking.Wait - 1000 ? 0 : Logo.Thousandths(Math.Exp(-(1000 - ((left - 1) % 1000 + 1)) / 110));
    }
}
