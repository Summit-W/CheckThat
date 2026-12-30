using System.Globalization;
using System.Text.RegularExpressions;

namespace CheckThat.Core;

// The widget's texts in every language (Texts.g.cs, generated from shared/i18n), the same
// as the desktop widgets' TEXTS in logic.js.
public static partial class Texts
{
    // The language the widget speaks: the one picked in its settings, else the system's
    // ("de-DE", "sr-Latn-RS", "nb-NO"…), else English
    public static string Language(string? configured, string? localeName)
    {
        if (!string.IsNullOrEmpty(configured) && Strings.ContainsKey(configured))
            return configured;
        var code = (localeName ?? "").ToLowerInvariant().Split('-', '_', '.', '@')[0];
        if (code is "no" or "nn")
            code = "nb";
        return Strings.ContainsKey(code) ? code : "en";
    }

    public static bool Known(string? code) => code != null && Strings.ContainsKey(code);

    public static string SystemLanguage(string? configured) =>
        Language(configured, CultureInfo.CurrentUICulture.Name);

    /// <summary>The BCP 47 tag for the date and time pickers ("cs-CZ", "en-GB"…)</summary>
    public static string Tag(string lang) => Tags.GetValueOrDefault(lang, "en-GB");

    // The CLDR plural category of a whole number (the same rules as shared/i18n/rules.mjs)
    public static string PluralCategory(string rule, long n)
    {
        n = Math.Abs(n);
        long n10 = n % 10, n100 = n % 100;
        var teen = n100 is >= 12 and <= 14;
        return rule switch
        {
            "fr" => n is 0 or 1 ? "one" : "other",
            "cs" => n == 1 ? "one" : n is >= 2 and <= 4 ? "few" : "other",
            "pl" => n == 1 ? "one" : n10 is >= 2 and <= 4 && !teen ? "few" : "many",
            "ru" => n10 == 1 && n100 != 11 ? "one" : n10 is >= 2 and <= 4 && !teen ? "few" : "many",
            "hr" => n10 == 1 && n100 != 11 ? "one" : n10 is >= 2 and <= 4 && !teen ? "few" : "other",
            "sl" => n100 == 1 ? "one" : n100 == 2 ? "two" : n100 is 3 or 4 ? "few" : "other",
            "lt" => n100 is >= 11 and <= 19 ? "other" : n10 == 1 ? "one" : n10 >= 2 ? "few" : "other",
            "lv" => n10 == 0 || n100 is >= 11 and <= 19 ? "zero" : n10 == 1 ? "one" : "other",
            "ro" => n == 1 ? "one" : n == 0 || n100 is >= 1 and <= 19 ? "few" : "other",
            "mk" => n10 == 1 && n100 != 11 ? "one" : "other",
            "ga" => n == 1 ? "one" : n == 2 ? "two" : n is >= 3 and <= 6 ? "few" : n is >= 7 and <= 10 ? "many" : "other",
            _ => n == 1 ? "one" : "other",
        };
    }

    // The CLDR ordinal category ('1st', '2nd'…) where the ordinal changes with the number
    public static string OrdinalCategory(string rule, long n)
    {
        n = Math.Abs(n);
        long n10 = n % 10, n100 = n % 100;
        return rule switch
        {
            "en" => n10 == 1 && n100 != 11 ? "one" : n10 == 2 && n100 != 12 ? "two" : n10 == 3 && n100 != 13 ? "few" : "other",
            "fr" => n == 1 ? "one" : "other",
            "ca" => n is 1 or 3 ? "one" : n == 2 ? "two" : n == 4 ? "few" : "other",
            "sv" => n10 is 1 or 2 && n100 != 11 && n100 != 12 ? "one" : "other",
            "mk" => n10 == 1 && n100 != 11 ? "one" : n10 == 2 && n100 != 12 ? "two"
                : n10 is 7 or 8 && n100 != 17 && n100 != 18 ? "many" : "other",
            "be" => n10 is 2 or 3 && n100 != 12 && n100 != 13 ? "few" : "other",
            "uk" => n10 == 3 && n100 != 13 ? "few" : "other",
            "sq" => n == 1 ? "one" : n10 == 4 && n100 != 14 ? "many" : "other",
            "bg" => n10 == 1 && n100 != 11 ? "one" : n10 == 2 && n100 != 12 ? "two"
                : n10 is 3 or 4 && n100 != 13 && n100 != 14 ? "few"
                : n10 is 7 or 8 && n100 != 17 && n100 != 18 ? "many" : "other",
            _ => "other",
        };
    }

    /// <summary>A text in the language, {name} filled in; plural forms are chosen by {n} (or by count),
    /// and {nth} is {n} as an ordinal ('2nd', '2.', '2:a').</summary>
    public static string T(string lang, string key, IReadOnlyDictionary<string, object>? values = null, long? count = null)
    {
        if (!Strings.ContainsKey(lang))
            lang = "en";
        // The language's own text or plural forms, else English's
        if (!Strings[lang].ContainsKey(key) && !Plurals[lang].ContainsKey(key))
            lang = "en";
        string text;
        if (Plurals[lang].TryGetValue(key, out var forms))
        {
            var n = count ?? (values != null && values.TryGetValue("n", out var v) ? Convert.ToInt64(v, CultureInfo.InvariantCulture) : 0);
            text = forms.GetValueOrDefault(PluralCategory(Strings[lang]["plural"], n)) ?? forms["other"];
        }
        else
        {
            text = Strings[lang].GetValueOrDefault(key, key);
        }
        if (values != null && values.TryGetValue("n", out var nValue) && text.Contains("{nth}"))
        {
            var n = Convert.ToInt64(nValue, CultureInfo.InvariantCulture);
            var ordinals = Plurals[lang]["ordinal_forms"];
            var form = ordinals.GetValueOrDefault(OrdinalCategory(Strings[lang]["ordinal"], n)) ?? ordinals["other"];
            text = text.Replace("{nth}", form.Replace("{n}", n.ToString(CultureInfo.InvariantCulture)));
        }
        if (values != null)
            foreach (var (name, value) in values)
                text = text.Replace("{" + name + "}", Convert.ToString(value, CultureInfo.InvariantCulture));
        return text;
    }

    /// <summary>Whether there is such a text at all.</summary>
    public static bool Has(string key) => Strings["en"].ContainsKey(key);

    public static string T(string lang, string key, string name, object value) =>
        T(lang, key, new Dictionary<string, object> { [name] = value });

    public static string[] List(string lang, string key) => (Lists.GetValueOrDefault(lang) ?? Lists["en"])[key];

    // A date by the language's pattern (see formatDate in logic.js)
    public static string FormatDate(string pattern, DateTime date, string lang)
    {
        var weekday = ((int)date.DayOfWeek + 6) % 7;
        return Regex.Replace(pattern, @"\{(\w+)\}", m => m.Groups[1].Value switch
        {
            "d" => date.Day.ToString(CultureInfo.InvariantCulture),
            "m" => date.Month.ToString(CultureInfo.InvariantCulture),
            "y" => date.Year.ToString(CultureInfo.InvariantCulture),
            "mon" => List(lang, "months_short")[date.Month - 1],
            "month" => List(lang, "months")[date.Month - 1],
            "monthOf" => List(lang, "months_of")[date.Month - 1],
            "weekday" => List(lang, "weekdays_long")[weekday],
            "wd" => List(lang, "weekdays")[weekday],
            _ => m.Value,
        });
    }
}
