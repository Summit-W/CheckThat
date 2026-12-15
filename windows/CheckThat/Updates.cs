using System.Diagnostics;
using CheckThat.Core;

namespace CheckThat;

/// <summary>
/// Once an hour the widget asks its server for a new version (GET /windows/version). A
/// different one is downloaded into versions\&lt;version&gt;\ (CheckThat.Core.Updater); the
/// sign-in start and the shortcut then point at it and the new version takes over at once.
/// A version that can't be downloaded or unpacked changes nothing. A copy started from
/// elsewhere (a build of your own) never updates itself.
/// </summary>
sealed class Updates(Widget widget)
{
    bool checking;

    static bool Installed =>
        string.Equals(Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..")).TrimEnd('\\'),
                      Path.GetFullPath(Paths.Versions).TrimEnd('\\'), StringComparison.OrdinalIgnoreCase);

    public async Task CheckAsync()
    {
        if (checking || !widget.Store.Configured || !Installed)
            return;
        checking = true;
        try
        {
            using var http = new HttpClient { Timeout = TimeSpan.FromMinutes(5) };
            var updater = new Updater(http, widget.Settings.Server, Paths.Versions);
            var latest = await updater.LatestAsync();
            if (!Updater.Wants(Widget.Version, latest))
                return;
            // A version that crashed at its start isn't tried again; one still marked on trial
            // while this older one runs died without a word (in native code): the same
            var trial = Updater.TrialMark(Paths.Versions, latest!);
            if (File.Exists(trial))
                File.Move(trial, Updater.FailedMark(Paths.Versions, latest!), overwrite: true);
            if (File.Exists(Updater.FailedMark(Paths.Versions, latest!)))
                return;
            var folder = await updater.StageAsync(latest!, Widget.Version);
            if (folder == null)
                return;
            var exe = Path.Combine(folder, Updater.Program);
            // The new version waits until this one is gone, then shows itself; it takes over the
            // start at login only once it runs (Trial in Program.cs)
            var start = new ProcessStartInfo(exe) { UseShellExecute = false, WorkingDirectory = folder };
            start.ArgumentList.Add("--replace");
            start.ArgumentList.Add(Environment.ProcessId.ToString());
            start.ArgumentList.Add("--from");
            start.ArgumentList.Add(Widget.Version);
            Process.Start(start);
            widget.Quit();
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException or System.ComponentModel.Win32Exception)
        {
            Debug.WriteLine("CheckThat: the update failed: " + e.Message);
        }
        finally
        {
            checking = false;
        }
    }
}
