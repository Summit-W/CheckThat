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
    // How far ahead the tasks, their background events and the calendar's ones show (Rules.Ranges)
    public string TaskRange { get; set; } = "all";
    public string BackgroundRange { get; set; } = "week";
    public string CalendarRange { get; set; } = "all";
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
                    TaskRange = Range(o, "task_range", "all", false),
                    // (up to 0.18 one switch hid the background calendars)
                    BackgroundRange = Range(o, "background_range", Hidden(o) ? "none" : "week", true),
                    CalendarRange = Range(o, "calendar_range", Hidden(o) ? "none" : "all", true),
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

    static bool Hidden(JsonObject o) => o["show_background"] is { } shown && !J.Truthy(shown);

    static string Range(JsonObject o, string key, string otherwise, bool background) =>
        J.Text(o[key]) is var range && Rules.Ranges(background).Contains(range) ? range : otherwise;

    public void Save(string? file = null)
    {
        file ??= Paths.SettingsFile;
        var o = new JsonObject
        {
            ["server"] = Server,
            ["token"] = Token,
            ["language"] = Language,
            ["task_range"] = TaskRange,
            ["background_range"] = BackgroundRange,
            ["calendar_range"] = CalendarRange,
            ["view"] = View,
            ["shortcut"] = Shortcut
        };
        Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(file))!);
        var temporary = file + ".tmp";
        File.WriteAllText(temporary, o.ToJsonString(new() { WriteIndented = true }), new UTF8Encoding(false));
        File.Move(temporary, file, overwrite: true);
    }
}
