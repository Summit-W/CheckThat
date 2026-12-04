# CheckThat – návrh a rozhodnutí

Interní poznámky k návrhu (česky). Vizuální návrhy obrazovek jsou v `docs/design/android/` a `docs/design/desktop/`.

## Cíl

Jednoduchá náhrada TickTicku hostovaná na vlastním serveru. Jeden uživatel, libovolný počet jeho zařízení. Server je dostupný jakkoli: v domácí síti, přes VPN (Tailscale, WireGuard) nebo přes HTTPS reverse proxy.

Klienti:
- Android – aplikace + widgety na plochu
- Desktop widget – KDE Plasma 6 (Wayland i X11), widget pro Plasmu (plasmoid) v `desktop/`

## Zásady

- Každá část je ucelený celek s co nejjednodušší instalací: server = jeden blok v compose, telefon = Obtainium, desktop = jeden instalační příkaz.
- Navenek přehledné a jednoduché: málo nastavení, srozumitelné výchozí hodnoty, česky i anglicky.

## Rozsah (co z TickTicku pokrýváme)

- Jeden seznam (Inbox), téměř všechny položky mají datum: celodenní, s časem i vícedenní. Občas krátká poznámka (místnost apod.).
- Spousta položek jsou spíš události než úkoly – odškrtávají se až po proběhnutí.
- Opakování a připomínky u úkolů jen výjimečně.
- Odpočty: hlavně narozeniny, opakují se ročně, připomínky 3 dny předem a v den v 9:00, u některých se ukazuje věk.
- Nepoužívá se: priority, tagy, podúkoly, checklisty, návyky, pomodoro, kanban, kalendářní účty.
- Na mobilu tři widgety: Agenda (Dnes / Zítra / den), Odpočty, Týden.

## Architektura

- **Server:** jedna binárka v Go + SQLite (čistě Go driver, bez C), image `ghcr.io/summit-w/checkthat-server` postavený `FROM scratch` (~18 MB, stahuje se ~5 MB). V klidu ~10–12 MB RAM, po zátěži do ~20 MB, procesor v klidu stojí (Python verze brala ~52 MB). Výchozí port 16384 (`CHECKTHAT_PORT`), obyčejné HTTP – šifrování řeší VPN nebo reverse proxy s HTTPS. Správa příkazem `checkthat` uvnitř kontejneru (`status`, `token`, `backup`, `restore`).
- **Živé kopie dat:** každá složka připojená v compose do `/mirrors/<název>` dostane po každé změně celou databázi (`checkthat.db`), čitelný export (`checkthat.json`) a denní historii za 14 dní. Nedostupná složka nezdržuje server, zkouší se znovu každou minutu a chyba je vidět ve `checkthat status`. Obnova jedním příkazem `checkthat restore <soubor>`.
- **Desktop widget:** skutečný widget pro Plasmu 6 (plasmoid v QML s komponentami Plasmy), takže vypadá jako ostatní widgety a řídí se motivem Plasmy. Na ploše seznam, v panelu ikona s počtem prošlých a dnešních úkolů. Nahoře pole „Přidat úkol…“ s kalendářem, časem a připomínkou; seznam po skupinách Prošlé / Dnes / Zítra / Později; odškrtnutí. Místní kopie a fronta změn v databázi widgetu (QtQuick.LocalStorage), takže přidávání i odškrtávání funguje i bez spojení; synchronizace každou minutu. Instalace jedním příkazem ze serveru: `curl -fsSL http://<server>:<port>/desktop/install | sh -s <token>` (kpackagetool6 + skript Plasmy, který widget dá na plochu i s nastavením). Nahradil původní PyQt6 widget (fork projektu TickTick Linux Widget), který vzhled Plasmy napodoboval jen přibližně.
- **Android:** Kotlin, Jetpack Compose, widgety přes Jetpack Glance, offline databáze Room, synchronizace přes WorkManager, připomínky lokálně přes AlarmManager (přesné alarmy).
- Bez ntfy – připomínky plánuje telefon sám, funguje to i offline.
- Některé systémy (např. One UI) zdržují alarmy – baterie aplikace má být nastavená na „Neomezeno“.

