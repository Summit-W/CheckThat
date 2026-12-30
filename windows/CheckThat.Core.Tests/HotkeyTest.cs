using CheckThat.Core;
using Xunit;

public class HotkeyTest
{
    [Fact]
    public void TheDefaultIsWinCtrlT()
    {
        var key = Hotkey.Parse(Hotkey.Default);
        Assert.Equal(new Hotkey(Hotkey.Win | Hotkey.Ctrl, 'T'), key);
        Assert.Equal("Win+Ctrl+T", key.ToString());
    }

    [Theory]
    [InlineData("ctrl + win + t", "Win+Ctrl+T")]
    [InlineData("Super+Control+t", "Win+Ctrl+T")]
    [InlineData("Shift+Alt+7", "Alt+Shift+7")]
    [InlineData("Ctrl+F12", "Ctrl+F12")]
    public void ItIsReadAsWrittenInManyWays(string text, string shown) =>
        Assert.Equal(shown, Hotkey.Parse(text).ToString());

    [Theory]
    [InlineData("")]
    [InlineData("T")]
    [InlineData("Ctrl+")]
    [InlineData("Ctrl+Ctrl+T")]
    [InlineData("Hyper+T")]
    [InlineData("Ctrl+Space")]
    [InlineData("Ctrl+F25")]
    public void NotAShortcut(string text) => Assert.Null(Hotkey.Parse(text));

    [Fact]
    public void TheSettingsKeepIt()
    {
        var file = Path.Combine(Path.GetTempPath(), $"checkthat-{Guid.NewGuid()}.json");
        try
        {
            Assert.Equal(Hotkey.Default, Settings.Load(file).Shortcut);
            new Settings { Shortcut = "Alt+Shift+N" }.Save(file);
            Assert.Equal("Alt+Shift+N", Settings.Load(file).Shortcut);
            new Settings { Shortcut = "" }.Save(file);
            Assert.Equal("", Settings.Load(file).Shortcut);  // turned off
        }
        finally
        {
            File.Delete(file);
        }
    }

    [Fact]
    public void VisibilityIsKeptAndTheOldSwitchBecomesIt()
    {
        var file = Path.GetTempFileName();
        try
        {
            File.WriteAllText(file, """{"server": "http://a", "show_background": false}""");
            var old = Settings.Load(file);
            Assert.Equal(("all", "none", "none"), (old.TaskRange, old.BackgroundRange, old.CalendarRange));
            old.CalendarRange = "month";
            old.Save(file);
            var kept = Settings.Load(file);
            Assert.Equal(("all", "none", "month"), (kept.TaskRange, kept.BackgroundRange, kept.CalendarRange));
            File.WriteAllText(file, """{"task_range": "none", "background_range": "year"}""");
            var odd = Settings.Load(file);
            Assert.Equal(("all", "week", "all"), (odd.TaskRange, odd.BackgroundRange, odd.CalendarRange));
        }
        finally
        {
            File.Delete(file);
        }
    }
}
