using System.Collections.Concurrent;

namespace CheckThat.Core.Tests;

/// <summary>
/// Runs a test on one thread with its awaits coming back to it, the way the store runs
/// in the app (on the UI thread), so a sync in progress and a change made meanwhile take turns.
/// </summary>
sealed class OneThread : SynchronizationContext
{
    readonly BlockingCollection<(SendOrPostCallback? Callback, object? State)> queue = new();

    public override void Post(SendOrPostCallback d, object? state) => queue.Add((d, state));

    public static void Run(Func<Task> body)
    {
        var previous = Current;
        var context = new OneThread();
        SetSynchronizationContext(context);
        try
        {
            var task = body();
            // The end is an empty item. The queue stays open: what comes later is left in it and never runs
            task.ContinueWith(_ => context.queue.Add((null, null)), TaskScheduler.Default);
            while (context.queue.Take() is { Callback: { } callback, State: var state })
                callback(state);
            task.GetAwaiter().GetResult();
        }
        finally
        {
            SetSynchronizationContext(previous);
        }
    }
}
