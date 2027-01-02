namespace CheckThat.Core;

/// <summary>Something that goes on with the logo: Kind "tap", "quiet" (a sync nobody asked for), "cross" (only the line
/// comes or goes), "still" (a tap with animations switched off) or "rest"; Was: crossed out before; Answer: when the
/// server answered, ms from the start, -1 not yet; Problem: ends crossed out.</summary>
public sealed record LogoRun(string Kind, bool Was = false, double Answer = -1, bool Problem = false);

/// <summary>What the logo is drawn from, one over another: a circle (Width 0: filled) or lines with round ends, all of
/// them as one shape. Tone "disc", "color" or "cut", which takes away what is under it.</summary>
public sealed record LogoShape(string Tone, double Alpha, double Width, double[]? At, double R, double[][]? Lines);

/// <summary>Bright and Grey (0-1) mix white and then grey into the colour of the tone "disc".</summary>
public sealed record LogoFrame(double Bright, double Grey, List<LogoShape> Shapes);

/// <summary>
/// The logo as the sync button, the same as in logic.js: a disc with two clock hands cut out of it, in a field of
/// 24 × 24; times in ms, angles in degrees clockwise from the right. The value says what the button shows between the
/// taps and the syncs; every step returns a new one. Problem: crossed out; Since: when a sync nobody asked for began,
/// -1 none; Before: the syncs that had ended by the start.
/// </summary>
public sealed record Logo(LogoRun? Run, double At, int Before, bool Problem, double Since)
{
    const double Charge = 2100, Boom = 620, HoldTime = 620, Back = 460, Brake = 1600, Cross = 340, Patience = 1000;
    static readonly double[] Top = [5.2, 3.7], Calm = [0.3, 0.4], Tail = [1.75, 1.2];

    readonly record struct Hands(double La, double Lb, double X, double Y, double W);
    static readonly Hands Rest = new(4.4, 11.4, 11.6, 12.3, 3), Spin = new(4.8, 6.2, 12, 12, 2.7), Tick = new(3.8, 7.4, 10.5, 15, 2.8);

    internal static double Part(double x) => Math.Max(0, Math.Min(1, x));
    static double Mix(double a, double b, double k) => a + (b - a) * k;
    static double EaseInOut(double x)
    {
        x = Part(x);
        return x < 0.5 ? 4 * x * x * x : 1 - Math.Pow(-2 * x + 2, 3) / 2;
    }

    static Hands Blend(Hands p, Hands q, double k) => new(Mix(p.La, q.La, k), Mix(p.Lb, q.Lb, k), Mix(p.X, q.X, k), Mix(p.Y, q.Y, k), Mix(p.W, q.W, k));

    // How far hand i has turned after a tap: faster and faster, then at the full speed
    static double WoundUp(int i, double t)
    {
        var c = Math.Min(t, Charge);
        return Top[i] * c * c * c * c / (4 * Charge * Charge * Charge) + Top[i] * (t - c);
    }

    static double TurnedCalmly(int i, double t) => Calm[i] * (t - 200 * (1 - Math.Exp(-t / 200)));

    // Braking from `speed`, having turned by `over`: always forward, slower and slower, and it stops exactly at rest
    static (double Angle, double Speed) Braked(double speed, double over, double p, bool calm)
    {
        var left = speed * Brake;
        over %= 360;
        var way = (calm ? Math.Ceiling((left / 4 + over) / 360) : Math.Floor((left / 3 + over) / 360 + 0.5)) * 360 - over;
        var e = left / way;
        return (over + way * (1 - Math.Pow(1 - p, e)), Math.Pow(1 - p, e - 1));
    }

    // Waiting at the full speed: a slow breath in the light and in the shaking, no loop and no seam
    static (double Bright, double Shake, double Scale) Strain(double w)
    {
        var k = EaseInOut(w / 500) * (0.5 - 0.5 * Math.Cos(w / 1900 * Math.PI * 2));
        return (0.96 - 0.26 * k, 0.95 - 0.4 * k, 0.87 + 0.04 * k);
    }

    static double Length(LogoRun run) => run.Kind switch
    {
        "rest" => 0,
        "cross" => Cross,
        _ when run.Answer < 0 => double.PositiveInfinity,
        "still" => run.Answer + (run.Problem ? 0 : Boom + HoldTime),
        _ when run.Problem => run.Answer + Brake + Cross,
        "tap" => run.Answer + Boom + HoldTime + Back,
        _ => run.Answer + Brake
    };