## Datový model

**items**
- `id` (generuje klient → vytváření offline), `title`, `notes`
- `start`, `end`, `all_day`, `tz` – časovaná položka má začátek i konec s datem a časem, i přes více dní (např. so 8:00 → ne 16:00); celodenní jen data
- `rrule` (iCalendar RRULE), `reminders`
- `done_at`, `created_at`, `updated_at`, `deleted_at`, `rev`

**countdowns**
- `id`, `name`, `date`, `year_known` (→ zobrazení věku), `kind` (narozeniny / jiné), `reminders` + synchronizační pole
- Výchozí připomínky (nastavuje klient): 3 dny předem v 9:00 a v den v 9:00

**Připomínky:** `{"kind": "before", "minutes": 15}` u časovaných položek, `{"kind": "day", "days_before": 3, "at": "09:00"}` u celodenních položek a odpočtů.

Seznamy, tagy ani priority v modelu nejsou; kdyby někdy byly potřeba, přidají se migrací.

## Synchronizace

- Každá změna na serveru dostane rostoucí `rev`. Klient se ptá `GET /api/v1/sync?since=N`, změny posílá dávkou `POST /api/v1/sync`.
- Mazání jen přes `deleted_at`. Konflikt: vyhrává poslední zápis položky (`updated_at`).
- Časy změn jsou na celé vteřiny. Každá nová verze záznamu dostane **pozdější** `updated_at` než ta předchozí, a když předchozí změna proběhla ve stejné vteřině, o vteřinu víc (`stampAfter` v `logic.js`, `Rules.cs` a v Androidu). Dvě verze se stejným časem by se jinak braly jako jedna a druhá by se ztratila. Server bere stejný čas se stejným obsahem jako opakované odeslání (bez nového `rev`), se stejným časem a jiným obsahem uloží pozdější zápis.
- `GET /api/v1/sync` vrací i `data_id`, označení dat na serveru. Obnova ze zálohy (`checkthat restore`) dá nové. Když klient uvidí jiné `data_id`, než ze kterého má kopii, nebo nižší `rev`, než zná (databáze nahrazená starší kopií), kopii zahodí a stáhne vše znovu; co čeká na odeslání, zůstane (`mustRestart` + `restart`).
- Desktop: synchronizace změn každou minutu (posílají se jen změny, takže je to levné; SSE pro okamžité změny může přijít později). Android: při otevření, po každé změně a na pozadí zhruba každých 15 minut.
- Každé zařízení má vlastní token (`docker exec checkthat checkthat token create <jméno>`), jde zneplatnit.
- Android aplikace má povolené nešifrované HTTP (cleartext), protože server v domácí síti nebo za VPN často běží bez HTTPS; https funguje taky.
- API se mění jen přidáváním (zpětně kompatibilně), aby nevadilo, když se zařízení aktualizují v různou dobu.

## Aplikace a widgety

- **Widgety:** Agenda (odškrtávání přímo z widgetu), Odpočty („(21 let)“ + počet dní), Týden (číslo týdne, vícedenní akce jako pruh přes dny, ‹ › po týdnech, ikona kalendáře vrátí aktuální týden). Všechny začínají na 4×2 a jdou roztáhnout jen dolů (4×3, 4×4, …); nic nezačíná větší než 4×2.
- Widgety jsou ve výchozím stavu průhledné. Při přidání na plochu se otevře nastavení: pozadí 0–80 %, tmavý text pro světlé tapety, rozsah zobrazení.
- **Obrazovky:** Agenda (hlavní, seskupení po dnech), Kalendář (plynulé posouvání po týdnech, klepnutí na den otevře panel se seznamem dne), Odpočty (seřazené podle zbývajících dní, výchozí připomínky), Nová položka (rozpoznání data a času z textu, Začátek/Konec s datem i časem, přepínač Celý den, opakování, připomínka, poznámka).
- Čeština a angličtina podle jazyka systému, tmavý motiv.

