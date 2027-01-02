# CheckThat · Windows widget

A lightweight native widget for Windows 10 (1809) or newer that shows your tasks, calendar and countdowns from a CheckThat server. The same widget exists for [KDE Plasma](../desktop/README.md), [GNOME](../desktop/gnome/README.md) and [Cinnamon](../desktop/cinnamon/README.md).

Three tabs show what the app shows:

- **Agenda** – the open tasks grouped into Overdue / Today / Tomorrow / Next 7 days / Later / No date. Tick them off, add them (a day and time in the text, as in "Dentist tomorrow 9:00", are recognized), edit and delete them; the form has the name, all day, start, end, repeat, reminder and note.
- **Calendar** – weeks that scroll smoothly, with the titles of your tasks and of the background calendars' events, or dots where the widget is too small for them; a click on a day opens it below, the calendar stays in reach.
- **Countdowns** – birthdays and other yearly dates with the days left; they can be added, edited and deleted too.

Reminders ring on the phone only. Without a connection to the server the widget keeps showing the stored tasks, and adding, ticking off, editing and deleting still work: the changes wait and are sent once the server is back.

It is a native WinUI 3 program: the blurred desktop behind it (acrylic) on Windows 11, Windows' own controls and menus, forms, an open day and details in a panel from below inside the widget, your accent colour, light or dark as Windows is, Segoe UI Variable. It sits in the top-right corner of the main screen, under your windows, not on the taskbar or in Alt+Tab, and comes back above the desktop when you show the desktop (Win+D). After a change of monitor, resolution or scale it moves back into the corner.

## Requirements

- Windows 11, or Windows 10 version 1809 or newer, 64-bit (on Windows 10 the card has a plain background instead of the blur)
- a running [CheckThat server](../deploy/README.md) the computer can reach, from a release that includes the Windows widget
- nothing else: the widget brings its own .NET and Windows App SDK; no administrator rights

## Install

**1. On the server,** create a token for the computer:

<pre><code>docker exec checkthat checkthat token create <i>device-name</i></code></pre>

Replace *device-name* with a name of your choice.

**2. On the computer,** open PowerShell (Start → type *PowerShell*) and run the command the server printed:

```powershell
& ([scriptblock]::Create((irm http://<server>:<port>/windows/install))) <token>
```

or the short one, which asks for the token:

```powershell
irm http://<server>:<port>/windows/install | iex
```

The installer downloads the widget from your server into `%LOCALAPPDATA%\CheckThat` (a 67 MB download, 160 MB unpacked), saves the server address and token, starts it after you sign in, adds it to the Start menu and to *Settings → Apps*, and starts it. The installer speaks English; the first install says it can take a few minutes. The widget follows your Windows language (34 European languages, English for any other); another can be picked in its settings.

## Controls

| | |
|---|---|
| **Agenda** / **Calendar** / **Countdowns** | switches the tab (remembered) |
| **Add a task…** and Enter | a new task; a recognized day and time show in the field, Esc discards the text |
| calendar icon in the field | the whole form with the text typed so far |
| **Win+Ctrl+T** (anywhere) | the widget comes above the windows with the cursor in the add field; Enter or Esc puts it back |
| check box | the task is done (on the phone too); a repeating one moves on to its next date. The row stays for five seconds while the ring around the box runs out; another click on the box takes the tick back. It never leaves from under the pointer |
| a row | the same form for editing, with **Delete** |
| **Undo** at the bottom | for six seconds after deleting |
| group heading | folds / unfolds the group |
| in the calendar | the wheel (a notch is a week), a touchpad or a finger scroll the weeks; ‹ › or Page Up / Page Down go to another month, its name, the Calendar tab again or Home back to today; a click on a day (or the arrow keys and Enter) opens it, the same day again, Esc or a pull at its heading closes it |
| an open day | what is on it, done tasks last, and a field that adds to that day; tasks can be ticked, unticked and edited (of a repeating one only the next date can be ticked) |
| a row with a coloured stripe | detail of a background calendar's event, with **Hide calendar** and **Create as a task** |
| **Add a countdown…** and Enter | a new countdown; its form has the date, birthday, known year and reminders |
| the logo | syncs now; its tooltip shows the last sync. It gets crossed out when the last sync failed, and the reason is shown below the tabs. Otherwise a sync runs every minute |
| the gear | the settings, see below |
| Tab, Enter, Space, Esc | walk through everything, open, tick off, close the topmost page |

## Background calendars

Someone else's calendars (.ics) – a timetable, shifts, holidays – show their events in the Calendar and between your tasks, with a stripe in the calendar's colour instead of the check box. They are read-only, an event that is over leaves the tasks. **Hide calendar** in an event's detail hides the whole calendar on all devices.

Add, edit, order, hide and delete them under the gear → **Background calendars**, or with the calendar with a link above the weeks: from an address (`https://` or `webcal://`), which the server refreshes every hour, or from an .ics file. This needs a connection to the server.

## Settings

The gear opens them inside the widget:

- **Visibility** – how far ahead tasks and background calendars show, for each tab: today and tomorrow, 7 days, 30 days or all; background calendars can be left out. It applies to this computer only.
- **Background calendars** – see above.
- **More settings** – server address, token, language (the system's or any of the 34), starting after sign-in and the add shortcut (typed like `Win+Ctrl+T`, empty for none; one another program already uses is refused).
- **Quit** – closes the widget; start it again from the Start menu (*CheckThat*).
## Updates

Automatic. Once an hour the widget asks your server whether it has another version; if so, it downloads it and switches to it on its own (the widget disappears for a second). If the download fails, the old version stays; if the new one crashes within its first minute, the old one starts again and that version isn't tried again. No GitHub access is needed: new versions come with server updates.

## Uninstall

*Settings → Apps → Installed apps → CheckThat → Uninstall.* It removes the program, its settings and the local copy (your data stays on the server).

## Memory and size

The program brings its own .NET runtime and Windows App SDK, so it takes more than the Plasma widget, which lives inside Plasma. Measured in CI (Windows Server, no graphics card) a while after the start: about 58 MB of memory of its own – roughly what Task Manager shows – and a working set of about 140 MB, most of it the Windows and .NET libraries other programs share. The CI measures it on every change (the *Start the widget* step of the *Windows widget* job). The download is about 67 MB (160 MB unpacked). It is not in the server image: the server fetches it from the GitHub release once and keeps it.

## How it is built

- `CheckThat.Core/` – the rules (date labels and groups, the new task from the add field, ticking off repeating items, edits, countdowns, background calendars), the local copy with its outbox and the sync, the settings and the updates; no UI. The rules are rewritten from the Plasma widget's `logic.js` function by function, and `CheckThat.Core.Tests` checks them against the answers `logic.js` gives (`shared/logic-cases.json`, made by `desktop/tests/logic-cases.mjs`), so the two can't drift apart. The texts in every language are generated from `shared/i18n` (`Texts.g.cs`).
- `CheckThat/` – the WinUI 3 program, unpackaged (no MSIX and no certificate) and self-contained. The UI is written in C# without XAML files.
- `packaging/` – `pack.ps1` builds `checkthat-windows.zip`; `install.ps1` is what the server hands out at `/windows/install`.

Tests (they run on Linux too): `CHECKTHAT_SERVER_BIN=<built server> dotnet test windows/CheckThat.Core.Tests` – without the server binary the sync tests are skipped. The program itself builds on Windows: `pwsh windows/packaging/pack.ps1 dev dist`. On Linux `dotnet build windows/CheckThat -t:Compile` at least compiles its C#.
