using System.Diagnostics;
using System.Reflection;
using CheckThat.Core;
using Microsoft.Win32;

namespace CheckThat;

/// <summary>
/// The widget's place in Windows, all for the current user only (no administrator):
/// starting after sign-in (the Run key), the Start menu shortcut, and the entry in
/// Settings → Apps that uninstalls it. install.ps1 creates them; a new version points
/// them at its own folder.
/// </summary>
static class Startup
{
    const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
    const string UninstallKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\CheckThat";
    const string Name = "CheckThat";

    static string Exe => Environment.ProcessPath ?? Path.Combine(AppContext.BaseDirectory, "CheckThat.exe");

    static string Shortcut => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "CheckThat.lnk");

    public static bool StartsAtLogin
    {
        get
        {
            using var key = Registry.CurrentUser.OpenSubKey(RunKey);
            return key?.GetValue(Name) != null;
        }
    }

    public static void SetStartAtLogin(bool on, string? exe = null)
    {
        using var key = Registry.CurrentUser.CreateSubKey(RunKey);
        if (on)
            key.SetValue(Name, "\"" + (exe ?? Exe) + "\"");
        else
            key.DeleteValue(Name, false);
    }

    /// <summary>A new version takes over: sign-in start, shortcut and the uninstall entry point at it.</summary>
    public static void PointAt(string exe, string version)
    {
        try
        {
            if (StartsAtLogin)
                SetStartAtLogin(true, exe);
            if (File.Exists(Shortcut))
                CreateShortcut(exe);
            using var key = Registry.CurrentUser.OpenSubKey(UninstallKey, writable: true);
            if (key != null)
            {
                key.SetValue("DisplayVersion", version);
                key.SetValue("DisplayIcon", exe);
                key.SetValue("UninstallString", "\"" + exe + "\" --uninstall");
            }
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException or System.Security.SecurityException
                                       or TargetInvocationException or System.Runtime.InteropServices.COMException)
        {
            Debug.WriteLine("CheckThat: pointing Windows at the new version failed: " + e.Message);
        }
    }

    // Through the Windows Script Host's shell object, as install.ps1 does
    static void CreateShortcut(string exe)
    {
        var type = Type.GetTypeFromProgID("WScript.Shell");
        if (type == null)
            return;
        var shell = Activator.CreateInstance(type)!;
        var link = type.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, [Shortcut])!;
        var linkType = link.GetType();
        linkType.InvokeMember("TargetPath", BindingFlags.SetProperty, null, link, [exe]);
        linkType.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, link, [Path.GetDirectoryName(exe)!]);
        linkType.InvokeMember("IconLocation", BindingFlags.SetProperty, null, link, [exe + ",0"]);
        linkType.InvokeMember("Save", BindingFlags.InvokeMethod, null, link, null);
    }

    /// <summary>Settings → Apps → CheckThat → Uninstall: everything goes, the local copy and the token too.</summary>
    public static void Uninstall()
    {
        var home = Path.GetFullPath(Paths.Home);
        foreach (var process in Process.GetProcessesByName("CheckThat"))
        {
            try
            {
                if (process.Id != Environment.ProcessId && process.MainModule?.FileName?.StartsWith(home, StringComparison.OrdinalIgnoreCase) == true)
                {
                    process.Kill();
                    process.WaitForExit(5000);
                }
            }
            catch (Exception e) when (e is InvalidOperationException or System.ComponentModel.Win32Exception)
            {
            }
        }
        SetStartAtLogin(false);
        Registry.CurrentUser.DeleteSubKeyTree(UninstallKey, false);
        try
        {
            File.Delete(Shortcut);
        }
        catch (IOException)
        {
        }
        // The folder holds this very program: removed a moment after it has quit
        Process.Start(new ProcessStartInfo("cmd.exe", $"/c timeout /t 3 /nobreak >nul & rmdir /s /q \"{home}\"")
        {
            CreateNoWindow = true,
            UseShellExecute = false,
            WorkingDirectory = Path.GetTempPath()
        });
    }
}
