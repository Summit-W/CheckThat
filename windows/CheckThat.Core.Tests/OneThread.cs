using System.Collections.Concurrent;

namespace CheckThat.Core.Tests;

/// <summary>
/// Runs a test on one thread with its awaits coming back to it, the way the store runs
/// in the app (on the UI thread), so a sync in progress and a change made meanwhile take turns.
/// </summary>
sealed class OneThread : SynchronizationContext
{
    readonly BlockingCollection<(SendOrPostCallback, object?)> queue = new();

    public override void Post(SendOrPostCallback d, object? state) => queue.Add((d, state));

    public static void Run(Func<Task> body)
    {
        var previous = Current;
        var context = new OneThread();
        SetSynchronizationContext(context);
        try
        {
            var task = body();
            task.ContinueWith(_ => context.queue.CompleteAdding(), TaskScheduler.Default);
            foreach (var (callback, state) in context.queue.GetConsumingEnumerable())
                callback(state);
            task.GetAwaiter().GetResult();
        }
        finally
        {
            SetSynchronizationContext(previous);
        }
    }
}
