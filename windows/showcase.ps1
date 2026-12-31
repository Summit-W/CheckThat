# The picture of the Windows widget for the README: dark, in English, twice the size, with an orange accent and
# the made-up data of shared/showcase.json, at its time. Only for CI: it changes the clock, the display and the
# look of Windows.
#
#   windows/showcase.ps1 <server exe> <folder with the unpacked widget> <folder for the picture>
param([string]$Server, [string]$Widget, [string]$Out)
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true') { throw "This changes the clock and the display: only for CI." }
$root = Split-Path $PSScriptRoot
$showcase = Get-Content -Raw "$root/shared/showcase.json" | ConvertFrom-Json
New-Item -ItemType Directory -Force $Out | Out-Null

# Dark, and the accent #ff8250 (its light shades, the first three, are the ones a dark window uses): red, green, blue, 0
$personalize = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize'
New-Item -Force $personalize | Out-Null
Set-ItemProperty $personalize AppsUseLightTheme 0 -Type DWord
Set-ItemProperty $personalize SystemUsesLightTheme 0 -Type DWord
$accent = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Accent'
New-Item -Force $accent | Out-Null
$shades = 'ff8250', 'ff8250', 'ff8250', 'ff8250', 'd9632f', 'a84a20', '7a3414', 'ff8250'
Set-ItemProperty $accent AccentPalette ([byte[]]($shades | ForEach-Object { [Convert]::FromHexString($_ + '00') })) -Type Binary
Set-ItemProperty $accent AccentColorMenu ([BitConverter]::ToInt32([Convert]::FromHexString('ff8250ff'), 0)) -Type DWord

# 200 % on a display tall enough for the widget
Add-Type -TypeDefinition @'
using System; using System.Drawing; using System.Drawing.Imaging; using System.Runtime.InteropServices;
public static class Desk {
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] public struct Mode {
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string Name; public short Spec, Driver, Size, Extra; public int Fields, X, Y, Orientation, Fixed;
        public short Color, Duplex, YRes, TT, Collate; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string Form;
        public short LogPixels; public int Bits, Width, Height, Flags, Frequency, A, B, C, D, E, F, G, H;
    }
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern bool EnumDisplaySettingsW(string device, int n, ref Mode mode);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int ChangeDisplaySettingsW(ref Mode mode, int flags);
    [DllImport("user32.dll")] static extern bool SystemParametersInfoW(uint action, int param, IntPtr data, uint update);
    [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
    delegate bool EnumProc(IntPtr hwnd, IntPtr data);
    [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc proc, IntPtr data);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint pid);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr hwnd, out Rect rect);
    [DllImport("user32.dll")] static extern uint GetDpiForWindow(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool PrintWindow(IntPtr hwnd, IntPtr hdc, uint flags);
    [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr hwnd, int attribute, out Rect value, int size);
    public struct Rect { public int Left, Top, Right, Bottom; }

    // The lowest mode at least that tall
    public static string Tall(int height) {
        var mode = new Mode { Size = (short)Marshal.SizeOf<Mode>() }; var best = mode; var all = "";
        for (var n = 0; EnumDisplaySettingsW(null, n, ref mode); n++) {
            all += mode.Width + "x" + mode.Height + " ";
            if (mode.Height >= height && (best.Height == 0 || mode.Height < best.Height)) best = mode;
        }
        if (best.Height == 0) return "no display mode is tall enough: " + all;
        return "display " + best.Width + "x" + best.Height + ": " + ChangeDisplaySettingsW(ref best, 0);
    }
    [StructLayout(LayoutKind.Sequential)] struct Bar { public int Size; public IntPtr Window; public uint Message, Edge; public Rect Area; public IntPtr Param; }
    [DllImport("shell32.dll")] static extern IntPtr SHAppBarMessage(uint message, ref Bar bar);
    public static void HideTaskbar() { var bar = new Bar { Param = new IntPtr(1) }; bar.Size = Marshal.SizeOf<Bar>(); SHAppBarMessage(10, ref bar); }

    // Steps above the recommended scale: 125, 150, 175, 200 %
    public static bool Scale(int steps) { return SystemParametersInfoW(0x009F, steps, IntPtr.Zero, 1); }

    public static int[] Take(int pid, string file) {
        SetThreadDpiAwarenessContext(new IntPtr(-4));
        var found = IntPtr.Zero; Rect r = default;
        EnumWindows((h, d) => { GetWindowThreadProcessId(h, out var p); GetWindowRect(h, out var s); if (p == pid && IsWindowVisible(h) && s.Bottom - s.Top > 300) { found = h; r = s; return false; } return true; }, IntPtr.Zero);
        if (found == IntPtr.Zero) return new[] { 0, 0, 0 };
        using (var bitmap = new Bitmap(r.Right - r.Left, r.Bottom - r.Top, PixelFormat.Format32bppRgb)) {
            using (var g = Graphics.FromImage(bitmap)) { var hdc = g.GetHdc(); PrintWindow(found, hdc, 2); g.ReleaseHdc(hdc); }
            // (without the invisible edges a window is resized by)
            DwmGetWindowAttribute(found, 9, out var seen, Marshal.SizeOf<Rect>());
            var part = new Rectangle(seen.Left - r.Left, seen.Top - r.Top, seen.Right - seen.Left, seen.Bottom - seen.Top);
            using (var cut = bitmap.Clone(part, PixelFormat.Format32bppRgb)) cut.Save(file, ImageFormat.Png);
            return new[] { part.Width, part.Height, (int)GetDpiForWindow(found) };
        }
    }
}
'@ -ReferencedAssemblies System.Drawing.Common, System.Drawing.Primitives, System.Runtime, System.Runtime.InteropServices, System.Private.Windows.GdiPlus, System.Private.Windows.Core
[Desk]::Tall(1200)
[Desk]::HideTaskbar()  # (the widget fits in 1200 only without it)
"scale: $([Desk]::Scale(4))"

