<div align="center">

<img src="docs/images/icon.png" width="96" alt="">

# CheckThat

Lightweight, self-hosted tasks, calendar and countdowns.<br>Designed with respect for hardware and privacy.

[![Release](https://img.shields.io/github/v/release/Summit-W/CheckThat?label=release&color=0f4a3c)](https://github.com/Summit-W/CheckThat/releases/latest)
[![CI](https://github.com/Summit-W/CheckThat/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Summit-W/CheckThat/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-0f4a3c)](LICENSE)

[**Quick start**](#quick-start) · [Platforms](#platforms) · [Documentation](#documentation) · [Releases](https://github.com/Summit-W/CheckThat/releases)

<img src="docs/images/showcase.png" width="844" alt="CheckThat in the Android app and in the widgets for KDE Plasma, GNOME, Cinnamon and Windows">

</div>

CheckThat keeps tasks, events and birthday countdowns on a server you operate and synchronizes them with an Android phone and native desktop widgets for KDE Plasma, GNOME, Cinnamon and Windows.

## Lightweight by design

No WebView, no Electron and no bundled browser. Each app and widget is built with the native toolkit of its platform.

| Component | Technology | Memory |
|---|---|---|
| **Server** | Go, SQLite | 10 MB |
| **KDE Plasma widget** | QML, inside Plasma | 30 MB |
| **GNOME extension** | GJS, inside GNOME Shell | 17 MB |
| **Cinnamon desklet** | CJS, inside Cinnamon | 31 MB |
| **Windows widget** | WinUI 3, .NET | 110 MB |

Measured with 60 tasks. For widgets that run inside a desktop environment, the value is the increase in its memory. For Windows, it is the private memory of the process.

## Private by design

- **Own server.** Tasks and calendars are stored only on the server you operate, on your devices and in the copies you configure.
- **No account, no telemetry.** There is no registration, no advertising and no usage analytics.
- **One token per device.** Access of a lost device can be revoked separately.

## Features

- **Tasks and events.** All-day, timed or spanning several days, with notes, reminders and repeats.
- **Text recognition.** "Dentist tomorrow 9:00" becomes a task with the date and time filled in.
- **Countdowns.** Birthdays with the age, and other yearly dates.
- **Background calendars.** Any `.ics` calendar, such as a timetable, shifts or holidays, shown read-only in its own colour.
- **Offline use.** Changes are stored on the device and synchronized when the server is available.
- **Live copies.** The complete database and a readable JSON export are written to other disks after every change, with 14 days of history.
- **34 European languages.** The language follows the system.

## Platforms

| Platform | Form | Requirements | Guide |
|---|---|---|---|
| **Android** | App with three home-screen widgets | Android 12 or newer | [Install](android/README.md) |
| **KDE Plasma** | Widget on the desktop or in a panel | Plasma 6 or newer | [Install](desktop/README.md) |
| **GNOME** | Extension in the top bar | GNOME 46 or newer | [Install](desktop/gnome/README.md) |
| **Cinnamon** | Desklet | Cinnamon 6 or newer | [Install](desktop/cinnamon/README.md) |
| **Windows** | Native WinUI 3 widget | Windows 10 (1809) or newer | [Install](windows/README.md) |
| **Server** | Docker image for amd64 and arm64 | Docker or Podman | [Install](deploy/README.md) |

<table>
<tr>
<td align="center" width="33%"><img src="docs/screenshots/android-agenda.png" width="260" alt="Android: the agenda grouped by day"><br><sub>Agenda</sub></td>
<td align="center" width="33%"><img src="docs/screenshots/android-calendar.png" width="260" alt="Android: the calendar by weeks"><br><sub>Calendar</sub></td>
<td align="center" width="33%"><img src="docs/screenshots/android-countdowns.png" width="260" alt="Android: countdowns with the days left"><br><sub>Countdowns</sub></td>
</tr>
</table>

<table>
<tr>
<td align="center" width="25%"><img src="docs/screenshots/plasma.png" width="190" alt="KDE Plasma widget"><br><sub><img src="docs/images/os/kde-plasma.svg" width="16" height="16" alt=""> KDE Plasma</sub></td>
<td align="center" width="25%"><img src="docs/screenshots/gnome.png" width="190" alt="GNOME extension"><br><sub><img src="docs/images/os/gnome.svg" width="16" height="16" alt=""> GNOME</sub></td>
<td align="center" width="25%"><img src="docs/screenshots/cinnamon.png" width="190" alt="Cinnamon desklet"><br><sub><img src="docs/images/os/cinnamon.svg" width="16" height="16" alt=""> Cinnamon</sub></td>
<td align="center" width="25%"><img src="docs/screenshots/windows.png" width="190" alt="Windows widget"><br><sub><img src="docs/images/os/windows.svg" width="16" height="16" alt=""> Windows</sub></td>
</tr>
</table>

## Quick start

### 1. Server

Save the following as `docker-compose.yml` and adjust the time zone:

```yaml
services:
  checkthat:
    image: ghcr.io/summit-w/checkthat-server:latest
    container_name: checkthat
    restart: unless-stopped
    ports:
      - "16384:16384"
    environment:
      TZ: Europe/Prague  # your time zone
      PUID: 1000
      PGID: 1000
    volumes:
      - checkthat-data:/data
      # - /mnt/backup/checkthat:/mirrors/backup  # copy on another disk, recommended

volumes:
  checkthat-data:
```

Start the server:

```bash
docker compose up -d
```

All settings are described in the [server guide](deploy/README.md).

### 2. Access token

Create a separate token for each device. Replace *device-name* with a name of your choice:

<pre><code>docker exec checkthat checkthat token create <i>device-name</i></code></pre>

The token is shown only once, together with the installation commands for the desktop widgets.

### 3. Android app

1. Download the APK file from the [latest release](https://github.com/Summit-W/CheckThat/releases/latest) and install it.
2. Open the app and enter the server address and the token.
3. Add the widgets: long-press the home screen and select **Widgets → CheckThat**.

For automatic updates, [Obtainium](https://github.com/ImranR98/Obtainium) can be used.

### 4. Desktop widgets

The widgets are downloaded from your own server and updated automatically. Run the command on the computer where the widget is to be installed, with the address of the server and the token of the computer.

**KDE Plasma, GNOME and Cinnamon** (the desktop environment is detected automatically):

<pre><code>curl -fsSL http://<i>server-address</i>:16384/desktop/install | sh -s <i>token</i></code></pre>

**Windows** (PowerShell, administrator rights are not required):

<pre><code>&amp; ([scriptblock]::Create((irm http://<i>server-address</i>:16384/windows/install))) <i>token</i></code></pre>

- **KDE Plasma, Cinnamon, Windows:** the widget appears on the desktop after installation.
- **GNOME:** log out and log in again; the icon then appears in the top bar.

> [!IMPORTANT]
> The server uses unencrypted HTTP. Operate it on a local network, over a VPN or behind an HTTPS reverse proxy. Do not expose the port to the internet. See [Make it reachable](deploy/README.md#2-make-it-reachable).

## How it works

```mermaid
flowchart LR
  A[Android app] <-->|"HTTP(S)"| S["CheckThat server<br>Go, SQLite"]
  D[Desktop widgets] <-->|"HTTP(S)"| S
  S -->|every change| C[Live copies on other disks]
```

Every device keeps its own copy of the data and has its own token, which can be revoked. The server also distributes the desktop widgets and their updates.

## Scope

CheckThat is intentionally small. It is designed for one user and does not include shared lists, tags, priorities or a web interface.

## Documentation

| Guide | Contents |
|---|---|
| [Server](deploy/README.md) | Installation, settings, secure access, backup and restore, all commands |
| [Android app](android/README.md) | Installation, connection, widgets, background calendars |
| Desktop widgets | [KDE Plasma](desktop/README.md), [GNOME](desktop/gnome/README.md), [Cinnamon](desktop/cinnamon/README.md), [Windows](windows/README.md) |
| [Sync protocol](shared/sync.md) | Data exchange between the server and the devices |

## Contributing

Bug reports, ideas, translations and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) describes how to build and test each part. Report security issues privately according to the [security policy](SECURITY.md).

## Acknowledgements

I design and direct CheckThat and make all design and system decisions. The code is written by [Claude](https://claude.com/product/claude-code), an AI model developed by Anthropic, according to my decisions.

This project is primarily a hobby, and I work on it irregularly. It was and still is designed mainly for my own needs, but I will be glad if others try it and test it on devices I do not have. **Testers with GNOME, Cinnamon and Windows** are needed most. I will also be glad for reviews of the translations, especially by native speakers. Results and problems can be reported in [issues](https://github.com/Summit-W/CheckThat/issues).

The project originated from the TickTick Linux Widget by [abdullah-a8](https://github.com/abdullah-a8) (MIT license). The current Plasma widget has been rewritten from scratch.

## License

[MIT](LICENSE) © Summit-W
