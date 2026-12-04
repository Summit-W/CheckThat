# CheckThat · server

[English](README.md)

Celý server je jeden malý kontejner (jedna binárka, asi 18 MB na disku a 5 MB ke stažení, kolem 10–20 MB RAM) a jeden soubor: [`docker-compose.yml`](docker-compose.yml). Poběží na čemkoli s Dockerem – domácí server, NAS, Raspberry Pi (image pro amd64 i arm64) nebo VPS.

## 1. Spuštění

Stáhni compose soubor do prázdné složky a spusť ho:

```bash
mkdir checkthat && cd checkthat
curl -fsSLO https://raw.githubusercontent.com/Summit-W/CheckThat/main/deploy/docker-compose.yml
# v docker-compose.yml uprav TZ (a případně port)
docker compose up -d
```

> **Nastav `TZ` na své časové pásmo** (např. `TZ: Europe/Prague`, viz [seznam pásem](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones)). Bez něj server běží v UTC: denní historie živých kopií a názvy záloh se řídí dny v UTC a položky uložené bez pásma dostanou UTC. Když vkládáš službu do vlastního compose, `TZ` nevynechávej.

Nebo vlož službu `checkthat` do compose souboru, který už máš.

Ověření, že běží:

```bash
docker exec checkthat checkthat status
```

### Nastavení

| Nastavení | Kde | Výchozí | K čemu je |
|---|---|---|---|
| port | `ports:` v compose | `16384:16384` | pro jiný port na serveru změň **levé** číslo |
| `TZ` | `environment:` | `UTC` | tvoje časové pásmo, např. `Europe/Prague`; pro denní historii, zálohy a položky bez pásma |
| `PUID` / `PGID` | `environment:` | `1000` | komu patří soubory v živých kopiích (`id -u`, `id -g`) |
| `CHECKTHAT_PUBLIC_URL` | `environment:` | – | adresa, přes kterou zařízení server vidí (např. `https://ukoly.example.cz`); jen pro instalační příkaz, který vypíše `token create` |
| `CHECKTHAT_PORT` | `environment:` | `16384` | port **uvnitř** kontejneru; potřeba jen s `network_mode: host` |
| `CHECKTHAT_HISTORY_DAYS` | `environment:` | `14` | kolik dní denní historie živé kopie drží |
| `CHECKTHAT_RELEASES_URL` | `environment:` | GitHub releasy projektu | odkud si server stáhne widget pro Windows své verze (viz níže) |

## 2. Dostupnost

Server mluví obyčejným HTTP. Každý požadavek potřebuje token zařízení, samotný provoz ale šifrovaný není. Vyber si, jak se k němu zařízení dostanou:

