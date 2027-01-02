# CheckThat · Cinnamon desklet

A lightweight native desklet for Cinnamon 6 or newer (Linux Mint 21.3 or newer) that shows your tasks, calendar and countdowns from a CheckThat server. The same widget exists for [KDE Plasma](../README.md), [GNOME](../gnome/README.md) and [Windows](../../windows/README.md).

Three tabs show what the app shows:

- **Agenda** – the open tasks grouped into Overdue / Today / Tomorrow / Next 7 days / Later / No date. Tick them off, add them (a day and time in the text, as in "Dentist tomorrow 9:00", are recognized), edit and delete them; the form has the name, all day, start, end, repeat, reminder and note.
- **Calendar** – weeks that scroll smoothly, with the titles of your tasks and of the background calendars' events; a click on a day opens it below, the calendar stays in reach.
- **Countdowns** – birthdays and other yearly dates with the days left; they can be added, edited and deleted too.

Reminders ring on the phone only. Without a connection to the server the widget keeps showing the stored tasks, and adding, ticking off, editing and deleting still work: the changes wait and are sent once the server is back.

It is a card on the desktop. The first time it appears in the top-right corner of the main screen; drag it anywhere. Forms, an open day and details open in a panel from below inside the card, the settings as a page of it. While you type into the card it has the keyboard; Esc on a tab or a click outside the card gives it back. It follows your Cinnamon theme: a light or dark card, and the colour of Linux Mint's theme variants (Mint-Y-Aqua, …-Blue, …; Mint green otherwise). The card's opacity is adjustable.

It runs inside Cinnamon, with no process of its own.

## Requirements

- Cinnamon 6 or newer and `curl`
- a running [CheckThat server](../../deploy/README.md) the computer can reach

## Install

**1. On the server,** create a token for the computer:

<pre><code>docker exec checkthat checkthat token create <i>device-name</i></code></pre>

Replace *device-name* with a name of your choice.

**2. On the computer,** run the command it prints (with the address the computer reaches the server at). It finds Cinnamon by itself (`XDG_CURRENT_DESKTOP`):

```bash
curl -fsSL http://<server>:<port>/desktop/install | sh -s <token>
```

It installs the desklet, gives it the server address and token, puts it on the desktop and turns on automatic updates. The installer speaks English; the desklet follows the system language, another can be picked in its settings. If the installer is run outside the desktop (over ssh, for example), add `cinnamon` to be sure; the desklet then shows at the next login.

## Controls

| | |
|---|---|
| **Agenda** / **Calendar** / **Countdowns** | switches the tab (remembered) |
| **Add a task…** and Enter | a new task; a recognized day and time show in the field, Esc discards the text |
| calendar icon in the field | the whole form with the text typed so far |
| **Super+Ctrl+T** (anywhere) | the card comes above the windows with the cursor in the add field; Enter or Esc puts it back |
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
- **More settings** – the desklet's window (also right-click the card → Configure…): server address, token, language (the system's or any of the 34), the card's opacity and the add shortcut (one Cinnamon already uses shows a warning there). Changes apply at once; after a change of language the window itself switches at the next login.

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

Then revoke the device's token on the server: <code>docker exec checkthat checkthat token revoke <i>device-name</i></code>.

## Development

```
desklet.js                  the card on the desktop: settings, theme, keyboard, first place
settings-schema.json        the settings window (English; the desklet writes the labels of other languages to settings-override.json)
stylesheet.css              added after the GNOME extension's stylesheet
```

The card's content – `widget.js`, `pages.js`, `calendar.js`, `calendars.js`, `parts.js`, `store.js` – is the GNOME extension's ([`../gnome/`](../gnome/)), and the rules are the Plasma widget's `logic.js`. `../packaging/cinnamon-desklet.sh` puts the desklet together and turns those ES modules into what Cinnamon loads (its `require()`), so nothing is copied by hand. To try your working copy:

```bash
sh desktop/packaging/cinnamon-desklet.sh ~/.local/share/cinnamon/desklets/checkthat@summit-w
gdbus call --session --dest org.Cinnamon --object-path /org/Cinnamon --method org.Cinnamon.ReloadXlet checkthat@summit-w DESKLET
```

Tests (see [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md)): `desktop/tests/test_cinnamon.py` installs the packed desklet the way the installer does and runs it inside a real Cinnamon on a virtual screen (Xvfb), where `tests/cinnamon/probe.py` clicks and types into it like a person (xdotool) against a real server and takes screenshots of the card (CI keeps them as the `cinnamon-screenshots` artifact).
