using System.IO.Compression;

namespace CheckThat.Core;

/// <summary>
/// New versions come from the user's own server, as with the Plasma widget: once an hour
/// the widget asks GET /windows/version and, when the server has a different one,
/// downloads /windows/checkthat-windows.zip into versions\&lt;version&gt;\. The app then
/// starts that one (and points the sign-in start at it). A download that fails or lacks
/// the program leaves everything as it was.
/// </summary>
public sealed class Updater(HttpClient http, string server, string versionsDir)
{
    public const string Archive = "checkthat-windows.zip";
    public const string Program = "CheckThat.exe";

    string Url(string path) => server.TrimEnd('/') + path;

    /// <summary>The version the server hands out, or null when it can't be asked.</summary>
    public async Task<string?> LatestAsync(CancellationToken cancel = default)
    {
        try
        {
            using var response = await http.GetAsync(Url("/windows/version"), cancel);
            if (!response.IsSuccessStatusCode)
                return null;
            var text = (await response.Content.ReadAsStringAsync(cancel)).Trim();
            return IsVersionName(text) ? text : null;
        }
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException or InvalidOperationException or UriFormatException)
        {
            return null;
        }
    }

    // Becomes a folder name: no paths, nothing odd
    public static bool IsVersionName(string text) =>
        text.Length is > 0 and <= 40 && text.All(c => char.IsAsciiLetterOrDigit(c) || c is '.' or '-' or '_') && text != "." && text != "..";

    /// <summary>A file marking a version that crashed at its start (kept when the folders are pruned).</summary>
    public static string FailedMark(string versionsDir, string version) => Path.Combine(versionsDir, ".failed-" + version);

    /// <summary>A file marking a version on trial (started by an update, not confirmed yet).</summary>
    public static string TrialMark(string versionsDir, string version) => Path.Combine(versionsDir, ".trial-" + version);

    public static bool Wants(string installed, string? latest) => !string.IsNullOrEmpty(latest) && latest != installed;

    /// <summary>Downloads and unpacks the server's version; its folder, or null when that failed
    /// or the download isn't the <paramref name="announced"/> version (never the
    /// <paramref name="running"/> one's folder, which stays for going back).</summary>
    public async Task<string?> StageAsync(string announced, string running, CancellationToken cancel = default)
    {
        Directory.CreateDirectory(versionsDir);
        var zip = Path.Combine(versionsDir, "download.zip");
        var unpacked = Path.Combine(versionsDir, "download");
        try
        {
            TryDelete(unpacked);
            using (var response = await http.GetAsync(Url("/windows/" + Archive), HttpCompletionOption.ResponseHeadersRead, cancel))
            {
                if (!response.IsSuccessStatusCode)
                    return null;
                await using var file = File.Create(zip);
                await response.Content.CopyToAsync(file, cancel);
            }
            ZipFile.ExtractToDirectory(zip, unpacked);
            var versionFile = Path.Combine(unpacked, "VERSION");
            var version = File.Exists(versionFile) ? File.ReadAllText(versionFile).Trim() : "";
            if (!IsVersionName(version) || version != announced || version == running
                || !File.Exists(Path.Combine(unpacked, Program)))
                return null;
            var target = Path.Combine(versionsDir, version);
            TryDelete(target);
            Directory.Move(unpacked, target);
            return target;
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException or InvalidDataException
                                       or HttpRequestException or TaskCanceledException or InvalidOperationException or UriFormatException)
        {
            return null;
        }
        finally
        {
            TryDelete(unpacked);
            try { File.Delete(zip); } catch (IOException) { }
        }
    }

    /// <summary>Removes the versions other than these (the running one and the one before it).</summary>
    public static void Prune(string versionsDir, params string?[] keep)
    {
        if (!Directory.Exists(versionsDir))
            return;
        foreach (var dir in Directory.GetDirectories(versionsDir))
            if (!keep.Contains(Path.GetFileName(dir)))
                TryDelete(dir);
    }

    static void TryDelete(string dir)
    {
        try
        {
            if (Directory.Exists(dir))
                Directory.Delete(dir, recursive: true);
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            // still in use (the version running): next time
        }
    }
}
