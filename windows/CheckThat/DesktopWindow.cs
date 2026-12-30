using System.Runtime.InteropServices;
using Microsoft.UI;
using Microsoft.UI.Composition.SystemBackdrops;
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Media;
using CheckThat.Core;
using WinRT.Interop;

namespace CheckThat;

/// <summary>
/// The widget's window: no frame, rounded corners, blurred desktop behind it (Desktop
/// Acrylic on Windows 11, a plain colour before), in the top-right corner of the main
/// screen's work area. It stays under the other windows, isn't on the taskbar or in
/// Alt+Tab, and comes back into view when the desktop is shown (Win+D). After a change of
/// monitor, resolution or scale it moves back into the corner. The add shortcut brings it
/// above the windows with the keyboard.
/// </summary>
sealed class DesktopWindow : Window
{
    public const int WidthDip = 360;
    public const int HeightDip = 560;
    const int MarginDip = 12;

    readonly IntPtr hwnd;

    public IntPtr Handle => hwnd;

    readonly Native.SubclassProc subclass;     // kept alive: Windows calls it
    readonly Native.WinEventProc foreground;   // kept alive too
    readonly IntPtr hook;
    bool raised;                                // shown above the windows while the desktop is in front
    const int HotkeyId = 1;
    bool hotkeyRegistered;
    IntPtr before;                              // the window in front before the shortcut raised this one

    /// <summary>In front because of the add shortcut, until lowered or another window comes forward.</summary>
    public bool Summoned { get; private set; }

    /// <summary>The add shortcut was pressed.</summary>
    public event Action? HotkeyPressed;

    public DesktopWindow()
    {
        Title = "CheckThat";
        hwnd = WindowNative.GetWindowHandle(this);

        var presenter = OverlappedPresenter.Create();
        presenter.IsResizable = false;
        presenter.IsMaximizable = false;
        presenter.IsMinimizable = false;
        presenter.SetBorderAndTitleBar(true, false);
        AppWindow.SetPresenter(presenter);
        AppWindow.IsShownInSwitchers = false;
        var icon = Path.Combine(AppContext.BaseDirectory, "Assets", "CheckThat.ico");
        if (File.Exists(icon))
            AppWindow.SetIcon(icon);

        var round = Native.DwmwcpRound;
        Native.DwmSetWindowAttribute(hwnd, Native.DwmwaWindowCornerPreference, ref round, sizeof(int));

        if (Native.IsWindows11 && DesktopAcrylicController.IsSupported())
            SystemBackdrop = new DesktopAcrylicBackdrop();

        subclass = WindowProc;
        Native.SetWindowSubclass(hwnd, subclass, 1, IntPtr.Zero);
        foreground = ForegroundChanged;
        hook = Native.SetWinEventHook(Native.EventSystemForeground, Native.EventSystemForeground, IntPtr.Zero,
            foreground, 0, 0, Native.WinEventOutOfContext);
        Closed += (_, _) =>
        {
            SetHotkey("");
            if (hook != IntPtr.Zero)
                Native.UnhookWinEvent(hook);
        };
    }

    /// <summary>Without the acrylic (Windows 10): the theme's plain background.</summary>
    public bool HasBackdrop => SystemBackdrop != null;

    public void ShowInCorner()
    {
        PlaceInCorner();
        AppWindow.Show(false);  // shown without taking the focus from what the user is doing
        SendToBottom();
    }

    /// <summary>The add shortcut; false when Windows refuses it (another program has it).
    /// "" turns it off.</summary>
    public bool SetHotkey(string shortcut)
    {
        if (hotkeyRegistered)
            Native.UnregisterHotKey(hwnd, HotkeyId);
        hotkeyRegistered = false;
        if (shortcut == "")
            return true;
        if (Hotkey.Parse(shortcut) is not { } key)
            return false;
        hotkeyRegistered = Native.RegisterHotKey(hwnd, HotkeyId, key.Modifiers | Native.ModNoRepeat, key.Key);
        return hotkeyRegistered;
    }

