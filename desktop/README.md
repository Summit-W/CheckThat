# CheckThat · KDE Plasma widget

A lightweight native widget (plasmoid) for Plasma 6 or newer that shows your tasks, calendar and countdowns from a CheckThat server. The same widget exists for [GNOME](gnome/README.md), [Cinnamon](cinnamon/README.md) and [Windows](../windows/README.md).

Three tabs show what the app shows:

- **Agenda** – the open tasks grouped into Overdue / Today / Tomorrow / Next 7 days / Later / No date. Tick them off, add them (a day and time in the text, as in "Dentist tomorrow 9:00", are recognized), edit and delete them; the form has the name, all day, start, end, repeat, reminder and note.
- **Calendar** – weeks that scroll smoothly, with the titles of your tasks and of the background calendars' events, or dots where the widget is too small for them; a click on a day opens it below, the calendar stays in reach.
- **Countdowns** – birthdays and other yearly dates with the days left; they can be added, edited and deleted too.

Reminders ring on the phone only. Without a connection to the server the widget keeps showing the stored tasks, and adding, ticking off, editing and deleting still work: the changes wait and are sent once the server is back.

On the desktop it sits on its own rounded, translucent card (the transparency is adjustable) and takes its colours and font from your Plasma theme. In a panel it is an icon with the number of overdue and today's tasks and today's countdowns, which opens the same content.

It runs inside Plasma, with no process of its own, and adds roughly 10–15 MB of memory.

## Requirements

- KDE Plasma 6 (Wayland or X11) and `curl`
- a running [CheckThat server](../deploy/README.md) the computer can reach

## Install

**1. On the server,** create a token for the computer:

<pre><code>docker exec checkthat checkthat token create <i>device-name</i></code></pre>

Replace *device-name* with a name of your choice.

**2. On the computer,** run the command it prints (with the address the computer reaches the server at):

```bash
curl -fsSL http://<server>:<port>/desktop/install | sh -s <token>
```

The installer adds the widget to Plasma, puts it on the desktop with the server address and token, and turns on automatic updates. The installer speaks English; the widget follows your system language (34 European languages, English for any other) and another can be picked in its settings.

The widget starts in the top-right corner of the main screen. From there it is an ordinary Plasma widget: hold it (or right-click the desktop → Enter Edit Mode) to move, resize or remove it; the card fills the size you give it, down to about 240 × 240. Plasma remembers the place and size for each resolution. On a screen it hasn't been on, the widget keeps its size and its distance from the left and top edges; if that would put it outside, it moves in to the edge, and returns to its place when the previous screen does.

Up to version 0.18 the card sat in a corner of the screen outside the desktop. The first update after that puts an ordinary widget of the same size there, once, with all settings and any changes still waiting to be sent.

To add the widget to a panel, use "Add Widgets…" and search for CheckThat.

## Controls

| | |
|---|---|
| **Agenda** / **Calendar** / **Countdowns** | switches the tab (remembered) |
| **Add a task…** and Enter | a new task; a recognized day and time show in the field, Esc discards the text |
| calendar icon in the field | the whole form with the text typed so far |
| **Meta+Ctrl+T** (anywhere) | the add field with the cursor in it: a small window on the active screen, above all others; for a widget in a panel its popup. Enter adds the task and closes it, Esc closes it |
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

Someone else's calendars (.ics) – a timetable, shifts, holidays – show their events in the Calendar and between your tasks, with a stripe in the calendar's colour instead of the check box. They are read-only, an event that is over leaves the tasks; they never count in the panel icon. **Hide calendar** in an event's detail hides the whole calendar on all devices.

Add, edit, order, hide and delete them under the gear → **Background calendars**, or with the calendar with a link above the weeks: from an address (`https://` or `webcal://`), which the server refreshes every hour, or from an .ics file. This needs a connection to the server.

## Settings

The gear opens them inside the widget:

- **Visibility** – how far ahead tasks and background calendars show, for each tab: today and tomorrow, 7 days, 30 days or all; background calendars can be left out. It applies to this computer only.
- **Background calendars** – see above.
- **More settings** – Plasma's own window: server address, token, language (the system's or any of the 34) and transparency; the shortcut is on its Keyboard Shortcuts page.

## Updates

Automatic. Once an hour the computer asks your server whether it has a newer version. If so, it installs it and restarts Plasma for a moment (the desktop and panels redraw, windows stay). If the new version can't be installed, the previous one stays. No GitHub access is needed: new versions of the widget come with server updates.

## Where things are

| | |
|---|---|
| `~/.local/share/plasma/plasmoids/cz.checkthat.tasks/` | the widget in Plasma |
| `~/.local/share/checkthat/` | the install package (current and previous version) and scripts |
| `~/.config/checkthat/desktop.env` | server address, token and desktop for installs and updates |
| `~/.local/share/plasmashell/QML/OfflineStorage/` | the local copy of the tasks and the changes waiting to be sent |

Check for an update by hand: `systemctl --user start checkthat-update` · log: `journalctl --user -u checkthat-update`

## Uninstall

```bash
~/.local/share/checkthat/current/checkthat-uninstall
```

Then revoke the device's token on the server: <code>docker exec checkthat checkthat token revoke <i>device-name</i></code>.

## Development

```
plasmoid/                  the widget (QML), as Plasma gets it
  contents/code/logic.js   everything computed without QML: texts in every language (generated from shared/i18n), dates, groups, new items, the queue of changes
  contents/ui/Store.qml    local copy and sync with the server
gnome/                     the GNOME Shell extension (gnome/README.md)
cinnamon/                  the Cinnamon desklet, around the extension's list (cinnamon/README.md)
packaging/                 install, update, uninstall; pack.sh packs the widget and the extension for the server,
                           logic-variant.sh makes logic.js an ES module for GNOME and a plain script for Cinnamon,
                           cinnamon-desklet.sh puts the desklet together
tests/                     tests of the logic (Node), of the widget against a real server (PySide6), of the GNOME extension and the Cinnamon desklet
```

```bash
kpackagetool6 -t Plasma/Applet -u plasmoid        # install your working copy
plasmawindowed cz.checkthat.tasks                 # run it in a window
```

Tests: see [`CONTRIBUTING.md`](../CONTRIBUTING.md). The widget tests run with stand-ins for the Plasma modules (`tests/qml-stubs/`), so they check logic and behaviour, not looks; `tests/test_plasma.py` checks that real Plasma loads the widget.
