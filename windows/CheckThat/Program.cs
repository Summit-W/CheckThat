using System.Diagnostics;
using CheckThat.Core;
using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Markup;
using Microsoft.UI.Xaml.XamlTypeInfo;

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
            // (going back after a crash may wait for Windows' error report a while)
            owned = once.WaitOne(replacing ? TimeSpan.FromMinutes(2) : TimeSpan.Zero);
        }
        catch (AbandonedMutexException)
        {
            owned = true;
        }
        if (!owned)
            return 0;
        if (from != null && Updater.IsVersionName(from))
        {
            Updater.Prune(Paths.Versions, Widget.Version, from);  // keep this version and the one before it
            if (replacing && from != Widget.Version)
                Trial.Begin(from);
        }

        AppDomain.CurrentDomain.UnhandledException += (_, e) =>
        {
            Crash.Log(e.ExceptionObject as Exception);
            Trial.Failed();
        };
        TaskScheduler.UnobservedTaskException += (_, e) =>
        {
            Crash.Log(e.Exception);
            e.SetObserved();
        };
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

// Without XAML files there is no generated type information, so the XAML parser (which
// loads WinUI's own styles) learns its types from the controls' provider
sealed class App : Application, IXamlMetadataProvider
{
    readonly XamlControlsXamlMetaDataProvider types = new();
    Widget? widget;

    public IXamlType GetXamlType(Type type) => types.GetXamlType(type);
    public IXamlType GetXamlType(string fullName) => types.GetXamlType(fullName);
    public XmlnsDefinition[] GetXmlnsDefinitions() => types.GetXmlnsDefinitions();

    public App()
    {
        UnhandledException += (_, e) =>
        {
            Crash.Log(e.Exception, e.Message);
            Trial.Failed();
        };
    }

    protected override void OnLaunched(LaunchActivatedEventArgs args)
    {
        try
        {
            Resources.MergedDictionaries.Add(new XamlControlsResources());
            widget = new Widget();
            widget.Show();
            Trial.ConfirmLater();
        }
        catch (Exception e)
        {
            Crash.Log(e);
            Trial.Failed();
            throw;
        }
    }
}

/// <summary>What went wrong, for a bug report: crash.log beside the settings (the last few kept).</summary>
static class Crash
{
    public static void Log(Exception? e, string? message = null)
    {
        try
        {
            Directory.CreateDirectory(Paths.Home);
            var file = Path.Combine(Paths.Home, "crash.log");
            if (File.Exists(file) && new FileInfo(file).Length > 256 * 1024)
                File.Delete(file);
            File.AppendAllText(file, $"{DateTimeOffset.Now:O} CheckThat {Widget.Version}\n{message}\n{e}\n\n");
        }
        catch (Exception)
        {
            // nowhere to write it
        }
    }
}

/// <summary>
/// A new version on trial: started by the one before it (an update), it takes over the start at
/// login, the Start menu and Settings → Apps only after a minute without a crash. A crash before
/// that starts the version before it again and marks this one as failed, so it isn't fetched
/// again every hour.
/// </summary>
static class Trial
{
    static string? previous;  // the version before, while on trial
    static readonly TimeSpan Length = TimeSpan.FromMinutes(1);

    // A mark beside the versions while on trial: a crash in native code skips Failed, and the
    // version before, started again at login, finds the mark and won't fetch this one again
    public static void Begin(string from)
    {
        previous = from;
        try { File.WriteAllText(Updater.TrialMark(Paths.Versions, Widget.Version), ""); }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
    }

    public static void ConfirmLater()
    {
        if (previous == null)
            return;
        var timer = DispatcherQueue.GetForCurrentThread().CreateTimer();
        timer.Interval = Length;
        timer.IsRepeating = false;
        timer.Tick += (_, _) => Confirm();
        timer.Start();
    }

    /// <summary>The trial passed: a minute without a crash, or quit by the user before that.</summary>
    public static void Confirm()
    {
        if (Interlocked.Exchange(ref previous, null) == null)
            return;  // (not on trial, or a crash got there first)
        try { File.Delete(Updater.TrialMark(Paths.Versions, Widget.Version)); }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
        if (Environment.ProcessPath is { } exe)
            Startup.PointAt(exe, Widget.Version);
    }

    public static void Failed()
    {
        var from = Interlocked.Exchange(ref previous, null);
        if (from == null)
            return;
        try
        {
            File.WriteAllText(Updater.FailedMark(Paths.Versions, Widget.Version), "");
            var exe = Path.Combine(Paths.Versions, from, Updater.Program);
            if (!File.Exists(exe))
            {
                Crash.Log(null, "cannot go back: " + exe + " is missing");
                return;
            }
            var start = new ProcessStartInfo(exe) { UseShellExecute = false, WorkingDirectory = Path.GetDirectoryName(exe)! };
            start.ArgumentList.Add("--replace");  // (waits until this one is gone)
            start.ArgumentList.Add(Environment.ProcessId.ToString());
            Process.Start(start);
        }
        catch (Exception e)  // (inside a crash handler: anything, logged)
        {
            Crash.Log(e, "going back to " + from);
        }
    }
}