    sealed class Pose
    {
        public Hands Hands = Rest;
        public double A = -90, B, Bright, Shake, Scale = 1, Fan, Blur, Ring, Slash, Grey;
        public double[] Sweep = [0, 0], Tails = [0, 0];
    }

    // Where everything is at the time t of a run
    static Pose PoseOf(LogoRun run, double t)
    {
        var pose = new Pose();
        // (the crossing line of the last time goes as something new starts)
        void Leaving()
        {
            pose.Slash = run.Was ? 1 - EaseInOut(t / 240) : 0;
            pose.Grey = run.Was ? 1 - EaseInOut(t / 320) : 0;
        }
        void Arriving(double at)
        {
            pose.Slash = EaseInOut(at / Cross);
            pose.Grey = EaseInOut(at / Cross * 1.2);
        }
        void Ticked()
        {
            pose.Hands = Tick;
            pose.A = -135;
            pose.B = -45;
        }
        var answered = run.Answer >= 0 && t >= run.Answer;
        var s = t - run.Answer;
        if (run.Kind == "rest" || (run.Kind == "still" && (!answered || run.Problem)))
        {
            pose.Slash = pose.Grey = run.Problem && (run.Kind == "rest" || answered) ? 1 : 0;
        }
        else if (run.Kind == "still")
        {
            Ticked();
        }
        else if (run.Kind == "cross")
        {
            if (run.Problem)
                Arriving(t);
            else
                Leaving();
        }
        else if (run.Kind == "quiet")
        {
            if (!answered)
            {
                pose.Hands = Blend(Rest, Spin, EaseInOut(t / 260));
                pose.A += TurnedCalmly(0, t);
                pose.B += TurnedCalmly(1, t);
                Leaving();
            }
            else
            {
                var q = Part(s / Brake);
                pose.Hands = Blend(Spin, Rest, EaseInOut((q - 0.62) / 0.38));
                pose.A += Braked(Calm[0], TurnedCalmly(0, run.Answer), q, true).Angle;
                pose.B += Braked(Calm[1], TurnedCalmly(1, run.Answer), q, true).Angle;
                if (run.Problem)
                    Arriving(s - Brake);
            }
        }
        else if (t < Charge)
        {
            // Winding up: faster and faster, shaking more and more, turning white. From the middle the
            // hands are smeared by the way they make in a frame, or they would seem to jump
            var k = t / Charge;
            pose.Hands = Blend(Rest, Spin, EaseInOut(t / 260));
            pose.A += WoundUp(0, t);
            pose.B += WoundUp(1, t);
            pose.Bright = 0.96 * Math.Pow(k, 3.2);
            pose.Shake = 0.95 * Math.Pow(k, 2.6);
            pose.Scale = 1 - 0.13 * Math.Pow(k, 4);
            pose.Fan = Part((k - 0.45) / 0.45);
            pose.Sweep = [Top[0] * k * k * k * 45, Top[1] * k * k * k * 45];
            Leaving();
        }
        else
        {
            // At the full speed the hands would seem to stand or go back on a display: a smeared disc
            // with two slower tails takes their place
            var wait = (answered ? run.Answer : t) - Charge;
            var held = Strain(wait);
            double TailAt(int i) => WoundUp(i, Charge) - (i == 0 ? 90 : 0) + Tail[i] * (t - Charge);
            if (!answered)
            {
                pose.Hands = Spin;
                pose.A += WoundUp(0, t);
                pose.B += WoundUp(1, t);
                (pose.Bright, pose.Shake, pose.Scale) = held;
                pose.Fan = 1;
                pose.Sweep = [Top[0] * 45, Top[1] * 45];
                pose.Blur = Part(wait / 180);
                pose.Tails = [TailAt(0), TailAt(1)];
            }
            else if (run.Problem)
            {
                var p = Part(s / Brake);
                var a = Braked(Top[0], WoundUp(0, run.Answer), p, false);
                var b = Braked(Top[1], WoundUp(1, run.Answer), p, false);
                pose.Hands = Blend(Spin, Rest, EaseInOut((p - 0.62) / 0.38));
                pose.A += a.Angle;
                pose.B += b.Angle;
                pose.Bright = held.Bright * Math.Pow(1 - p, 2.2);
                pose.Shake = held.Shake * Math.Pow(1 - p, 4);
                pose.Scale = Mix(held.Scale, 1, EaseInOut(p * 1.6));
                pose.Fan = Part((a.Speed - 0.09) / 0.5);
                pose.Sweep = [Top[0] * a.Speed * 45, Top[1] * b.Speed * 45];
                pose.Blur = Part(wait / 180) * (1 - Part(s / 260));
                pose.Tails = [TailAt(0), TailAt(1)];
                Arriving(s - Brake);
            }
            else if (s < Boom)
            {
                // The bang: the tick is there at once, the disc jumps and settles, one ring runs out
                var o = s / Boom;
                Ticked();
                pose.Bright = Math.Pow(1 - o, 2.4);
                pose.Scale = 1 + 0.36 * Math.Exp(-5.2 * o) * Math.Cos(o * 15);
                pose.Ring = Part(o + 0.02);
                pose.Shake = 0.7 * Math.Exp(-9 * o) * Part(s / 90);
            }
            else
            {
                var r = EaseInOut((s - Boom - HoldTime) / Back);
                pose.Hands = Blend(Tick, Rest, r);
                pose.A = Mix(-135, -90, r);
                pose.B = Mix(-45, 0, r);
            }
        }
        return pose;
    }

