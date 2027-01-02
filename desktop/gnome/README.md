# CheckThat · GNOME Shell extension

A lightweight native extension for GNOME 46 or newer that shows your tasks, calendar and countdowns from a CheckThat server. The same widget exists for [KDE Plasma](../README.md), [Cinnamon](../cinnamon/README.md) and [Windows](../../windows/README.md).

Three tabs show what the app shows:

- **Agenda** – the open tasks grouped into Overdue / Today / Tomorrow / Next 7 days / Later / No date. Tick them off, add them (a day and time in the text, as in "Dentist tomorrow 9:00", are recognized), edit and delete them; the form has the name, all day, start, end, repeat, reminder and note.
- **Calendar** – weeks that scroll smoothly, with the titles of your tasks and of the background calendars' events; a click on a day opens it below, the calendar stays in reach.
- **Countdowns** – birthdays and other yearly dates with the days left; they can be added, edited and deleted too.

Reminders ring on the phone only. Without a connection to the server the widget keeps showing the stored tasks, and adding, ticking off, editing and deleting still work: the changes wait and are sent once the server is back.

An icon in the top bar (the logo of CheckThat) shows the number of overdue and today's tasks and today's countdowns, or just the icon when there are none. A click opens the content in a menu of the top bar; forms, an open day and details open in a panel from below inside the same menu, the settings as a page of it. It looks like the rest of GNOME: the Shell's font, its light or dark menu, your accent colour (GNOME 47 or newer; on 46 it is Adwaita blue) and the Shell's own switches.

It runs inside GNOME Shell, with no process of its own.

## Requirements

- GNOME Shell 46 or newer and `curl`
- a running [CheckThat server](../../deploy/README.md) the computer can reach

## Install

**1. On the server,** create a token for the computer:

<pre><code>docker exec checkthat checkthat token create <i>device-name</i></code></pre>

Replace *device-name* with a name of your choice.

**2. On the computer,** run the command it prints (with the address the computer reaches the server at). It finds GNOME by itself (`XDG_CURRENT_DESKTOP`):

```bash
curl -fsSL http://<server>:<port>/desktop/install | sh -s <token>
```

It installs the extension with `gnome-extensions install`, stores the server address and token in its settings (GSettings), switches it on and turns on automatic updates. **GNOME Shell loads a new extension only at the next login**, so log out and back in once. The installer speaks English; the extension follows the system language, another can be picked in its settings. If the installer is run outside the desktop (over ssh, for example), add `gnome` to be sure.

## Controls

| | |
|---|---|
| **Agenda** / **Calendar** / **Countdowns** | switches the tab (remembered) |
| **Add a task…** and Enter | a new task; a recognized day and time show in the field, Esc discards the text |
| calendar icon in the field | the whole form with the text typed so far |
| **Super+Ctrl+T** (anywhere) | the menu opens with the cursor in the add field; Enter adds the task and closes it, Esc closes it |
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

Someone else's calendars (.ics) – a timetable, shifts, holidays – show their events in the Calendar and between your tasks, with a stripe in the calendar's colour instead of the check box. They are read-only, an event that is over leaves the tasks; they never count in the top-bar number. **Hide calendar** in an event's detail hides the whole calendar on all devices.

Add, edit, order, hide and delete them under the gear → **Background calendars**, or with the calendar with a link above the weeks: from an address (`https://` or `webcal://`), which the server refreshes every hour, or from an .ics file. This needs a connection to the server.

## Settings

The gear opens them inside the widget:

- **Visibility** – how far ahead tasks and background calendars show, for each tab: today and tomorrow, 7 days, 30 days or all; background calendars can be left out. It applies to this computer only.
- **Background calendars** – see above.
- **More settings** – the extension's window (also in the Extensions app): server address, token, language (the system's or any of the 34) and the add shortcut (click the row and press new keys; one GNOME already uses is refused). Changes apply at once.

## Updates

Automatic, like the Plasma widget: once an hour the computer asks your server whether it has a newer version and installs it. GNOME Shell can't load a new version of an extension while it is running, so **a new version shows after the next login**. Until then the running one keeps working.

## Where things are

| | |
|---|---|
| `~/.local/share/gnome-shell/extensions/checkthat@summit-w/` | the extension |
| `~/.local/share/checkthat/` | the install package (current and previous version) and scripts |
| `~/.local/share/checkthat/data/` | the local copy of the tasks and the changes waiting to be sent (one JSON file per server) |
| `~/.config/checkthat/desktop.env` | server address, token and desktop for installs and updates |
| GSettings `org.gnome.shell.extensions.checkthat` | the extension's settings |

Check for an update by hand: `systemctl --user start checkthat-update` · log: `journalctl --user -u checkthat-update` · the extension's own messages: `journalctl --user -b /usr/bin/gnome-shell | grep -i checkthat`

## Uninstall

```bash
~/.local/share/checkthat/current/checkthat-uninstall
```

Then revoke the device's token on the server: <code>docker exec checkthat checkthat token revoke <i>device-name</i></code>.

## Development

```
extension.js     the top-bar icon and its menu
widget.js        the list: switch, add fields, rows; what opens over it
sheet.js         the panel from below that forms, a day and details open in
pages.js         what the panels and pages hold: the form of a task, its repeat, a countdown, a day, an event's detail, the settings
calendar.js      the weeks of the calendar
calendars.js     the background calendars: their list, the form, choosing an .ics file
parts.js         small pieces: boxes, buttons, the month, rows that fold out choices
store.js         the local copy and the sync (GLib, Gio and Soup only, so it runs under plain gjs)
prefs.js         the settings window (Adwaita)
logic.js         made from ../plasmoid/contents/code/logic.js by ../packaging/logic-variant.sh – not kept in git
```

The rules (dates, groups, new items, the outbox, countdowns, background calendars) are the Plasma widget's `logic.js`; the packing makes an ES module of it, so nothing is copied by hand. To try your working copy:

```bash
sh desktop/packaging/logic-variant.sh es > desktop/gnome/logic.js
cd desktop/gnome && gnome-extensions pack . --force --extra-source={logic,store,widget,pages,calendar,calendars,parts}.js --extra-source=icons \
  && gnome-extensions install --force checkthat@summit-w.shell-extension.zip
```

then log out and back in (or run a nested Shell: `dbus-run-session gnome-shell --devkit --wayland` on GNOME 49 or newer, `--nested` before).

Tests (see [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md)): `desktop/tests/test_gnome.py` runs `store.js` under gjs against a real server, then the whole extension inside a headless GNOME Shell (`desktop/tests/gnome-shell/`), installed the way the installer installs it and driven by a small test extension that also takes screenshots of the menu (CI keeps them as the `gnome-screenshots` artifact).
