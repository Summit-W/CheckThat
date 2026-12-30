# CheckThat

**A small, self-hosted to-do list and calendar for one person: your own server, an Android app with home-screen widgets, and desktop widgets for KDE Plasma, GNOME, Cinnamon and Windows.**

CheckThat keeps tasks, events and birthday countdowns on a server you run yourself and syncs them to your phone and desktop. It started as a replacement for TickTick and covers what a typical personal list needs, with no account, no cloud and no subscription.

<p>
  <img src="docs/screenshots/android-agenda.png" width="240" alt="Android app: the agenda">
  <img src="docs/screenshots/android-calendar.png" width="240" alt="Android app: the calendar, week by week">
  <img src="docs/screenshots/android-countdowns.png" width="240" alt="Android app: countdowns">
</p>
<p>
  <img src="docs/screenshots/plasma.png" width="195" alt="KDE Plasma widget">
  <img src="docs/screenshots/gnome.png" width="200" alt="GNOME Shell extension">
  <img src="docs/screenshots/cinnamon.png" width="236" alt="Cinnamon desklet">
  <img src="docs/screenshots/windows.png" width="204" alt="Windows widget">
</p>

<sub>The Android app, and the widgets for KDE Plasma, GNOME, Cinnamon and Windows.</sub>

## Features

- **Tasks and events with dates:** all-day, timed, or spanning several days (from Saturday 8:00 to Sunday 16:00), with notes, reminders and repeats.
- **Countdowns:** birthdays (with the age) and other yearly dates, with reminders.
- **Background calendars:** subscribe to other .ics calendars – a timetable, shifts, holidays – and see them beside your items in their own colour, read-only.
- **Android app:** agenda, a calendar that scrolls week by week, and countdowns; type "Dentist tomorrow 9:00" and the date is picked up from the text; reminders work offline; three home-screen widgets (Agenda, Countdowns, Week).
- **KDE Plasma 6 widget:** your tasks, a month calendar and countdowns on the desktop or in a panel; add, tick off and edit them, and manage the background calendars.
- **GNOME extension:** the same in GNOME Shell 46+, an icon with the count in the top bar that opens it.
- **Cinnamon desklet:** the same on a card on the Cinnamon 6+ desktop (Linux Mint).
- **Windows widget:** the same on Windows 11 and 10, a native WinUI 3 card in the corner of the desktop.
- **Works offline everywhere:** changes wait on the device and sync when the server is reachable again.
- **Tiny server:** one container (~18 MB, a 5 MB download), around 10–20 MB of RAM, SQLite inside.
- **Live copies of your data:** after every change the server writes the whole database and a readable JSON export into any folders you mount (a NAS, a second disk), with 14 days of history. Restore with one command.
- **34 European languages**, following the language of your system (English for any other).

## How it fits together

```
 Android app ───┐
 Plasma widget   │
 GNOME extension ├──  http(s)  ──►  CheckThat server (Docker)  ──►  live copies
 Cinnamon desklet│
 Windows widget ─┘                        │
                                          └── also serves the desktop widgets and their updates
```

The operator of the server is responsible for securing the connection. It is strongly recommended to use CheckThat only on a local network, through a secure tunnel (VPN) or over HTTPS; [`deploy/README.md`](deploy/README.md#2-make-it-reachable) describes all three. Every device has its own token.

## Getting started

1. **Server:** run the container with Docker Compose – see [`deploy/README.md`](deploy/README.md).
2. **Phone:** install the app from the [releases](https://github.com/Summit-W/CheckThat/releases) (or with Obtainium for automatic updates) – see [`android/README.md`](android/README.md).
3. **Desktop:** one command installs the widget from your server – for Plasma see [`desktop/README.md`](desktop/README.md), for GNOME [`desktop/gnome/README.md`](desktop/gnome/README.md), for Cinnamon [`desktop/cinnamon/README.md`](desktop/cinnamon/README.md), for Windows [`windows/README.md`](windows/README.md).

## Status

CheckThat is young and built for one person's daily use. It works, but expect rough edges. Bug reports and ideas are welcome in [issues](https://github.com/Summit-W/CheckThat/issues).

## Contributing

Pull requests are welcome – see [`CONTRIBUTING.md`](CONTRIBUTING.md) for how to build and test each part. How it fits together, the decisions and the plans (in Czech) are in [`docs/`](docs/), starting with [`docs/architektura.md`](docs/architektura.md).

## Acknowledgements

The desktop widget started from [TickTick Linux Widget](https://github.com/abdullah-a8) by abdullah-a8 (MIT license). Today's Plasma widget has been rewritten from scratch, but the project grew out of that work – thank you.

## License

[MIT](LICENSE) © Summit-W