$zone = (Get-TimeZone).Id
$real = [DateTime]::UtcNow
$passed = [Diagnostics.Stopwatch]::StartNew()
$running = @()
try {
    Set-TimeZone -Id 'Central Europe Standard Time'
    # (what would set the clock right again)
    Stop-Service w32time, vmictimesync -Force -ErrorAction SilentlyContinue
    $day = ([DateTimeOffset]$showcase.now).LocalDateTime
    Set-Date $day | Out-Null
    $data = Join-Path $env:RUNNER_TEMP 'showcase'
    New-Item -ItemType Directory -Force "$data/home" | Out-Null
    $env:CHECKTHAT_DB = "$data\checkthat.db"; $env:CHECKTHAT_ADDR = '127.0.0.1:16385'; $env:CHECKTHAT_MIRRORS_DIR = "$data\mirrors"; $env:TZ = $showcase.zone
    $running += Start-Process $Server -ArgumentList serve -PassThru -NoNewWindow
    Start-Sleep 2
    $token = (& $Server token create showcase | Select-Object -Last 1).Trim()
    $env:TZ = $null  # (Python takes the zone of Windows)
    python "$root/desktop/tests/showcase.py" seed http://127.0.0.1:16385 $token
    if ($LASTEXITCODE -ne 0) { throw 'the data' }
    $env:CHECKTHAT_HOME = "$data\home"
    @{ server = 'http://127.0.0.1:16385'; token = $token; language = 'en' } | ConvertTo-Json | Set-Content -Encoding utf8 "$data\home\settings.json"
    $app = Start-Process "$Widget\CheckThat.exe" -PassThru
    $running += $app
    Start-Sleep 20
    $width, $height, $dpi = [Desk]::Take($app.Id, "$Out\windows.png")
    "window ${width}x$height at $dpi dpi"
    if ((Get-Date).Date -ne $day.Date) { throw "the clock did not stay at ${day}: $(Get-Date)" }
    if ($dpi -ne 192) { throw 'the picture is not twice the size' }
    @{ radius = 16 } | ConvertTo-Json | Set-Content "$Out\windows.json"  # Windows 11 rounds windows by 8
} finally {
    $running | ForEach-Object { Stop-Process -Id $_.Id -ErrorAction SilentlyContinue }
    Set-Date ($real + $passed.Elapsed).ToLocalTime() | Out-Null
    Set-TimeZone -Id $zone
}
