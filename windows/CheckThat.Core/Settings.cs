using System.Text;
using System.Text.Json.Nodes;

namespace CheckThat.Core;

/// <summary>
/// Where the widget keeps its things: %LOCALAPPDATA%\CheckThat (CHECKTHAT_HOME overrides it,
/// for the tests). settings.json holds the server, token and choices; data.json the local
/// copy; versions\&lt;version&gt;\ the program itself, one folder per version.
/// </summary>
public static class Paths
{
    public static string Home
    {
        get
        {
            var custom = Environment.GetEnvironmentVariable("CHECKTHAT_HOME");
            return !string.IsNullOrEmpty(custom) ? custom
                : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "CheckThat");
        }
    }

    public static string SettingsFile => Path.Combine(Home, "settings.json");
    public static string DataFile => Path.Combine(Home, "data.json");
    public static string Versions => Path.Combine(Home, "versions");
}

public sealed class Settings
{
    public string Server { get; set; } = "";
    public string Token { get; set; } = "";
    public string Language { get; set; } = "";   // a language code (Texts.Languages), or "" for the system's
    public bool ShowBackground { get; set; } = true;
    public string View { get; set; } = "tasks";  // "tasks", "calendar" or "countdowns"
    public string Shortcut { get; set; } = Hotkey.Default;  // the add shortcut, "" for none

    public static Settings Load(string? file = null)
    {
        file ??= Paths.SettingsFile;
        try
        {
            if (File.Exists(file) && JsonNode.Parse(File.ReadAllText(file)) is JsonObject o)
                return new Settings
                {
                    Server = J.Text(o["server"]).Trim(),
                    Token = J.Text(o["token"]).Trim(),
                    Language = Texts.Known(J.Text(o["language"])) ? J.Text(o["language"]) : "",
                    ShowBackground = o["show_background"] is null || J.Truthy(o["show_background"]),
                    View = J.Text(o["view"]) is "calendar" or "countdowns" ? J.Text(o["view"]) : "tasks",
                    Shortcut = o["shortcut"] is null ? Hotkey.Default
                        : J.Text(o["shortcut"]) == "" ? "" : Hotkey.Parse(J.Text(o["shortcut"]))?.ToString() ?? Hotkey.Default
                };
        }
        catch (Exception)
        {
            // unreadable: the defaults, and the settings window asks again
        }
        return new Settings();
    }

    public void Save(string? file = null)
    {
        file ??= Paths.SettingsFile;
        var o = new JsonObject
        {
            ["server"] = Server,
            ["token"] = Token,
            ["language"] = Language,
            ["show_background"] = ShowBackground,
            ["view"] = View,
            ["shortcut"] = Shortcut
        };
        Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(file))!);
        var temporary = file + ".tmp";
        File.WriteAllText(temporary, o.ToJsonString(new() { WriteIndented = true }), new UTF8Encoding(false));
        File.Move(temporary, file, overwrite: true);
    }
}
