# CheckThat · server

The whole server is one small container (a single binary, about 18 MB on disk and a 5 MB download, around 10–20 MB of RAM) and one file: [`docker-compose.yml`](docker-compose.yml). It runs on anything with Docker – a home server, a NAS, a Raspberry Pi (amd64 and arm64 images) or a VPS.

## 1. Start the server

The server is a container; start it in the way that suits your environment (Docker, Podman, the administration of a NAS). It needs:

| | |
|---|---|
| Image | `ghcr.io/summit-w/checkthat-server` |
| Port | `16384` |
| Time zone | the variable `TZ`, e.g. `TZ=Europe/Prague` ([list of zones](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones)); without it the server runs on UTC, which then applies to the daily history, the names of backups and items saved without a zone |
| Data | a volume or a local folder mounted at `/data` |
| Copies | **strongly recommended:** folders on one or more other disks mounted under `/mirrors/`, see [Live copies of the data](#live-copies-of-the-data) |

### With Docker Compose

One of the ways, for a computer with [Docker](https://docs.docker.com/engine/install/). Replace the time zone with your own:

```bash
mkdir checkthat && cd checkthat
curl -fsSLO https://raw.githubusercontent.com/Summit-W/CheckThat/main/deploy/docker-compose.yml
echo "TZ=Europe/Prague" > .env
docker compose up -d
```

The compose file describes the other settings, including where the data and its copies are stored. Or paste the `checkthat` service into a compose file you already have, with `TZ` set there.

Check that it runs:

```bash
docker exec checkthat checkthat status
```

### Settings

| Setting | Where | Default | What it does |
|---|---|---|---|
| port | `ports:` in compose | `16384:16384` | change the **left** number to use another port on your server |
| `TZ` | `environment:` | `UTC` | your time zone, e.g. `Europe/Berlin`; used for daily history, backups and items without a zone |
| `PUID` / `PGID` | `environment:` | `1000` | who owns the files in live copies (`id -u`, `id -g`) |
| `CHECKTHAT_PUBLIC_URL` | `environment:` | – | the address devices use (e.g. `https://tasks.example.com`); only for the install hint `token create` prints |
| `CHECKTHAT_PORT` | `environment:` | `16384` | the port **inside** the container; only needed with `network_mode: host` |
| `CHECKTHAT_HISTORY_DAYS` | `environment:` | `14` | how many days of daily history live copies keep |
| `CHECKTHAT_RELEASES_URL` | `environment:` | the project's GitHub releases | where the server downloads the Windows widget of its version from (see below) |

## 2. Make it reachable

The operator of the server is responsible for securing the connection. It is strongly recommended to use CheckThat only on a local network, through a secure tunnel (VPN) or over HTTPS. The server itself speaks plain HTTP: every request except the health check needs a device token, but the traffic is not encrypted.

- **Local network.** Use `http://<server-ip>:16384`. Fine if your devices only sync at home – but then they sync only at home.
- **VPN.** With [Tailscale](https://tailscale.com), WireGuard or similar, your devices reach the server from anywhere and the VPN encrypts everything. Use the server's VPN address or name, e.g. `http://my-server:16384`. To listen only on the VPN, put its address in front of the port in compose: `"100.101.102.103:16384:16384"`.
- **HTTPS through a reverse proxy.** If the server is reachable from the internet, put it behind Caddy, Traefik, nginx or similar and use `https://tasks.example.com`. Never expose port 16384 to the internet without HTTPS. A minimal Caddyfile:

  ```
  tasks.example.com {
      reverse_proxy checkthat:16384
  }
  ```

  The server understands `X-Forwarded-Proto`, `X-Forwarded-Host` and `X-Forwarded-Prefix`, so the desktop installer also works behind a proxy and under a sub-path.

  The certificate has to come from an authority the devices trust, such as Let's Encrypt; the apps don't accept a self-signed one.

## 3. Add devices

Every device gets its own token, shown only once:

```bash
docker exec checkthat checkthat token create phone
docker exec checkthat checkthat token create laptop
docker exec checkthat checkthat token list
docker exec checkthat checkthat token revoke phone
docker exec checkthat checkthat token delete phone    # gone from the list, the name is free again
```

Then connect the [Android app](../android/README.md) and the widget for [KDE Plasma](../desktop/README.md), [GNOME](../desktop/gnome/README.md), [Cinnamon](../desktop/cinnamon/README.md) or [Windows](../windows/README.md). For the widgets, `token create` prints the whole install command.

The Windows widget (~67 MB) is not inside the image. The first time a Windows computer asks for it, the server downloads it from the GitHub release of its own version, checks it against the checksum built into the server, and keeps it in `/data/windows/`. A server without internet access can be given the file by hand: put `checkthat-windows.zip` from the release into `/data/windows/<version>/`.

## Updates

```bash
docker compose pull && docker compose up -d
```

Tools that update containers by themselves work too. The API only ever grows, so devices on an older version keep syncing.

## Overview

```bash
docker exec checkthat checkthat status
```

```
CheckThat 0.18.0

  Items       42 (18 open)
  Countdowns  13
  Devices     2
  Calendars   ✓ Timetable        teal      url    214 events  updated 2026-11-24 14:00:12
              ✗ Shifts           orange    url     31 events  the address answered 404 Not Found (tried again every hour)
  Copies      ✓ nas          last 2026-11-24 14:32:05
              ✓ disk         last 2026-11-24 14:32:05
```

## Background calendars

Other people's calendars in iCalendar format (.ics) – a timetable, shifts, public holidays – appear beside your own items in their own colour, read-only. Add them in the Android app or a desktop widget (Calendar → Background calendars, the calendar with a link at the top) or on the server:

```bash
docker exec checkthat checkthat calendar add Timetable https://example.com/timetable.ics --color teal
docker exec -i checkthat checkthat calendar add Shifts - < shifts.ics      # a file from this computer
docker exec checkthat checkthat calendar list
docker exec checkthat checkthat calendar refresh Timetable
docker exec checkthat checkthat calendar remove Shifts
```

- An address (`https://`, `http://` or `webcal://`) is downloaded again every hour; when it fails, the last good events stay and `checkthat status` shows the error. A file stays as it is until you upload a newer one to the same calendar.
- Colours: `teal`, `orange`, `pink`, `lightblue`, `green`, `red`, `yellow`, `grey`, `blue`, `violet`, `lime`, `brown`, `burgundy`, `salmon`, `mint`, `lavender`. Without `--color` the first unused one is taken.
- Repeating events are expanded one year back and one year ahead. Calendars are part of the live copies, backups and restores.

## Live copies of the data

Add a line with any folder on the server to `volumes:` in compose, for example a mounted NAS or a second disk:

```yaml
    volumes:
      - checkthat-data:/data
      - /mnt/nas/checkthat:/mirrors/nas
```

After `docker compose up -d` the folder gets, right away and then after every change:

| File | Contents |
|---|---|
| `checkthat.db` | the whole database, always complete and consistent |
| `checkthat.json` | tasks, countdowns and the list of calendars in readable form |
| `historie/<date>.db` | the state at the end of every day with changes, for the last 14 days |

The folder doesn't need to exist or have special permissions: its files belong to `PUID`/`PGID`. When the folder is unavailable, the server keeps running, retries every minute and `checkthat status` shows the error.

## Backup and restore

```bash
docker exec checkthat checkthat backup                 # into /data/backups/
docker exec checkthat checkthat restore /mirrors/nas/checkthat.db
```

Restore works from a live copy, its history or a backup, while the server runs. Device tokens are kept, devices drop their copy and download the data again (what the backup lacks disappears from them too), and the state before the restore is saved to `/data/backups/before-restore.db`.

## All commands

```
checkthat status                  overview of data, devices and copies
checkthat token create <name>     create a token for a new device
checkthat token list              list devices
checkthat token revoke <name>     revoke a device's token
checkthat token delete <name>     remove a device and its token (the name is free again)
checkthat calendar list           list background calendars
checkthat calendar add <name> <url|file|-> [--color <colour>]
                                  subscribe to an address or load a .ics file (- reads stdin)
checkthat calendar refresh <name> download a calendar again now
checkthat calendar remove <name>  delete a calendar
checkthat backup [file]           save a backup
checkthat restore <file>          restore data from a backup or a live copy
checkthat serve                   run the server (default in the container)
```

Run them with `docker exec checkthat checkthat …`.