    /// <summary>Above the other windows with the keyboard (the add shortcut), until the next
    /// window comes to the front or <see cref="Lower"/>.</summary>
    public void Raise()
    {
        var front = Native.GetForegroundWindow();
        before = front != hwnd ? front : IntPtr.Zero;
        Summoned = true;
        raised = true;
        if (Native.IsIconic(hwnd))
            Native.ShowWindow(hwnd, Native.SwShowNoActivate);
        Native.SetWindowPos(hwnd, Native.HwndTop, 0, 0, 0, 0, Native.SwpNoMove | Native.SwpNoSize | Native.SwpShowWindow);
        if (Native.SetForegroundWindow(hwnd) && Native.GetForegroundWindow() == hwnd)
            return;
        // Windows may keep the front for the window that has it: joined to its input for a
        // moment, this one may take it
        var other = Native.GetWindowThreadProcessId(Native.GetForegroundWindow(), IntPtr.Zero);
        var self = Native.GetCurrentThreadId();
        if (other == 0 || other == self)
            return;
        Native.AttachThreadInput(self, other, true);
        Native.SetForegroundWindow(hwnd);
        Native.AttachThreadInput(self, other, false);
    }

    /// <summary>Back under the windows, and the keyboard back to the window that had it.</summary>
    public void Lower()
    {
        var previous = before;
        SendToBottom();
        if (previous != IntPtr.Zero && Native.IsWindow(previous))
            Native.SetForegroundWindow(previous);
    }

    /// <summary>Where it is, while its own system window (choosing a file) is in front.</summary>
    public bool Holding { get; set; }

    double Scale => Math.Max(1, Native.GetDpiForWindow(hwnd)) / 96.0;

    void PlaceInCorner()
    {
        var area = DisplayArea.Primary.WorkArea;
        var scale = Scale;
        var width = (int)Math.Round(WidthDip * scale);
        var height = (int)Math.Round(Math.Min(HeightDip * scale, area.Height - 2 * MarginDip * scale));
        var margin = (int)Math.Round(MarginDip * scale);
        AppWindow.MoveAndResize(new Windows.Graphics.RectInt32(area.X + area.Width - width - margin, area.Y + margin, width, height));
    }

    void SendToBottom()
    {
        raised = false;
        Summoned = false;
        before = IntPtr.Zero;
        Native.SetWindowPos(hwnd, Native.HwndBottom, 0, 0, 0, 0, Native.SwpNoMove | Native.SwpNoSize | Native.SwpNoActivate);
    }

    // The desktop came to the front (Win+D, or a click on the desktop): show the widget above it
    void BringAboveDesktop()
    {
        raised = true;
        if (Native.IsIconic(hwnd))
            Native.ShowWindow(hwnd, Native.SwShowNoActivate);
        Native.SetWindowPos(hwnd, Native.HwndTop, 0, 0, 0, 0,
            Native.SwpNoMove | Native.SwpNoSize | Native.SwpNoActivate | Native.SwpShowWindow);
    }

    void ForegroundChanged(IntPtr hook, uint eventType, IntPtr window, int idObject, int idChild, uint thread, uint time)
    {
        if (window == hwnd || window == IntPtr.Zero || Holding)
            return;
        var name = Native.ClassName(window);
        if (name is "Progman" or "WorkerW")
            BringAboveDesktop();
        else if (name != "Shell_TrayWnd")  // (the taskbar: Start, the clock)
            SendToBottom();
    }

    IntPtr WindowProc(IntPtr window, uint msg, IntPtr wParam, IntPtr lParam, UIntPtr id, IntPtr data)
    {
        switch (msg)
        {
            case Native.WmWindowPosChanging when !raised:
            {
                // Whatever brings it forward (a click into it), it stays under the other windows
                var pos = Marshal.PtrToStructure<Native.WindowPos>(lParam);
                if ((pos.Flags & Native.SwpNoZOrder) == 0)
                {
                    pos.HwndInsertAfter = Native.HwndBottom;
                    Marshal.StructureToPtr(pos, lParam, false);
                }
                break;
            }
            case Native.WmHotkey when (int)wParam == HotkeyId:
                HotkeyPressed?.Invoke();
                return IntPtr.Zero;
            case Native.WmSysCommand when ((int)wParam & 0xFFF0) == Native.ScMinimize:
                return IntPtr.Zero;  // Win+M and the like don't hide it
            case Native.WmDisplayChange:
            case Native.WmDpiChanged:
            case Native.WmSettingChange when (int)wParam == Native.SpiSetWorkArea:
            {
                var result = Native.DefSubclassProc(window, msg, wParam, lParam);
                DispatcherQueue.TryEnqueue(PlaceInCorner);
                return result;
            }
        }
        return Native.DefSubclassProc(window, msg, wParam, lParam);
    }

    /// <summary>The colour behind the content when there is no acrylic.</summary>
    public static Brush? PlainBackground() =>
        Application.Current.Resources.TryGetValue("SolidBackgroundFillColorBaseBrush", out var brush) ? brush as Brush : null;
}