## Repozitář a vydávání

Celý projekt je v jednom repu `CheckThat`:

```
CheckThat/
├── server/        Go + SQLite, Dockerfile (FROM scratch)
├── android/       Kotlin + Compose + Glance
├── desktop/       widget pro Plasmu (plasmoid, QML)
├── deploy/        docker-compose.yml, později systemd jednotky pro aktualizace
├── docs/
└── .github/workflows/
    ├── ci.yml       testy při každém pushi a PR
    └── release.yml  po vydání release na GitHubu sestaví a připojí všechno
```

- Jedna verze pro celý projekt, vydává se na webu GitHubu (Releases → Draft a new release → tag `vX.Y.Z` → Publish) → image serveru na GHCR (`:verze` a `:latest`) (včetně desktop widgetu, který server rozdává počítačům) + GitHub release s `docker-compose.yml` a podepsaným APK.
- Podepisovací klíč APK v GitHub Secrets + záloha mimo GitHub. Bez stejného klíče Android aktualizaci nepřijme.

**Automatické aktualizace – každé zařízení si nové verze stahuje samo, GitHub nepotřebuje přístup k serveru:**
- **Android:** Obtainium sleduje releasy a instaluje na pozadí (nebo ruční instalace APK z releasu).
- **Desktop:** systemd user timer se jednou za hodinu zeptá vlastního serveru (`/desktop/version`), stáhne nový widget, nainstaluje ho do Plasmy (`kpackagetool6 --upgrade`) a Plasmu na okamžik restartuje. Když se nová verze nenainstaluje, zůstane předchozí. Žádný GitHub token na počítači – nová verze widgetu přichází s image serveru.
- **Server:** `docker compose pull && docker compose up -d` (později automaticky timerem: nejdřív záloha, po aktualizaci kontrola `/api/v1/health`, při chybě návrat k předchozí verzi).
- Každé zařízení má vlastní token (čtení i zápis), aby šel zneplatnit samostatně.

## Postup

1. ✅ Monorepo z repa widgetu + kostra serveru, CI a release workflow.
2. ✅ Živé kopie dat, obnova, hotový image a jednoduchá instalace serveru.
3. ✅ Nasazení serveru + jednorázový import z TickTicku.
4. ✅ Desktop widget na vlastní server + instalace jedním příkazem ze serveru + automatické aktualizace; přidávání položek. Přestavěný na plasmoid kvůli vzhledu Plasmy.
5. ✅ Android: agenda, přidání, odškrtnutí, widget Agenda, připomínky; distribuce přes Obtainium.
6. ✅ Opakování, úpravy a mazání položek, odložení připomínek, odpočty, widgety Odpočty a Týden, kalendář (rozpis v android.md, etapa B).
7. Automatické aktualizace serveru.
8. ✅ Desktop widget: přepínač Úkoly / Odpočty, přidávání a úpravy odpočtů, úprava a mazání úkolů s popiskem (rozpis v desktop.md).
9. ✅ Zveřejnění: MIT, obecná adresa a port serveru, angličtina a čeština, návody pro ostatní.
10. ✅ Podkladové kalendáře (iCal) a nový kalendář s posouváním po týdnech ([podklady.md](podklady.md)).

## Rozhodnutí

- Proběhlé časované položky se neodškrtávají samy – zůstávají mezi prošlými, dokud je uživatel neodškrtne (jako v TickTicku).
- Android aplikace má barvy podle tapety (Material You).
- Desktop widget je česky i anglicky, jazyk se bere z jazyka systému nebo se zvolí při instalaci (`CHECKTHAT_LANG`), změna `curl … /desktop/install | sh -s en|cs`.
- Desktop widget je plasmoid, ne samostatný program: vypadá jako ostatní widgety Plasmy a nemá vlastní motivy. Přidává se v něm název, datum, čas, připomínka a popisek; úkoly i odpočty jde upravit a smazat (desktop.md). Opakování jen zobrazuje (nastavuje se na telefonu); štítky ani přílohy ne.
