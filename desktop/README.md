# CheckThat · KDE Plasma widget

For GNOME Shell there is an extension and for Cinnamon a desklet with the same features, installed by the same command: [`gnome/README.md`](gnome/README.md), [`cinnamon/README.md`](cinnamon/README.md).

A widget for Plasma 6 (a plasmoid) that shows your open tasks and countdowns from a CheckThat server. You can check tasks off, add, edit (click a row: title, date, time, reminder, notes) and delete them; countdowns (birthdays and other yearly dates) can be added, edited and deleted too – their reminders ring on the phone only.

At the top is a bold heading with a Tasks / Calendar / Countdowns switch and a gear for the settings, then an "Add a task…" field with a calendar, then rows with a check box on the left and the date on the right, grouped into Overdue / Today / Tomorrow / Next 7 days / Later / No date (click a group to fold it). The Calendar shows a month with the titles of your tasks and of the background calendars' events, or dots where the widget is too small for them; a click on a day opens it. On the desktop it sits on its own rounded, translucent card (the transparency is adjustable) and takes its colours and font from your Plasma theme. In a panel it is an icon with the number of overdue and today's tasks and today's countdowns, which opens the list.

Background calendars (.ics subscriptions and files) show their events in the calendar and, for today and the next 7 days between your tasks, with a stripe in the calendar's colour instead of the check box. They are read-only: a click shows the detail (time, place, repeat, description) with **Create as a task** and **Hide calendar**, which hides the whole calendar on all devices. Add, edit, order, hide and delete them under the gear → Background calendars, or with the calendar with a link above the month: from an address (`https://` or `webcal://`) or from an .ics file; this needs a connection to the server. An event that is over disappears; they never count in the panel icon. How far ahead tasks and background calendars show is set for each tab under the gear → Visibility: today and tomorrow, 7 days, 30 days or all, and background calendars can be left out.

It runs inside Plasma, with no process of its own, and adds roughly 10–15 MB of memory.

## Requirements

- KDE Plasma 6 (Wayland or X11) and `curl`
- a running [CheckThat server](../deploy/README.md) the computer can reach

## Install

**1. On the server,** create a token for the computer:

```bash
docker exec checkthat checkthat token create laptop
```

**2. On the computer,** run the command it prints (with the address the computer reaches the server at):

```bash
curl -fsSL http://<server>:<port>/desktop/install | sh -s <token>
```

The installer adds the widget to Plasma, puts it on the desktop with the server address and token, and turns on automatic updates. The installer speaks English; the widget follows your system language (34 European languages, English for any other) and another can be picked in its settings.

The widget starts in the top-right corner of the main screen. From there it is an ordinary Plasma widget: hold it (or right-click the desktop → Enter Edit Mode) to move, resize or remove it; the card fills the size you give it, down to about 240 × 240. Plasma remembers the place and size for each resolution. On a screen it hasn't been on, the widget keeps its size and its distance from the left and top edges; if that would put it outside, it moves in to the edge, and returns to its place when the previous screen does.

Up to version 0.18 the card sat in a corner of the screen outside the desktop. The first update after that puts an ordinary widget of the same size there, once, with all settings and any changes still waiting to be sent.

In the settings (the gear → More settings) you can set the server address and token, language and transparency. To add the widget to a panel, use "Add Widgets…" and search for CheckThat.

## Updates

Automatic. Once an hour the computer asks your server whether it has a newer version. If so, it installs it and restarts Plasma for a moment (the desktop and panels redraw, windows stay). If the new version can't be installed, the previous one stays. No GitHub access is needed: new versions of the widget come with server updates.

## Controls

| | |
|---|---|
| **Tasks** / **Calendar** / **Countdowns** | switches the view (remembered) |
| in the calendar | ‹ ›, the wheel or Page Up / Page Down change the month, its name goes back to today; a click on a day (or the arrow keys and Enter) opens it |
| an open day | what is on it, done tasks last, and a field that adds to that day; tasks can be ticked, unticked and edited (of a repeating one only the next date can be ticked) |
| **Add a task…** and Enter | new task; a day and time in the text ("Dentist tomorrow 9:00") are recognized and show in the field |
| calendar icon in the field | the whole form with the text typed so far: name, all day, start, end, repeat, reminder, note |
| Esc | discards the item you are typing |
| **Meta+Ctrl+T** (anywhere) | the add field with the cursor in it: a small window on the active screen, above all others; for a widget in a panel its popup. Enter adds the item and closes it, Esc closes it. Change it under the gear → More settings → Keyboard Shortcuts |
| check box | the item is done (on the phone too) |
| a row | the same form for editing, with Delete |
| **Undo** at the bottom | for six seconds after ticking off or deleting |
| **Add a countdown…** | name, then the calendar icon: date, birthday, known year, reminders |
| group heading | folds / unfolds the group |
| a row with a coloured stripe | detail of a background calendar's event, with **Hide calendar** and **Create as a task** |
| the gear | settings inside the widget: Sync (with the time of the last one; otherwise every minute) and More settings, Plasma's own window |
| Tab, Enter, Space, Esc | walk through everything, open, tick off, close the topmost window |

Without a connection to the server the widget keeps showing the stored tasks. Adding, checking off, editing and deleting still work: the changes wait and are sent once the server is back.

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

Then revoke the device's token on the server: `docker exec checkthat checkthat token revoke laptop`.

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
