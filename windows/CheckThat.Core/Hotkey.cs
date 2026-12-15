namespace CheckThat.Core;

/// <summary>
/// The add shortcut as the settings keep it ("Win+Ctrl+T") and as Windows registers it
/// (RegisterHotKey: MOD_* flags and a virtual key). Letters, digits and F1–F24 with at
/// least one modifier; "" for none.
/// </summary>
public readonly record struct Hotkey(uint Modifiers, uint Key)
{
    public const string Default = "Win+Ctrl+T";

    public const uint Alt = 0x1;
    public const uint Ctrl = 0x2;
    public const uint Shift = 0x4;
    public const uint Win = 0x8;

    static readonly (string Name, uint Flag)[] Names = [("Win", Win), ("Ctrl", Ctrl), ("Alt", Alt), ("Shift", Shift)];

    /// <summary>Null for text that isn't a shortcut (also for "": no shortcut).</summary>
    public static Hotkey? Parse(string? text)
    {
        var parts = (text ?? "").Split('+', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length < 2)
            return null;
        uint modifiers = 0;
        foreach (var part in parts[..^1])
        {
            var flag = part.ToLowerInvariant() switch
            {
                "win" or "windows" or "super" or "meta" => Win,
                "ctrl" or "control" => Ctrl,
                "alt" => Alt,
                "shift" => Shift,
                _ => 0u
            };
            if (flag == 0 || (modifiers & flag) != 0)
                return null;
            modifiers |= flag;
        }
        var key = KeyOf(parts[^1].ToUpperInvariant());
        return key == 0 ? null : new Hotkey(modifiers, key);
    }

    static uint KeyOf(string name)
    {
        if (name.Length == 1 && (char.IsAsciiLetterUpper(name[0]) || char.IsAsciiDigit(name[0])))
            return name[0];
        if (name.Length is 2 or 3 && name[0] == 'F' && int.TryParse(name[1..], out var n) && n is >= 1 and <= 24)
            return (uint)(0x70 + n - 1);  // VK_F1…
        return 0;
    }

    public override string ToString()
    {
        var modifiers = Modifiers;
        var names = Names.Where(n => (modifiers & n.Flag) != 0).Select(n => n.Name);
        var key = Key >= 0x70 && Key <= 0x87 ? $"F{Key - 0x70 + 1}" : ((char)Key).ToString();
        return string.Join("+", names.Append(key));
    }
}
