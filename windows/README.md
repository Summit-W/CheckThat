# CheckThat · Windows widget

A widget for Windows 11 and 10 that shows your open tasks and countdowns from a CheckThat server, the same as the [Plasma widget](../desktop/README.md): check tasks off, add them (with a date, time and reminder), edit and delete them; add, edit and delete countdowns (birthdays and other yearly dates – their reminders ring on the phone only). A calendar shows the month with everything in it. Events of your background calendars show there and, for today and the next 7 days, between your tasks with a stripe in the calendar's colour; a click shows the detail with **Create as a task** and **Hide calendar**, which hides the whole calendar. Add, edit, order, hide and delete them under the gear → Background calendars, or with the calendar with a link above the month: from an address or from an .ics file; this needs a connection to the server. How far ahead tasks and background calendars show is set for each tab under the gear → Visibility: today and tomorrow, 7 days, 30 days or all, and background calendars can be left out.

It is a native WinUI 3 program: the blurred desktop behind it (acrylic) on Windows 11, Windows' own date and time pickers, menus and dialogs, your accent colour, light or dark as Windows is, Segoe UI Variable. It sits in the top-right corner of the main screen, under your windows, not on the taskbar or in Alt+Tab, and comes back above the desktop when you show the desktop (Win+D). After a change of monitor, resolution or scale it moves back into the corner. It works offline: changes wait and go up when the server is reachable again.

## Requirements

- Windows 11, or Windows 10 version 1809 or newer, 64-bit (on Windows 10 the card has a plain background instead of the blur)
- a running [CheckThat server](../deploy/README.md) the computer can reach, from a release that includes the Windows widget
- nothing else: the widget brings its own .NET and Windows App SDK; no administrator rights

## Install

**1. On the server,** create a token for the computer:

```bash
docker exec checkthat checkthat token create laptop
```

**2. On the computer,** open PowerShell (Start → type *PowerShell*) and run the command the server printed:

```powershell
& ([scriptblock]::Create((irm http://<server>:<port>/windows/install))) <token>
```

or the short one, which asks for the token:

```powershell
irm http://<server>:<port>/windows/install | iex
```

The installer downloads the widget from your server into `%LOCALAPPDATA%\CheckThat` (a 67 MB download, 160 MB unpacked), saves the server address and token, starts it after you sign in, adds it to the Start menu and to *Settings → Apps*, and starts it. The installer speaks English; the first install says it can take a few minutes. The widget follows your Windows language (34 European languages, English for any other); another can be picked in its settings.

## Updates

Automatic. Once an hour the widget asks your server whether it has another version; if so, it downloads it and switches to it on its own (the widget disappears for a second). If the download fails, the old version stays; if the new one crashes within its first minute, the old one starts again and that version isn't tried again. No GitHub access is needed: new versions come with server updates.

## Controls

| | |
|---|---|
| **Tasks** / **Calendar** / **Countdowns** | switches the view (remembered) |
| in the calendar | ‹ ›, the wheel or Page Up / Page Down change the month, its name goes back to today; a click on a day (or the arrow keys and Enter) opens it |
| an open day | what is on it, done tasks last, and a field that adds to that day; tasks can be ticked, unticked and edited (of a repeating one only the next date can be ticked) |
| **Add a task…** and Enter | new task; a day and time in the text ("Dentist tomorrow 9:00") are recognized and show in the field; Esc discards it |
| **Win+Ctrl+T** (anywhere) | the widget comes above the windows with the cursor in the add field; Enter or Esc puts it back |
| calendar icon in the field | the whole form with the text typed so far: name, all day, start, end, repeat, reminder, note |
| check box | the task is done (on the phone too); a repeating one moves on to its next date |
| a row | the same form for editing, with Delete |
| **Undo** at the bottom | for six seconds after ticking off or deleting |
| group heading | folds / unfolds the group |
| a row with a coloured stripe | detail of a background calendar's event, with **Hide calendar** and **Create as a task** |
| **Add a countdown…** and Enter | name, date, birthday, known year, reminders |
| the gear | settings inside the widget: Sync (with the time of the last one; otherwise every minute), More settings, Quit |
| Tab, Enter, Space, Esc | walk through everything, open, tick off, close the topmost window |

In More settings: server address, token, language, starting after sign-in, the add shortcut (typed like `Win+Ctrl+T`, empty for none; one another program already uses is refused). Start the widget again from the Start menu (*CheckThat*).

## Uninstall

*Settings → Apps → Installed apps → CheckThat → Uninstall.* It removes the program, its settings and the local copy (your data stays on the server).

## Memory and size

The program brings its own .NET runtime and Windows App SDK, so it takes more than the Plasma widget, which lives inside Plasma. Measured in CI (Windows Server, no graphics card) a while after the start: about 57 MB of memory of its own – roughly what Task Manager shows – and a working set of about 140 MB, most of it the Windows and .NET libraries other programs share. The CI measures it on every change (the *Start the widget* step of the *Windows widget* job). The download is about 67 MB (160 MB unpacked). It is not in the server image: the server fetches it from the GitHub release once and keeps it.

## How it is built

- `CheckThat.Core/` – the rules (date labels and groups, the new task from the add field, ticking off repeating items, edits, countdowns, background calendars), the local copy with its outbox and the sync, the settings and the updates; no UI. The rules are rewritten from the Plasma widget's `logic.js` function by function, and `CheckThat.Core.Tests` checks them against the answers `logic.js` gives (`shared/logic-cases.json`, made by `desktop/tests/logic-cases.mjs`), so the two can't drift apart. The texts in every language are generated from `shared/i18n` (`Texts.g.cs`).
- `CheckThat/` – the WinUI 3 program, unpackaged (no MSIX and no certificate) and self-contained. The UI is written in C# without XAML files.
- `packaging/` – `pack.ps1` builds `checkthat-windows.zip`; `install.ps1` is what the server hands out at `/windows/install`.

Tests (they run on Linux too): `CHECKTHAT_SERVER_BIN=<built server> dotnet test windows/CheckThat.Core.Tests` – without the server binary the sync tests are skipped. The program itself builds on Windows: `pwsh windows/packaging/pack.ps1 dev dist`. On Linux `dotnet build windows/CheckThat -t:Compile` at least compiles its C#.
