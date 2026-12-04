# Podkladové kalendáře (iCal) a nový kalendář – zadání

Navazuje na [navrh.md](navrh.md) (architektura, synchronizace, rozhodnutí). Vzhled je odsouhlasený v [design/podklady/](../design/podklady/) – HTML návrhy z canvasu (originál: https://claude.ai/artifact/Fdo83eHGgW9YuEUtAJ3dwn). V návrzích jsou barvy aplikace jen ukázka (aplikace má Material You), **barvy podkladových kalendářů jsou ale závazné**.

## Co to je

Uživatel si přidá cizí kalendáře ve formátu iCalendar (.ics) – rozvrh, směny, svátky… Jejich události se zobrazují **vedle vlastních položek jako podklad**: v barvě svého kalendáře, jen pro čtení, **neodškrtávají se**. Druhá část je nový kalendář v aplikaci: plynulé posouvání po týdnech a historie.

## Pevná pravidla

- Zdroj obojí: **odběr z adresy** (`https://…ics`, `webcal://` → `https://`), který server obnovuje každou hodinu, i **nahraný soubor** (zůstává, jak je, dokud uživatel nenahraje novější do stejného kalendáře).
- **Víc kalendářů, každý má název a barvu.** Barvy (pevná sada, hex v tomto pořadí): tyrkysová `#2FA39A`, oranžová `#E08A3C`, růžová `#C26ACF`, světle modrá `#5BB8E8`, zelená `#6DAE4F`, červená `#D9605A`, žlutá `#C9A43A`, šedá `#8F889B`. **Modrá zůstává vlastním položkám** (dnešní barva štítků v kalendáři), proto v sadě není.
- **Ukládá je server** (sdílené pro všechna zařízení). Skrytí kalendáře je nastavení na serveru (platí všude).
- Podklad je **jen pro čtení**: žádné odškrtnutí, úpravy ani připomínky. Klepnutí otevře detail (`detail-udalosti.html`).
- Všechny texty česky i anglicky (`android/…/logic/Texts.kt`, `TEXTS` v `logic.js`), ověřit, že se vejdou (CLAUDE.md).
- API se jen rozšiřuje: starší klienti nové části ignorují a dál fungují.

## Co se kde ukazuje

| | Proběhlý podklad | Odškrtnutá vlastní položka |
|---|---|---|
| **Kalendář v aplikaci** (historie) | zůstává, **ztlumený** (~45 % krytí), u detailu „proběhlo“ | zůstává, **ztlumená, nepřeškrtnutá** |
| **Agenda v aplikaci** | zmizí po skončení | jako dnes (do konce dne) |
| **Widgety Agenda a Týden** | zmizí po skončení | **zmizí hned** |
| **Desktop widget** | zmizí po skončení | zmizí hned (jako dnes) |

- Podklad **nikdy není mezi „Prošlými“** a nepočítá se do čísla v ikoně desktop widgetu v panelu.
- Neodškrtnutá vlastní položka z minulosti se v kalendáři neztlumí (červený čtvereček, je v Agendě mezi prošlými).
- „Proběhlý“ = konec události (u celodenní konec dne) je v minulosti; dnešní ranní přednáška se odpoledne už ztlumí / zmizí.

## Vzhled

- **Řádek podkladu** (Agenda v aplikaci, widget Agenda, desktop widget): na místě čtverečku **svislý proužek** v barvě kalendáře (5×26 dp v aplikaci, 4×20 dp ve widgetu, 4×16 px na desktopu), název o odstín tlumenější než vlastní položky, čas vpravo stejně jako dnes. `agenda.html`, `widgety.html`, `desktop.html`.
- **Widget Týden:** štítky podkladu vyplněné barvou kalendáře s tmavým textem, vlastní položky zůstávají modré. Při volbě „Tmavý text“ se barvy podkladu jen ztmaví.
- **Detail události** (`detail-udalosti.html`): spodní panel s proužkem, název, štítek „<kalendář> · jen pro čtení“, čas, místo (`LOCATION`), opakování (pokud událost opakovaná), popis (`DESCRIPTION`). Tlačítko **Vytvořit úkol k této události** otevře formulář Nové položky předvyplněný stejným časem a názvem (uživatel ho upraví). Odkaz **Skrýt kalendář <název>**. Na desktopu stejný detail jako jednoduchý dialog bez tlačítka na úkol.
- **Nastavení** (`nastaveni-podkladu.html`): Agenda → ⋯ → *Podkladové kalendáře*. Karty kalendářů: barevná tečka, název, zdroj + stav („Odběr z adresy · aktualizováno před 2 h“, „Nahraný soubor · 28. 11.“, chyba červeně „Adresa neodpovídá · zkusí se znovu za hodinu“), počet událostí, přepínač zobrazení. Klepnutí na kartu = úprava (název, barva, adresa, nahrát novější soubor, smazat). Dole „Přidat kalendář“.
- **Přidat** (`pridat-podklad.html`): přepínač *Odběr z adresy / Nahrát soubor*, název (předvyplnit z `X-WR-CALNAME`, jinak z adresy/souboru), výběr barvy (první nepoužitá ze sady), náhled řádku v té barvě, tlačítko Přidat. Chybu (neplatná adresa, ne-iCal soubor) ukázat u pole.
- **Desktop widget:** v nastavení (⋯ → Nastavit…) přepínač „Zobrazovat podkladové kalendáře“ (výchozí zapnuto). Přidávání kalendářů jen v aplikaci (a přes CLI serveru).

## Nový kalendář v aplikaci (`kalendar.html` – interaktivní, vyzkoušet)

- Místo stránkování po měsících **plynulé svislé posouvání po týdnech se zachytáváním na začátku týdne** (snap na každý týden, ne jen na měsíc). Řádek týdne ~124 dp jako dnes, mřížka přes celou obrazovku.
- **Štítky s názvy zůstávají** (žádné tečky), vícedenní akce jako pruh přes dny, max. 3 řádky štítků na den, zbytek „+N“.
- Nadpis = měsíc týdne nahoře (mění se při posouvání), vpravo tlačítko **Dnes** (plynule zpět na aktuální týden; nahrazuje šipky < >). První den měsíce má nad číslem zkratku měsíce, týden se začátkem měsíce odděluje výraznější linka, číslo týdne (T49) pod pondělkem jako dnes. Dny jiného měsíce než nadpisu šedé.
- Rozsah: rozumně do minulosti i budoucnosti (např. ±1 rok kolem dneška), `LazyColumn` se snap chováním (`rememberSnapFlingBehavior` po položkách = týdnech).
- **Klepnutí na den** vysune zespodu panel se seznamem položek dne (čas, čtvereček / proužek, název, pod ním zdroj nebo „hotovo“), včetně ztlumené historie; zavírá se křížkem nebo tažením. Klepnutí na položku v panelu: vlastní → úprava jako dnes, podklad → detail.
- Odškrtnuté vlastní položky v kalendáři **nepřeškrtávat**, jen ztlumit (dnes se přeškrtávají).
- Widget Týden zůstává, jak je (šipky po týdnech), jen barvy podkladu a skrývání proběhlého/odškrtnutého. Ikona kalendáře vlevo nahoře i název měsíce vrátí widget na aktuální týden; do kalendáře aplikace se jde klepnutím na den.

## Server

- **Model:** tabulka `calendars` (`id`, `name`, `color`, `source` = `url`|`file`, `url`, `hidden`, `last_fetch_at`, `last_error`, `etag`/`last_modified`, `created_at`, `updated_at`, `deleted_at`, `rev`) a `calendar_events` (`calendar_id`, `uid`, `occurrence` (start výskytu), `title`, `notes`, `location`, `start`, `end`, `all_day`, `tz`). Migrace jako ostatní (`store.go`).
- **Parsování .ics v Go bez C** (vlastní parser nebo malá čistě-Go knihovna): `VEVENT` s `DTSTART`/`DTEND`/`DURATION`, `VALUE=DATE` (celodenní), `TZID` + `VTIMEZONE` (stačí přes `time.LoadLocation` podle názvu TZID), UTC `Z`, skládání zalomených řádků, escapování textu. `STATUS:CANCELLED` vynechat.
- **Opakování rozbaluje server** do jednotlivých výskytů (`RRULE`, `EXDATE`, přepsané výskyty `RECURRENCE-ID`) v okně **1 rok zpět – 1 rok dopředu**. Klienti tak dostávají jednoduché události a nemusí umět EXDATE/RECURRENCE-ID (jejich opakování v `Repeat.kt`/`logic.js` to neumí). Informace „každý týden v pondělí“ pro detail: uložit čitelný popis nebo původní RRULE u výskytu.
- **Obnovování odběrů:** gorutina každou hodinu (a hned po přidání), `If-None-Match`/`If-Modified-Since`, timeout, limit velikosti (např. 5 MB). Chyba se uloží do `last_error`, data zůstanou z posledního úspěchu. Po změně dat kalendáře `rev` kalendáře vzroste.
- **Synchronizace:** `GET /api/v1/sync` vrací navíc `calendars` (metadata včetně `events_rev`, mazání přes `deleted_at`) jako ostatní záznamy podle `rev`. Události se **nesynchronizují po jedné** (při obnově se mění hromadně), klient si při změně `events_rev` stáhne celý kalendář: `GET /api/v1/calendars/{id}/events` (výskyty v okně). Starý klient pole `calendars` ignoruje.
- **Správa přes API** (aplikace): `POST /api/v1/calendars` (`{name, color, url}` nebo multipart / `text/calendar` tělo se souborem), `PATCH /api/v1/calendars/{id}` (`name`, `color`, `hidden`, `url`), `PUT /api/v1/calendars/{id}/file` (novější soubor), `POST /api/v1/calendars/{id}/refresh`, `DELETE`. Všechno s tokenem zařízení.
- **CLI:** `checkthat calendar list | add <název> <url|soubor> [--color …] | refresh <název> | remove <název>`; `checkthat status` ukáže kalendáře a chyby. Soubor do kontejneru: `docker exec -i checkthat checkthat calendar add Práce - < smeny.ics`.
- Živé kopie (`/mirrors`) a záloha obsahují i kalendáře (soubor .ics uložený v DB, aby šel obnovit).
- Testy: parser na vzorových .ics (celodenní, TZID, UTC, RRULE+EXDATE+RECURRENCE-ID, zalomené řádky, zrušené), obnova s httptest serverem (304, chyba, timeout), API.

### Hotové API (etapa A) – podklad pro klienty

- `GET /api/v1/sync` → navíc `calendars: [Calendar]` podle `rev` (smazané s `deleted_at`). Kalendáře vlastní server, do `POST /api/v1/sync` se neposílají.
- **Calendar:** `id`, `name`, `color` (hex ze sady), `source` (`url`|`file`), `url`, `hidden`, `last_fetch_at` (poslední úspěšné stažení / nahrání), `last_error` (anglický detail, `null` = v pořádku), `error_code` (`unreachable`, `http_status`, `not_ical`, `too_large`, `too_many_events`), `event_count`, `events_rev`, `created_at`, `updated_at`, `deleted_at`, `rev`. Klient texty chyb lokalizuje podle `error_code`.
- **Události:** `GET /api/v1/calendars/{id}/events` → `{calendar_id, events_rev, events: [{uid, occurrence, title, notes, location, start, end, all_day, tz, rrule}]}`. `start`/`end` stejně jako u položek: celodenní data (`end` = poslední den včetně, `null` u jednodenní), časované RFC 3339 s offsetem (`end` `null` u události bez délky). `rrule` = původní pravidlo (jen pro popis v detailu), výskyty už jsou rozbalené. `title` může být prázdný (klient ukáže „bez názvu“). Stahovat znovu, když se `events_rev` v sync liší od uloženého.
- **Správa:** `GET /api/v1/calendars`; `POST /api/v1/calendars` (JSON `{name?, color?, url}`, multipart `name`/`color`/`url`/`file`, nebo tělo `text/calendar` s `?name=&color=&filename=`) → 201; `PATCH /api/v1/calendars/{id}` (`name`, `color`, `hidden`, `url`; totéž přes `POST /api/v1/calendars/{id}`, protože `HttpURLConnection` neumí PATCH); `PUT /api/v1/calendars/{id}/file` (tělo nebo multipart `file`; z odběru udělá soubor); `POST …/{id}/refresh` (vrací kalendář, chyba je v `last_error`); `DELETE …/{id}` (vrací kalendář s `deleted_at`). Bez názvu se vezme `X-WR-CALNAME`, jinak název souboru / adresy; bez barvy první nepoužitá.
- **Chyby** pro uživatele: 422 (409 u `name_taken`) s `{detail, code}`, `code` = `invalid_url`, `unreachable`, `http_status`, `not_ical`, `too_large`, `too_many_events`, `invalid_name`, `invalid_color`, `name_taken`. Neplatnou adresu nebo soubor server odmítne hned při přidání (nic neuloží) → ukázat u pole.

## Etapy (každá v nové konverzaci)

**A – server (hotovo):** model, parser, rozbalení opakování, obnovování, API, CLI, sync pole `calendars`, testy. Dokumentace `deploy/README*.md` (CLI kalendářů).

**B – Android (hotovo):**
1. Data: Room tabulky kalendářů a výskytů, stažení při změně `events_rev`, mazání.
2. Nastavení podkladů + Přidat (URL i výběr souboru přes systémový výběr `ACTION_OPEN_DOCUMENT`, nahrání na server).
3. Agenda: řádky podkladu, skrytí proběhlých, detail události, „Vytvořit úkol k této události“.
4. **Nový kalendář** (týdenní snap, štítky v barvách, historie ztlumená, panel dne), odškrtnuté bez přeškrtnutí.
5. Widgety: Agenda (proužek, proběhlé a odškrtnuté pryč), Týden (barvy, proběhlé a odškrtnuté pryč).
6. Texty EN+CS, screenshot testy (cs, en, en12) pro nové obrazovky.

Rozhodnutí z etapy B: podklad v Agendě (aplikace i widget) jen v denních oddílech (dnes + 7 dní), ne v měsících dál – rozvrh by je zaplavil. Úprava kalendáře posílá `POST /api/v1/calendars/{id}` (alias PATCH). Historie odškrtnutých v kalendáři obsahuje odškrtnuté jednorázové položky; odškrtnutý výskyt opakované položky se neukládá (posune se na další výskyt), takže v historii není. Widgety se překreslí i v okamžiku konce podkladové události (budík jako o půlnoci).

**C – desktop widget (hotovo):** stažení kalendářů (`logic.js` + `Store.qml`), řádky s proužkem, detail jen pro čtení, přepínač v nastavení, počet v panelu bez podkladu, testy logiky.

Rozhodnutí z etapy C: podklad jako v Agendě telefonu jen ve skupinách Dnes / Zítra / Příštích 7 dní, nikdy v Prošlých ani v Později. Probíhající událost má vpravo konec („13:00“, „do 30. 12.“) stejně jako vlastní položky. Počty u nadpisů skupin i číslo v panelu jsou jen vlastní položky (skupina se samým podkladem počet nemá). Detail je okno uvnitř widgetu (`EventDialog.qml`) s odkazem Skrýt kalendář (`POST /api/v1/calendars/{id}` `{hidden: true}`). Události se drží mimo hlavní kopii (klíč `events` v úložišti widgetu) a stahují se po kalendářích, když se liší `events_rev`; `DATA_VERSION` 3 jednou stáhne vše znovu, aby starší kopie dostala kalendáře.

## Jak ověřovat

Jako u [android.md](android.md): logika unit testy (server Go, Android JVM, desktop Node), vzhled Roborazzi snímky prohlédnout oříznuté jen při změně, skutečná zkouška na telefonu jednou za etapu. Regulární výrazy v Kotlinu: Android je ICU, ne JVM (viz test v `RecognizeTest`).
