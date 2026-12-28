using Xunit;

namespace CheckThat.Core.Tests;

public class OneThreadTest
{
    /// <summary>Something the test didn't wait for can come back after its end; it must not bring the test run down.</summary>
    [Fact]
    public void WhatComesAfterTheEndIsDropped()
    {
        SynchronizationContext? context = null;
        OneThread.Run(async () =>
        {
            context = SynchronizationContext.Current;
            await Task.Yield();
        });
        var ran = false;
        context!.Post(_ => ran = true, null);
        Assert.False(ran);
    }
}
