# CheckThat · GNOME Shell extension

An extension for GNOME Shell 46 and newer that shows your open tasks and countdowns from a CheckThat server. An icon in the top bar (a tick in a box) shows the number of overdue and today's tasks and today's countdowns, or just the icon when there are none. A click opens the list in a menu of the top bar.

The menu has a Tasks / Calendar / Countdowns switch and a gear for the settings, an "Add a task…" field that recognizes a day and time in the text ("Dentist tomorrow 9:00"), and the rows grouped into Overdue / Today / Tomorrow / Next 7 days / Later / No date (click a group to fold it). Tick a box and the task is done; for six seconds Undo at the bottom takes it back, as it does a deletion. Clicking a row, or the calendar in the add field, opens the whole form: name, all day, start, end, repeat, reminder, note. The Calendar shows a month with the titles of your tasks and of the background calendars' events; a click on a day opens it. The form, an open day, the settings (Sync, More settings), countdowns and the detail of a background calendar's event slide in as a page inside the same menu, not as separate windows. Esc goes back to the list, and from the list it closes the menu.

It looks like the rest of GNOME: the Shell's font, its light or dark menu, your accent colour (GNOME 47 and newer; on 46 it is Adwaita blue) and the Shell's own switches.

Background calendars (.ics subscriptions and files) show their events in the calendar and, for today and the next 7 days between your tasks, with a stripe in the calendar's colour instead of the check box. They are read-only: a click shows the detail with **Create as a task** and **Hide calendar**, which hides the whole calendar on all devices. Add, edit, order, hide and delete them under the gear → Background calendars, or with the calendar with a link above the month: from an address (`https://` or `webcal://`) or from an .ics file; this needs a connection to the server. They never count in the top-bar number. How far ahead tasks and background calendars show is set for each tab under the gear → Visibility: today and tomorrow, 7 days, 30 days or all, and background calendars can be left out.

It runs inside GNOME Shell, with no process of its own.

## Install

Use the same command as for Plasma (see [`../README.md`](../README.md)). The installer finds GNOME by itself (`XDG_CURRENT_DESKTOP`):

```bash
curl -fsSL http://<server>:<port>/desktop/install | sh -s <token>
```

It installs the extension with `gnome-extensions install`, stores the server address and token in its settings (GSettings), switches it on and turns on automatic updates. **GNOME Shell loads a new extension only at the next login**, so log out and back in once. The installer speaks English; the extension follows the system language, another can be picked in its settings. If the installer is run outside the desktop (over ssh, for example), add `gnome` to be sure.

## Settings

Under the gear → More settings (or in the Extensions app): server address, token, language (the system's or any of the 34) and the add shortcut (Super+Ctrl+T: the menu opens with the cursor in the add field; click the row and press new keys, one GNOME already uses is refused). Changes apply at once.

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

Then revoke the device's token on the server: `docker exec checkthat checkthat token revoke laptop`.

## Development

```
extension.js     the top-bar icon and its menu
widget.js        the list: switch, add fields, rows; the pages slide in over it
pages.js         the pages: the form of a task, its repeat, a countdown, a day, an event's detail, the settings
calendar.js      the month
calendars.js     the background calendars: their list, the form, choosing an .ics file
parts.js         small pieces: boxes, buttons, the month, rows that fold out choices
store.js         the local copy and the sync (GLib, Gio and Soup only, so it runs under plain gjs)
prefs.js         the settings window (Adwaita)
logic.js         made from ../plasmoid/contents/code/logic.js by ../packaging/logic-variant.sh – not kept in git
```

The rules (dates, groups, new items, the outbox, countdowns, background calendars) are the Plasma widget's `logic.js`; the packing makes an ES module of it, so nothing is copied by hand. To try your working copy:

```bash
sh desktop/packaging/logic-variant.sh es > desktop/gnome/logic.js
cd desktop/gnome && gnome-extensions pack . --force --extra-source={logic,store,widget,pages,parts}.js --extra-source=icons \
  && gnome-extensions install --force checkthat@summit-w.shell-extension.zip
```

then log out and back in (or run a nested Shell: `dbus-run-session gnome-shell --devkit --wayland` on GNOME 49+, `--nested` before).

Tests (see [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md)): `desktop/tests/test_gnome.py` runs `store.js` under gjs against a real server, then the whole extension inside a headless GNOME Shell (`desktop/tests/gnome-shell/`), installed the way the installer installs it and driven by a small test extension that also takes screenshots of the menu (CI keeps them as the `gnome-screenshots` artifact).
