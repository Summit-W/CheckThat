# CheckThat · Cinnamon desklet

A desklet for Cinnamon 6 and newer (Linux Mint 21.3, 22 and later) that shows your open tasks and countdowns from a CheckThat server on a card on the desktop. The first time it appears in the top-right corner of the main screen; drag it anywhere.

The card has a Tasks / Calendar / Countdowns switch and a gear for the settings, an "Add a task…" field that recognizes a day and time in the text ("Dentist tomorrow 9:00"), and the rows grouped into Overdue / Today / Tomorrow / Next 7 days / Later / No date (click a group to fold it). Tick a box and the task is done; for six seconds Undo at the bottom takes it back, as it does a deletion. Clicking a row, or the calendar in the add field, opens the whole form: name, all day, start, end, repeat, reminder, note. The Calendar shows a month with the titles of your tasks and of the background calendars' events; a click on a day opens it. The form, an open day, the settings (Sync, More settings), countdowns and the detail of a background calendar's event slide in as a page inside the card. While you type into the card it has the keyboard; Esc goes back to the list and from the list gives the keyboard back, as does a click outside the card.

It follows your Cinnamon theme: a light or dark card, and the colour of Linux Mint's theme variants (Mint-Y-Aqua, …-Blue, …; Mint green otherwise). The card's opacity is adjustable.

Background calendars (.ics subscriptions and files) show their events in the calendar and, for today and the next 7 days between your tasks, with a stripe in the calendar's colour instead of the check box. They are read-only: a click shows the detail with **Create as a task** and **Hide calendar**, which hides the whole calendar on all devices. Add, edit, order, hide and delete them under the gear → Background calendars, or with the calendar with a link above the month: from an address (`https://` or `webcal://`) or from an .ics file; this needs a connection to the server. How far ahead tasks and background calendars show is set for each tab under the gear → Visibility: today and tomorrow, 7 days, 30 days or all, and background calendars can be left out.

It runs inside Cinnamon, with no process of its own. The card is the GNOME extension's, so both always have the same features.

## Install

Use the same command as for Plasma (see [`../README.md`](../README.md)). The installer finds Cinnamon by itself (`XDG_CURRENT_DESKTOP`):

```bash
curl -fsSL http://<server>:<port>/desktop/install | sh -s <token>
```

It installs the desklet, gives it the server address and token, puts it on the desktop and turns on automatic updates. The installer speaks English; the desklet follows the system language, another can be picked in its settings. If the installer is run outside the desktop (over ssh, for example), add `cinnamon` to be sure; the desklet then shows at the next login.

## Settings

Under the gear → More settings (or right-click the card → Configure…): server address, token, language (the system's or any of the 34), the card's opacity and the add shortcut (Super+Ctrl+T: the card comes above the windows with the cursor in the add field, Enter or Esc puts it back; one Cinnamon already uses shows a warning there). Changes apply at once; after a change of language the settings window itself switches at the next login.

## Updates

Automatic, like the Plasma widget: once an hour the computer asks your server whether it has a newer version and installs it. Cinnamon loads the new version at once.

## Where things are

| | |
|---|---|
| `~/.local/share/cinnamon/desklets/checkthat@summit-w/` | the desklet |
| `~/.config/cinnamon/spices/checkthat@summit-w/` | its settings |
| `~/.local/share/checkthat/` | the install package (current and previous version) and scripts |
| `~/.local/share/checkthat/data/` | the local copy of the tasks and the changes waiting to be sent (one JSON file per server) |
| `~/.config/checkthat/desktop.env` | server address, token and desktop for installs and updates |

Check for an update by hand: `systemctl --user start checkthat-update` · log: `journalctl --user -u checkthat-update` · the desklet's own messages: `~/.xsession-errors` or Cinnamon's Looking Glass (Alt+F2, `lg`).

## Uninstall

```bash
~/.local/share/checkthat/current/checkthat-uninstall
```

Then revoke the device's token on the server: `docker exec checkthat checkthat token revoke laptop`.

## Development

```
desklet.js                  the card on the desktop: settings, theme, keyboard, first place
settings-schema.json        the settings window (English; the desklet writes the labels of other languages to settings-override.json)
stylesheet.css              added after the GNOME extension's stylesheet
```

The card's content – `widget.js`, `pages.js`, `parts.js`, `store.js` – is the GNOME extension's ([`../gnome/`](../gnome/)), and the rules are the Plasma widget's `logic.js`. `../packaging/cinnamon-desklet.sh` puts the desklet together and turns those ES modules into what Cinnamon loads (its `require()`), so nothing is copied by hand. To try your working copy:

```bash
sh desktop/packaging/cinnamon-desklet.sh ~/.local/share/cinnamon/desklets/checkthat@summit-w
gdbus call --session --dest org.Cinnamon --object-path /org/Cinnamon --method org.Cinnamon.ReloadXlet checkthat@summit-w DESKLET
```

Tests (see [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md)): `desktop/tests/test_cinnamon.py` installs the packed desklet the way the installer does and runs it inside a real Cinnamon on a virtual screen (Xvfb), where `tests/cinnamon/probe.py` clicks and types into it like a person (xdotool) against a real server and takes screenshots of the card (CI keeps them as the `cinnamon-screenshots` artifact).