    internal static double Thousandths(double x) => Math.Floor(x * 1000 + 0.5) / 1000;

    /// <summary>What to draw at the time <paramref name="t"/> of a run.</summary>
    public static LogoFrame Frame(LogoRun run, double t)
    {
        var pose = PoseOf(run, t);
        var shapes = new List<LogoShape>();
        var h = pose.Hands;
        const double Rad = Math.PI / 180;
        // The whole logo shakes, turns a little and changes its size
        var dx = pose.Shake * (Math.Sin(t * 0.151) + 0.6 * Math.Sin(t * 0.267 + 1));
        var dy = pose.Shake * (Math.Sin(t * 0.173 + 2) + 0.6 * Math.Sin(t * 0.241));
        var turn = pose.Shake * 5 * Math.Sin(t * 0.133 + 0.5) * Rad;
        double cos = Math.Cos(turn) * pose.Scale, sin = Math.Sin(turn) * pose.Scale;
        double[] Moved(double x, double y)
        {
            x -= 12;
            y -= 12;
            return [Thousandths(12 + dx + x * cos - y * sin), Thousandths(12 + dy + x * sin + y * cos)];
        }
        void Circle(string tone, double[] at, double r, double width, double alpha)
        {
            if (alpha > 0.001)
                shapes.Add(new(tone, Thousandths(alpha), Thousandths(width), at, Thousandths(r), null));
        }
        void Lines(string tone, List<double[]> list, double width, double alpha)
        {
            if (alpha > 0.001 && list.Count > 0)
                shapes.Add(new(tone, Thousandths(alpha), Thousandths(width), null, 0, list.ToArray()));
        }
        double[] Line(double x1, double y1, double x2, double y2) => [.. Moved(x1, y1), .. Moved(x2, y2)];
        double[] Hand(double deg, double length) => Line(h.X, h.Y, h.X + length * Math.Cos(deg * Rad), h.Y + length * Math.Sin(deg * Rad));
        // The way of a hand, as lines close to each other
        List<double[]> Fan(double deg, double length, double sweep)
        {
            var list = new List<double[]>();
            if (sweep >= 4)
                for (var k = 0; k <= Math.Ceiling(sweep / 9); k++)
                    list.Add(Hand(deg - Math.Min(sweep, k * 9), length));
            return list;
        }

        Circle("disc", [12, 12], 8.6 + 3.4 * pose.Bright, 0, 0.3 * pose.Bright);
        if (pose.Ring > 0)
        {
            var left = 1 - pose.Ring;
            var reach = 1 - left * left * left;
            Circle("color", [12, 12], 8.6 + 8.5 * reach, 0.2 + 1.8 * left, 0.7 * left * left);
            var sparks = new List<double[]>();
            for (var i = 0; i < 12; i++)
            {
                var way = (i * 30 + 15) * Rad;
                var from = 10 + (i % 2 == 1 ? 10 : 7) * reach;
                var to = from + 6 * left * Math.Min(1, pose.Ring * 6);
                sparks.Add([Thousandths(12 + from * Math.Cos(way)), Thousandths(12 + from * Math.Sin(way)),
                    Thousandths(12 + to * Math.Cos(way)), Thousandths(12 + to * Math.Sin(way))]);
            }
            Lines("color", sparks, 0.7, 1 - pose.Ring * pose.Ring);
        }
        Circle("disc", Moved(12, 12), 8.6 * pose.Scale, 0, 1);
        var sharp = 1 - pose.Blur;
        Lines("cut", Fan(pose.A, h.La, pose.Sweep[0]), 2.7 * pose.Scale, 0.5 * pose.Fan * sharp);
        Lines("cut", Fan(pose.B, h.Lb, pose.Sweep[1]), 2.7 * pose.Scale, 0.5 * pose.Fan * sharp);
        if (pose.Blur > 0)
        {
            Circle("cut", Moved(12, 12), 7.3 * pose.Scale, 0, 0.2 * pose.Blur);
            Circle("cut", Moved(12, 12), 4.6 * pose.Scale, 0, 0.16 * pose.Blur);
            foreach (var sweep in new double[] { 150, 105, 62, 24 })
                Lines("cut", [.. Fan(pose.Tails[0], h.La, sweep), .. Fan(pose.Tails[1], h.Lb, sweep)], 2.7 * pose.Scale, 0.16 * pose.Blur);
        }
        Lines("cut", [Hand(pose.A, h.La), Hand(pose.B, h.Lb)], h.W * pose.Scale, (1 - 0.72 * pose.Fan) * sharp);
        if (pose.Slash > 0)
        {
            var end = Mix(4.6, 19.4, pose.Slash);
            Lines("cut", [Line(4.6, 4.6, end, end)], 4.4 * pose.Scale, 1);
            Lines("disc", [Line(4.6, 4.6, end, end)], 1.7 * pose.Scale, 1);
        }
        return new(Thousandths(pose.Bright), Thousandths(pose.Grey), shapes);
    }

