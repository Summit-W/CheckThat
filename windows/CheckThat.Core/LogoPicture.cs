namespace CheckThat.Core;

/// <summary>
/// Paints a <see cref="LogoFrame"/> into pixels (WinUI has no way to cut a shape out of another): BGRA with
/// premultiplied alpha, <paramref name="size"/> × <paramref name="size"/>, the field of <paramref name="field"/>
/// units around the middle of the logo (24; more leaves room for the ring and the rays).
/// </summary>
public sealed class LogoPicture(int size, double field)
{
    public readonly byte[] Pixels = new byte[size * size * 4];
    readonly float[] color = new float[size * size * 4];  // r, g, b (premultiplied), alpha

    public void Paint(LogoFrame frame, (double R, double G, double B) accent)
    {
        Array.Clear(color);
        double Disc(double v, double grey)
        {
            var white = v + (1 - v) * frame.Bright;
            return white + (grey - white) * frame.Grey;
        }
        var disc = (Disc(accent.R, 0.608), Disc(accent.G, 0.584), Disc(accent.B, 0.576));
        foreach (var shape in frame.Shapes)
            Add(shape, shape.Tone == "disc" ? disc : accent);
        for (var i = 0; i < size * size; i++)
        {
            Pixels[i * 4] = Byte(color[i * 4 + 2]);
            Pixels[i * 4 + 1] = Byte(color[i * 4 + 1]);
            Pixels[i * 4 + 2] = Byte(color[i * 4]);
            Pixels[i * 4 + 3] = Byte(color[i * 4 + 3]);
        }
    }

    static byte Byte(float v) => (byte)Math.Clamp(v * 255 + 0.5f, 0, 255);

    void Add(LogoShape shape, (double R, double G, double B) tone)
    {
        var unit = size / field;  // pixels in one unit
        double Px(double v) => (v - 12) * unit + size / 2.0;
        var half = shape.Width * unit / 2;
        // Only the pixels the shape can reach
        double x0, y0, x1, y1;
        if (shape.At is { } at)
        {
            var r = shape.R * unit + half;
            (x0, y0, x1, y1) = (Px(at[0]) - r, Px(at[1]) - r, Px(at[0]) + r, Px(at[1]) + r);
        }
        else
        {
            (x0, y0, x1, y1) = (size, size, 0, 0);
            foreach (var l in shape.Lines!)
            {
                x0 = Math.Min(x0, Px(Math.Min(l[0], l[2])) - half);
                y0 = Math.Min(y0, Px(Math.Min(l[1], l[3])) - half);
                x1 = Math.Max(x1, Px(Math.Max(l[0], l[2])) + half);
                y1 = Math.Max(y1, Px(Math.Max(l[1], l[3])) + half);
            }
        }
        for (var y = Math.Max(0, (int)y0 - 1); y < Math.Min(size, (int)y1 + 2); y++)
            for (var x = Math.Max(0, (int)x0 - 1); x < Math.Min(size, (int)x1 + 2); x++)
            {
                double px = x + 0.5, py = y + 0.5, outside;
                if (shape.At is { } middle)
                {
                    var far = Math.Sqrt((px - Px(middle[0])) * (px - Px(middle[0])) + (py - Px(middle[1])) * (py - Px(middle[1])));
                    outside = shape.Width > 0 ? Math.Abs(far - shape.R * unit) - half : far - shape.R * unit;
                }
                else
                {
                    var near = double.MaxValue;
                    foreach (var l in shape.Lines!)
                        near = Math.Min(near, FromLine(px, py, Px(l[0]), Px(l[1]), Px(l[2]), Px(l[3])));
                    outside = Math.Sqrt(near) - half;
                }
                // (how much of the pixel the shape covers, from its distance to the edge)
                var a = (float)(Math.Clamp(0.5 - outside, 0, 1) * shape.Alpha);
                if (a <= 0)
                    continue;
                var i = (y * size + x) * 4;
                var on = shape.Tone == "cut" ? 0 : a;
                color[i] = color[i] * (1 - a) + (float)tone.R * on;
                color[i + 1] = color[i + 1] * (1 - a) + (float)tone.G * on;
                color[i + 2] = color[i + 2] * (1 - a) + (float)tone.B * on;
                color[i + 3] = color[i + 3] * (1 - a) + on;
            }
    }

    // The square of the distance from a line
    static double FromLine(double x, double y, double ax, double ay, double bx, double by)
    {
        double dx = bx - ax, dy = by - ay, length = dx * dx + dy * dy;
        var k = length > 0 ? Math.Clamp(((x - ax) * dx + (y - ay) * dy) / length, 0, 1) : 0;
        double ex = x - ax - k * dx, ey = y - ay - k * dy;
        return ex * ex + ey * ey;
    }
}
