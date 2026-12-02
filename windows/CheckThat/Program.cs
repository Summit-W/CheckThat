using CheckThat.Core;
using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace CheckThat;

static class Program
{
    // CheckThat.exe                       the widget (once: a second start does nothing)
    // CheckThat.exe --replace <pid> --from <version>
    //                                     a new version taking over from the running one
    // CheckThat.exe --uninstall           removes the widget (Settings → Apps)
    [STAThread]
    static int Main(string[] args)
    {
        if (args.Contains("--uninstall"))
        {
            Startup.Uninstall();
            return 0;
        }
        var replacing = args.Contains("--replace");
        var from = After(args, "--from");

        using var once = new Mutex(false, @"Local\CheckThat.Widget");
        bool owned;
        try
        {
            owned = once.WaitOne(replacing ? TimeSpan.FromSeconds(30) : TimeSpan.Zero);
        }
        catch (AbandonedMutexException)
        {
            owned = true;
        }
        if (!owned)
            return 0;
        if (from != null && Updater.IsVersionName(from))
            Updater.Prune(Paths.Versions, Widget.Version, from);  // keep this version and the one before it

        WinRT.ComWrappersSupport.InitializeComWrappers();
        Application.Start(start =>
        {
            SynchronizationContext.SetSynchronizationContext(new DispatcherQueueSynchronizationContext(DispatcherQueue.GetForCurrentThread()));
            _ = new App();
        });
        once.ReleaseMutex();
        return 0;
    }

    static string? After(string[] args, string name)
    {
        var i = Array.IndexOf(args, name);
        return i >= 0 && i + 1 < args.Length ? args[i + 1] : null;
    }
}

sealed class App : Application
{
    Widget? widget;

    protected override void OnLaunched(LaunchActivatedEventArgs args)
    {
        Resources.MergedDictionaries.Add(new XamlControlsResources());
        widget = new Widget();
        widget.Show();
    }
}
