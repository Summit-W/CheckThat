using CheckThat.Core;
using Xunit;

namespace CheckThat.Core.Tests;

/// <summary>The pixels of the logo; how it moves is checked against logic.js (SharedCasesTest).</summary>
public class LogoTest
{
    static readonly (double, double, double) Violet = (0.4, 0.2, 0.8);

    // Blue, green, red and alpha at a place of the 24 × 24 field
    static (int B, int G, int R, int A) At(LogoPicture picture, int size, double field, double x, double y)
    {
        int Px(double v) => (int)((v - 12) * size / field + size / 2.0);
        var i = (Px(y) * size + Px(x)) * 4;
        return (picture.Pixels[i], picture.Pixels[i + 1], picture.Pixels[i + 2], picture.Pixels[i + 3]);
    }

    static LogoPicture Painted(Logo logo, double now, int size = 184)
    {
        var picture = new LogoPicture(size, 46);
        picture.Paint(logo.Picture(now), Violet);
        return picture;
    }

    [Fact]
    public void TheHandsAreReallyCutOut()
    {
        var picture = Painted(Logo.AtRest(false), 0);
        Assert.Equal((204, 51, 102, 255), At(picture, 184, 46, 7, 14));   // the disc in the accent colour
        Assert.Equal(0, At(picture, 184, 46, 11.6, 9).A);                 // the short hand
        Assert.Equal(0, At(picture, 184, 46, 17, 12.3).A);                // the long one…
        Assert.Equal(0, At(picture, 184, 46, 20.3, 12.3).A);              // …through the edge
        Assert.Equal(0, At(picture, 184, 46, 1, 1).A);
    }

    [Fact]
    public void AProblemIsGreyAndCrossedOut()
    {
        var picture = Painted(Logo.AtRest(true), 0);
        Assert.Equal((147, 149, 155, 255), At(picture, 184, 46, 12, 12));  // the line
        Assert.Equal(0, At(picture, 184, 46, 13.2, 10.8).A);               // the gap beside it
    }

    [Fact]
    public void TheRingFitsInThePicture()
    {
        var logo = new Logo(new LogoRun("tap", Answer: 2100), 0, 0, false, -1);
        for (double t = 0; t < 3800; t += 20)
        {
            var picture = Painted(logo, t, 84);
            for (var i = 0; i < 84; i++)
                foreach (var at in new[] { i, 83 * 84 + i, i * 84, i * 84 + 83 })
                    Assert.True(picture.Pixels[at * 4 + 3] < 26, $"cut off at {t} ms");
        }
    }
}
