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
}
