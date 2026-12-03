using System.Globalization;

namespace CheckThat.Core;

// Texts in both languages: the shared ones (Texts.g.cs, from logic.js) and the few
// only the Windows widget has (its settings window, quitting).
public static partial class Texts
{
    static readonly Dictionary<string, string> WindowsCs = new()
    {
        ["settings"] = "Nastavení",
        ["server_url"] = "Adresa serveru",
        ["server_url_hint"] = "http://server:16384",
        ["token"] = "Token zařízení",
        ["language"] = "Jazyk",
        ["language_system"] = "Podle systému",
        ["language_cs"] = "Čeština",
        ["language_en"] = "English",
        ["show_background"] = "Zobrazovat podkladové kalendáře",
        ["start_at_login"] = "Spouštět po přihlášení",
        ["quit"] = "Ukončit",
        ["version"] = "Verze {version}",
        ["custom_time"] = "Jiný čas",
    };

    static readonly Dictionary<string, string> WindowsEn = new()
    {
        ["settings"] = "Settings",
        ["server_url"] = "Server address",
        ["server_url_hint"] = "http://server:16384",
        ["token"] = "Device token",
        ["language"] = "Language",
        ["language_system"] = "Same as the system",
        ["language_cs"] = "Čeština",
        ["language_en"] = "English",
        ["show_background"] = "Show background calendars",
        ["start_at_login"] = "Start when I sign in",
        ["quit"] = "Quit",
        ["version"] = "Version {version}",
        ["custom_time"] = "Other time",
    };

    // 'cs' or 'en': the one configured, else the system's language
    public static string Language(string? configured, string? localeName)
    {
        if (configured is "cs" or "en")
            return configured;
        return (localeName ?? "").StartsWith("cs", StringComparison.Ordinal) ? "cs" : "en";
    }

    public static string SystemLanguage(string? configured) =>
        Language(configured, CultureInfo.CurrentUICulture.Name);

    public static string T(string lang, string key, IReadOnlyDictionary<string, object>? values = null)
    {
        var cs = lang == "cs";
        var text = (cs ? Cs : En).TryGetValue(key, out var shared) ? shared
            : (cs ? WindowsCs : WindowsEn).TryGetValue(key, out var own) ? own
            : (cs ? En : WindowsEn).GetValueOrDefault(key, key);
        if (values != null)
            foreach (var (name, value) in values)
                text = text.Replace("{" + name + "}", Convert.ToString(value, CultureInfo.InvariantCulture));
        return text;
    }

    public static string T(string lang, string key, string name, object value) =>
        T(lang, key, new Dictionary<string, object> { [name] = value });

    public static string[] List(string lang, string key) => (lang == "cs" ? CsLists : EnLists)[key];
}
