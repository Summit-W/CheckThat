# CheckThat · server

[Česky](README.cs.md)

The whole server is one small container (a single binary, about 12 MB, around 10–20 MB of RAM) and one file: [`docker-compose.yml`](docker-compose.yml). It runs on anything with Docker – a home server, a NAS, a Raspberry Pi (amd64 and arm64 images) or a VPS.

## 1. Start the server

Download the compose file into an empty folder and start it:

```bash
mkdir checkthat && cd checkthat
curl -fsSLO https://raw.githubusercontent.com/Summit-W/CheckThat/main/deploy/docker-compose.yml
# edit TZ (and the port, if you like) in docker-compose.yml
docker compose up -d
```

> **Set `TZ` to your time zone** (e.g. `TZ: Europe/Berlin`, see the [list of zones](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones)). Without it the server runs on UTC: the daily history of live copies and backup names follow UTC days, and items saved without a zone get UTC. If you paste the service into your own compose file, don't leave `TZ` out.

Or paste the `checkthat` service into a compose file you already have.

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

## 2. Make it reachable

The server speaks plain HTTP. Every request needs a device token, but the traffic itself is not encrypted, so choose how your devices reach it:

- **Home network only.** Use `http://<server-ip>:16384`. Fine if your devices only sync at home – but then they sync only at home.
- **VPN (recommended).** With [Tailscale](https://tailscale.com), WireGuard or similar, your devices reach the server from anywhere and the VPN encrypts everything. Use the server's VPN address or name, e.g. `http://my-server:16384`. To listen only on the VPN, put its address in front of the port in compose: `"100.101.102.103:16384:16384"`.
- **Reverse proxy with HTTPS.** If the server is reachable from the internet, put it behind Caddy, Traefik, nginx or similar and use `https://tasks.example.com`. Never expose port 16384 to the internet without HTTPS. A minimal Caddyfile:

  ```
  tasks.example.com {
      reverse_proxy checkthat:16384
  }
  ```

  The server understands `X-Forwarded-Proto`, `X-Forwarded-Host` and `X-Forwarded-Prefix`, so the desktop installer also works behind a proxy and under a sub-path.

## 3. Add devices

Every device gets its own token, shown only once:

```bash
docker exec checkthat checkthat token create phone
docker exec checkthat checkthat token create laptop
docker exec checkthat checkthat token list
docker exec checkthat checkthat token revoke phone
```

Then connect the [Android app](../android/README.md) and the [Plasma widget](../desktop/README.md). For the widget, `token create` prints the whole install command.

## Updates

```bash
docker compose pull && docker compose up -d
```

[Watchtower](https://github.com/containrrr/watchtower) or similar tools work too. The API only ever grows, so devices on an older version keep syncing.

## Overview

```bash
docker exec checkthat checkthat status
```

```
CheckThat 0.7.0

  Items       42 (18 open)
  Countdowns  13
  Devices     2
  Copies      ✓ nas          last 2026-11-24 14:32:05
              ✓ disk         last 2026-11-24 14:32:05
```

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
| `checkthat.json` | tasks and countdowns in readable form |
| `historie/<date>.db` | the state at the end of every day with changes, for the last 14 days |

The folder doesn't need to exist or have special permissions: its files belong to `PUID`/`PGID`. When the folder is unavailable, the server keeps running, retries every minute and `checkthat status` shows the error.

## Backup and restore

```bash
docker exec checkthat checkthat backup                 # into /data/backups/
docker exec checkthat checkthat restore /mirrors/nas/checkthat.db
```

Restore works from a live copy, its history or a backup, while the server runs. Device tokens are kept, devices download the data again, and the state before the restore is saved to `/data/backups/before-restore.db`.

## All commands

```
checkthat status                  overview of data, devices and copies
checkthat token create <name>     create a token for a new device
checkthat token list              list devices
checkthat token revoke <name>     revoke a device's token
checkthat backup [file]           save a backup
checkthat restore <file>          restore data from a backup or a live copy
checkthat serve                   run the server (default in the container)
```

Run them with `docker exec checkthat checkthat …`.
