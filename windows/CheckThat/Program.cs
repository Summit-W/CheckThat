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

        AppDomain.CurrentDomain.UnhandledException += (_, e) => Crash.Log(e.ExceptionObject as Exception);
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
        UnhandledException += (_, e) => Crash.Log(e.Exception, e.Message);
    }

    protected override void OnLaunched(LaunchActivatedEventArgs args)
    {
        try
        {
            Resources.MergedDictionaries.Add(new XamlControlsResources());
            widget = new Widget();
            widget.Show();
        }
        catch (Exception e)
        {
            Crash.Log(e);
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
