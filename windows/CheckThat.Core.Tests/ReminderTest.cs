using CheckThat.Core;
using Xunit;

public class ReminderTest
{
    [Theory]
    // The item's own reminder from TickTick stays only with the kind of time it came with
    [InlineData("other", true, true, "other")]
    [InlineData("other", false, false, "none")]
    // A picked one that no longer fits: back to the item's own, else none
    [InlineData("15", true, true, "15")]
    [InlineData("day0", true, true, "other")]
    [InlineData("day0", true, false, "none")]
    [InlineData("none", true, true, "none")]
    public void TheReminderFollowsTheTime(string key, bool hasTime, bool otherFits, string expected) =>
        Assert.Equal(expected, Rules.FittingReminder(key, hasTime, otherFits));
}