    // ── the button ───────────────────────────────────────────────

    public static Logo AtRest(bool problem) => new(null, 0, 0, problem, -1);

    /// <summary>A tap; ignored (the same button returned) while the logo moves. still: animations are switched off.</summary>
    public Logo Tap(int finished, double now, bool still) =>
        Run != null ? this : new(new(still ? "still" : "tap", Problem), now, finished, false, -1);

    /// <summary>The button at the time <paramref name="now"/>. finished: how many syncs ended; problem: of the last one.</summary>
    public Logo Next(bool configured, bool busy, int finished, bool problem, double now, bool still)
    {
        if (!configured)
            return Run != null || Problem || Since >= 0 ? AtRest(false) : this;
        var logo = this;
        var t = now - At;
        if (Run is { Answer: < 0 } waiting)
        {
            // One more that ended is the answer; the winding up always ends
            if (busy || finished <= Before || t < (waiting.Kind == "tap" ? Charge : waiting.Kind == "quiet" ? Patience : 0))
                return this;
            logo = this with { Run = waiting with { Answer = t, Problem = problem }, Since = -1 };
        }
        if (logo.Run is { } run)
        {
            if (t < Length(run))
                return logo;
            logo = AtRest(run.Problem);
        }
        if (busy)
        {
            // (with animations switched off there is nothing to wait for)
            if (still)
                return logo.Since < 0 ? logo : AtRest(logo.Problem);
            var since = logo.Since < 0 ? now : logo.Since;
            return now - since < Patience ? logo with { Since = since }
                : new(new("quiet", logo.Problem), now, finished, logo.Problem, -1);
        }
        if (problem != logo.Problem)
            return still ? AtRest(problem) : new(new("cross", logo.Problem, 0, problem), now, 0, logo.Problem, -1);
        return logo.Since < 0 ? logo : AtRest(logo.Problem);
    }

    /// <summary>When to look at the button again although nothing came: 0 with the next frame, -1 not at all.</summary>
    public double WakeAt => Run == null ? Since < 0 ? -1 : Since + Patience
        : Run.Kind != "still" ? 0
        : Run.Answer < 0 ? -1 : At + Length(Run);

    /// <summary>What to draw now.</summary>
    public LogoFrame Picture(double now) => Frame(Run ?? new("rest", Problem: Problem), now - At);

    /// <summary>After a tap, what is wrong is told once the logo stands crossed out.</summary>
    public bool Tells => Run == null || Run.Kind is not ("tap" or "still");
}