- **Jen domácí síť.** Adresa `http://<ip-serveru>:16384`. Stačí, když zařízení synchronizují jen doma – ale pak synchronizují opravdu jen doma.
- **VPN (doporučeno).** S [Tailscale](https://tailscale.com), WireGuardem a podobně se k serveru dostaneš odkudkoli a VPN všechno šifruje. Použij adresu nebo název serveru ve VPN, třeba `http://muj-server:16384`. Aby server poslouchal jen ve VPN, napiš v compose před port její adresu: `"100.101.102.103:16384:16384"`.
- **Reverse proxy s HTTPS.** Když je server dostupný z internetu, dej ho za Caddy, Traefik, nginx a podobně a používej `https://ukoly.example.cz`. Port 16384 nikdy nevystavuj do internetu bez HTTPS. Nejjednodušší Caddyfile:

  ```
  ukoly.example.cz {
      reverse_proxy checkthat:16384
  }
  ```

  Server rozumí hlavičkám `X-Forwarded-Proto`, `X-Forwarded-Host` a `X-Forwarded-Prefix`, takže instalace desktop widgetu funguje i za proxy a v podsložce.

## 3. Zařízení

Každé zařízení dostane vlastní token, který se vypíše jen jednou:

```bash
docker exec checkthat checkthat token create telefon
docker exec checkthat checkthat token create notebook
docker exec checkthat checkthat token list
docker exec checkthat checkthat token revoke telefon
docker exec checkthat checkthat token delete telefon   # zmizí ze seznamu, jméno jde použít znovu
```

Pak připoj [Android aplikaci](../android/README.cs.md), [widget pro Plasmu](../desktop/README.cs.md) a [widget pro Windows](../windows/README.cs.md). Pro widgety vypíše `token create` celý instalační příkaz.

Widget pro Windows (~65 MB) není součástí image. Když si o něj počítač s Windows řekne poprvé, server ho stáhne z GitHub releasu své verze, ověří proti kontrolnímu součtu zabudovanému v serveru a uloží do `/data/windows/`. Serveru bez přístupu k internetu ho můžeš dát ručně: `checkthat-windows.zip` z releasu ulož do `/data/windows/<verze>/`.

## Aktualizace

```bash
docker compose pull && docker compose up -d
```

Funguje i [Watchtower](https://github.com/containrrr/watchtower) a podobné nástroje. API se jen rozšiřuje, takže zařízení se starší verzí synchronizují dál.

## Přehled

```bash
docker exec checkthat checkthat status
```

```
CheckThat 0.7.0

  Items       42 (18 open)
  Countdowns  13
  Devices     2
  Calendars   ✓ Rozvrh           teal      url    214 events  updated 2026-11-24 14:00:12
              ✗ Směny            orange    url     31 events  the address answered 404 Not Found (tried again every hour)
  Copies      ✓ nas          last 2026-11-24 14:32:05
              ✓ disk         last 2026-11-24 14:32:05
```

(Správa serveru mluví anglicky.)

## Podkladové kalendáře

Cizí kalendáře ve formátu iCalendar (.ics) – rozvrh, směny, svátky – se zobrazují vedle vlastních položek ve své barvě, jen pro čtení. Přidávají se v aplikaci pro Android (Agenda → ⋯ → Podkladové kalendáře) nebo na serveru:

```bash
docker exec checkthat checkthat calendar add Rozvrh https://example.com/rozvrh.ics --color tyrkysová
docker exec -i checkthat checkthat calendar add Směny - < smeny.ics      # soubor z tohoto počítače
docker exec checkthat checkthat calendar list
docker exec checkthat checkthat calendar refresh Rozvrh
docker exec checkthat checkthat calendar remove Směny
```

- Adresa (`https://`, `http://` nebo `webcal://`) se stahuje znovu každou hodinu; když selže, zůstanou poslední funkční události a chybu ukáže `checkthat status`. Soubor zůstává, jak je, dokud do stejného kalendáře nenahraješ novější.
- Barvy: `tyrkysová`, `oranžová`, `růžová`, `světlemodrá`, `zelená`, `červená`, `žlutá`, `šedá` (anglicky `teal`, `orange`, `pink`, `lightblue`, `green`, `red`, `yellow`, `grey`; modrá patří vlastním položkám). Bez `--color` se vezme první nepoužitá.
- Opakované události se rozbalí rok dozadu a rok dopředu. Kalendáře jsou součástí živých kopií, záloh i obnovy.

## Živé kopie dat

Do `volumes:` v compose přidej řádek s libovolnou složkou na serveru, třeba připojeným NAS nebo druhým diskem:

```yaml
    volumes:
      - checkthat-data:/data
      - /mnt/nas/checkthat:/mirrors/nas
```

Po `docker compose up -d` se do ní hned a pak po každé změně uloží:

| Soubor | Obsah |
|---|---|
| `checkthat.db` | celá databáze, vždy kompletní a konzistentní |
| `checkthat.json` | úkoly, odpočty a seznam kalendářů v čitelné podobě |
| `historie/<datum>.db` | stav na konci každého dne se změnami, posledních 14 dní |

Složku není potřeba předem zakládat ani nastavovat práva: soubory v ní patří uživateli z `PUID`/`PGID`. Když složka zrovna není dostupná, server běží dál, každou minutu to zkouší znovu a chybu ukáže `checkthat status`.

## Záloha a obnova

```bash
docker exec checkthat checkthat backup                 # do /data/backups/
docker exec checkthat checkthat restore /mirrors/nas/checkthat.db
```

Obnova funguje z živé kopie, z její historie i ze zálohy, za běhu. Tokeny zařízení zůstanou, zařízení svou kopii zahodí a stáhnou data znovu (co záloha nemá, zmizí i z nich) a stav před obnovou se uloží do `/data/backups/before-restore.db`.

## Všechny příkazy

```
checkthat status                  přehled dat, zařízení a kopií
checkthat token create <název>    token pro nové zařízení
checkthat token list              seznam zařízení
checkthat token revoke <název>    zrušit token zařízení
checkthat token delete <název>    smazat zařízení i s tokenem (jméno jde použít znovu)
checkthat calendar list           seznam podkladových kalendářů
checkthat calendar add <název> <adresa|soubor|-> [--color <barva>]
                                  odebírat adresu nebo nahrát soubor .ics (- čte ze vstupu)
checkthat calendar refresh <název> stáhnout kalendář hned znovu
checkthat calendar remove <název> smazat kalendář
checkthat backup [soubor]         uložit zálohu
checkthat restore <soubor>        obnovit data ze zálohy nebo z kopie
checkthat serve                   spustit server (v kontejneru výchozí)
```

Spouští se přes `docker exec checkthat checkthat …`.
