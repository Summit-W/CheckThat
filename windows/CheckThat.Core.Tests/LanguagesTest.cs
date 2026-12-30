using CheckThat.Core;
using Xunit;

namespace CheckThat.Core.Tests;

/// <summary>Every language (shared/i18n) fills in every text, with its plural forms and ordinals.</summary>
public class LanguagesTest
{
    static readonly Dictionary<string, object> Values = new()
    {
        ["n"] = 3, ["time"] = "9:00", ["when"] = "x", ["error"] = "e", ["title"] = "t", ["rule"] = "r",
        ["calendar"] = "c", ["name"] = "n", ["version"] = "1", ["label"] = "l",
    };

    [Fact]
    public void EveryLanguageHasEveryText()
    {
        Assert.Equal(34, Texts.Languages.Length);
        var keys = new[] { "title", "add_placeholder", "waiting", "until", "reminder_minutes", "repeat_every_WEEKLY", "days",
            "will_be", "settings", "server_url", "token", "language", "language_system", "visibility", "tab_named", "rangeOff", "rangeShort", "rangeWeek", "rangeMonth", "rangeAll", "start_at_login",
            "quit", "version", "custom_time", "read_only", "hide_calendar" };
        foreach (var (code, name) in Texts.Languages)
        {
            Assert.False(string.IsNullOrWhiteSpace(name));
            Assert.Equal(code, Texts.Language(code, "ja-JP"));
            foreach (var key in keys)
            {
                var text = Texts.T(code, key, Values);
                Assert.DoesNotContain("{", text);
                Assert.False(string.IsNullOrWhiteSpace(text), $"{code}.{key}");
            }
            Assert.Equal(7, Texts.List(code, "weekdays").Length);
            Assert.Equal(12, Texts.List(code, "months_short").Length);
        }
    }

    [Theory]
    [InlineData("de-DE", "de")]
    [InlineData("nn-NO", "nb")]
    [InlineData("sr-Latn-RS", "sr")]
    [InlineData("pt-BR", "pt")]
    [InlineData("ja-JP", "en")]
    [InlineData("", "en")]
    public void LanguageOfTheSystem(string culture, string expected) => Assert.Equal(expected, Texts.Language("", culture));

    [Fact]
    public void PluralsAndOrdinals()
    {
        Assert.Equal("Co 22 tygodnie", Texts.T("pl", "repeat_every_WEEKLY", "n", 22));
        Assert.Equal("Co 25 tygodni", Texts.T("pl", "repeat_every_WEEKLY", "n", 25));
        Assert.Equal("Var 2:a vecka", Texts.T("sv", "repeat_every_WEEKLY", "n", 2));
        Assert.Equal("Var 3:e vecka", Texts.T("sv", "repeat_every_WEEKLY", "n", 3));
        Assert.Equal("dní", Rules.DaysWord(5, "cs"));
        Assert.Equal("diena", Rules.DaysWord(21, "lt"));
        Assert.Equal("dienų", Rules.DaysWord(15, "lt"));
        Assert.Equal("Каждые 5 дней", Texts.T("ru", "repeat_every_DAILY", "n", 5));
    }
}
