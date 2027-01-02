# CheckThat – architektura

Jak CheckThat vypadá a funguje teď. Proč je co tak, je v [rozhodnuti.md](rozhodnuti.md), co přijde dál v [plan.md](plan.md). Synchronizační protokol, na kterém se shodnou všichni klienti, je v [../shared/sync.md](../shared/sync.md). Hotová zadání jednotlivých etap (s podrobnostmi, jak byly udělané) jsou v [archiv/](archiv/), odsouhlasené návrhy obrazovek v [design/](design/).

## Cíl a zásady

Jednoduchá náhrada TickTicku na vlastním serveru. Jeden uživatel, libovolný počet jeho zařízení. Server je dostupný jakkoli: v domácí síti, přes VPN (Tailscale, WireGuard) nebo přes HTTPS reverse proxy.

- **Každá část je ucelený celek s co nejjednodušší instalací:** server = jeden blok v compose, telefon = Obtainium, počítač = jeden příkaz ze serveru.
- **Lehkost:** server pár MB RAM, žádný webview, Electron ani webové rozhraní.
- **Na každé platformě nativně:** widget vypadá jako součást svého prostředí (Plasma, GNOME, Cinnamon, Windows), žádný společný multiplatformní program.
- **Navenek přehledné:** málo nastavení, srozumitelné výchozí hodnoty, 34 evropských jazyků podle jazyka systému (jinak angličtina); server a instalátory jen anglicky.

**Rozsah:** jeden seznam (Inbox), téměř všechny položky mají datum (celodenní, s časem, vícedenní), občas krátká poznámka. Spousta položek jsou spíš události, odškrtávají se po proběhnutí. Opakování a připomínky jen výjimečně. Odpočty (hlavně narozeniny). Podkladové kalendáře z cizích .ics jen pro čtení. Bez priorit, tagů, podúkolů, checklistů, návyků, pomodora a kanbanu.

## Části

```
CheckThat/
├── server/     Go + SQLite, Docker image, CLI `checkthat`; rozdává i desktopové widgety
├── android/    aplikace + 3 widgety (Kotlin, Compose, Glance, Room, WorkManager)
├── desktop/    plasmoid/ (KDE Plasma 6), gnome/ (GNOME Shell 46+), cinnamon/ (Cinnamon 6+), packaging/ (instalace, aktualizace), tests/
├── windows/    widget pro Windows (C#, WinUI 3, .NET 10)
├── shared/     sync.md (protokol), logic-cases.json (sdílené testovací případy), i18n/ (texty všech jazyků)
├── deploy/     docker-compose.yml + návod k nasazení
├── fastlane/   popis aplikace a screenshoty pro F-Droid (jen en-US)
├── docs/       tyto dokumenty, design/ (návrhy obrazovek), archiv/ (hotová zadání), images/ a screenshots/ (obrázky do README a skripty, které je kreslí a kontrolují)
└── .github/   workflows/ci.yml (testy), workflows/prepare-release.yml a release.yml (příprava a vydání), dependabot.yml, šablony hlášení a PR
```

### Server (`server/`)

Jedna binárka v Go se SQLite (čistě Go driver, bez C). Image `ghcr.io/summit-w/checkthat-server` je `FROM scratch` (~18 MB, stahuje se ~5 MB), pro amd64 i arm64. V klidu ~10–12 MB RAM, po zátěži do ~20 MB (`GOMEMLIMIT=24MiB`). Výchozí port 16384 (`CHECKTHAT_PORT`), obyčejné HTTP – šifrování řeší VPN nebo reverse proxy. Běží pod `PUID`/`PGID`.

| Soubor | Co dělá |
| --- | --- |
| `main.go`, `cli.go` | start serveru a CLI: `serve`, `health`, `version`, `status`, `token create/list/revoke/delete`, `calendar list/add/refresh/remove`, `backup`, `restore` |
| `store.go` | SQLite (WAL, jedno spojení), migrace přes `PRAGMA user_version`, počítadlo `rev`, `data_id`, záloha (`VACUUM INTO`) a obnova |
| `model.go`, `api.go`, `auth.go` | položky a odpočty, validace, `GET/POST /api/v1/sync`, tokeny zařízení (v DB jen SHA-256) |
| `calendars*.go`, `ical.go`, `recur.go` | podkladové kalendáře: odběr z adresy (každou hodinu, ETag) nebo nahraný soubor, vlastní čtečka .ics, rozbalení opakování (RRULE, EXDATE, RECURRENCE-ID) do výskytů ±1 rok, REST `/api/v1/calendars`, pořadí (`position`, `PUT …/order`) a barva z tapety (`palette`) |
| `mirror.go` | živé kopie: po každé změně do každé složky v `/mirrors/*` celá DB, čitelný JSON a denní historie (14 dní); při víc složkách se DB vypíše jednou a zkopíruje |
| `desktop.go` | `/desktop/install`, `/desktop/version` a archiv widgetu pro Plasmu, GNOME i Cinnamon, zabudovaný v binárce |
| `windows.go` | `/windows/install` (skript zabudovaný v binárce), `/windows/version`, zip (stáhne si ho z GitHub releasu své verze, ověří SHA-256 a drží v `/data/windows/`) |

Tabulky: `sync_state` (`rev`, `data_id`), `items`, `countdowns`, `devices`, `calendars` (i s posledním .ics), `calendar_events` (rozbalené výskyty).

### Android (`android/`)

Android 12+ (Material You, barvy z tapety). `logic/` jsou čisté funkce testované na JVM (agenda, kalendář, opakování, odpočty, rozpoznání data z textu, fronta, texty), `data/` síť a Room (záznamy jako JSON + příznaky), `ui/` obrazovky v Compose, `widget/` widgety v Glance, `reminder/` přesné alarmy.

- **Barvy** (`ui/Theme.kt`): tmavé schéma sestavené z palet systému (`system_accent1_200`…), ne z hotových rolí; chybějící tóny přes HCT z `androidx.core`. Pozadí, text a čáry widgetů (`WidgetLook.colors`), náhledy i ikona aplikace jsou ze stejných palet. Při otevření aplikace a po synchronizaci se porovná paleta s poslední (`Widgets.followPalette`) a po změně se widgety překreslí.
- **Obrazovky:** Agenda (po dnech), Kalendář (plynulé posouvání po týdnech, panel dne), Odpočty, Nová položka (rozpoznání dnes/zítra/pozítří a času z textu, začátek/konec, celý den, opakování a jeho konec, připomínka, poznámka), Podkladové kalendáře, Nastavení s podstránkami Server, Viditelnost úkolů a Vzhled widgetů, průvodce prvním spuštěním.
- **Nastavení** (`ui/SettingsScreens.kt`, společné prvky v `ui/Parts.kt`): řádek ukazuje název a skutečnou hodnotu. Stav serveru a kopií dat převádí na text `logic/ServerState.kt` ze stejného `SyncStatus` jako dlaždice v Agendě a z `/api/v1/health` (po každé synchronizaci). Povolení (oznámení, přesné budíky, běh na pozadí) čte `reminderAccess()` při každém návratu do aplikace; tlačítko Povolit otevře dotaz nebo nastavení systému. Podstránka Server ověří nejdřív adresu bez tokenu, pak token (uložený, nebo nový), a teprve potom ukládá.
- **První spuštění** (`ui/SetupScreen.kt`): Úvod → server (údaje kontejneru, příkazy pro Docker) → adresa s potvrzením o zabezpečení → token → povolení. Rozepsané hodnoty kromě tokenu přežijí otočení i odchod z aplikace.
- **Sdílení:** Sdílet → CheckThat (`ACTION_SEND`, `text/plain`) otevře Novou položku předvyplněnou (`logic/Share.kt`): s předmětem (e-mail) je to název a celý text poznámka, jinak první neprázdný řádek název a zbytek poznámka; název nad 100 znaků se zkrátí na hranici slova a celý řádek zůstane v poznámce; poznámka max. 10 000 znaků (víc server nepřijme). Datum a čas se hledají v názvu, uloží se až po potvrzení.
- **Widgety:** Agenda (odškrtávání, vrácení do 8 s), Odpočty, Týden. Všechny začínají na 4×2 a jdou roztáhnout jen dolů, ve výchozím stavu průhledné. Pozadí (0–80 %) a tmavý text má každý widget ve svém stavu a kreslí se jen z něj; při jednotném vzhledu (výchozí, `Widgets.setLooks`) se změna zapíše do všech, nový widget začíná společným vzhledem. Nastavuje se v Nastavení → Vzhled widgetů i podržením widgetu, ukládá se hned. Agenda a Týden mají i svou Viditelnost.
- **Odsazení** (`ui/Theme.kt`, `Modifier.tile`): každý řádek i dlaždice je 8 dp od okraje, zakulacení 12 dp, viditelný obsah 23,5 dp od hrany z obou stran; nadpisy na stejné svislici, textová pole, tlačítka a čáry od 20 dp. Test `SpacingTest` to měří v nakreslených pixelech.
- **Záhlaví** (`ui/Header.kt`): jediné místo s rozměry. `PageHeader` pro Agendu, Kalendář a Odpočty (nadpis 30 sp, pod ním jeden řádek, dlaždice 44 dp, Nastavení vždy poslední), `SubpageHeader` pro podstránky (dlaždice Zpět, nadpis 22 sp) i pro výběr. Dlouhý nadpis se zmenší, výška zůstane; `SpacingTest` porovnává polohy na všech třech stránkách. V aplikaci je záhlaví jedno nad `HorizontalPager` (`AppRoot`): stránka mu předá `PageTop` (nadpis, řádek, dlaždice) a poloha prstu řídí blednutí i zvýraznění ve spodní liště (`TabBar`). Přejíždění je vypnuté nad otevřeným panelem dne; stránky mimo obrazovku nemají sémantiku ani tlačítko Zpět. Klepnutí na otevřenou stránku ve spodní liště (`OnTappedAgain`, `glideTo`) vrátí Kalendář na dnešní týden a zavře panel dne, seznamy na začátek; z dálky nejdřív skočí poblíž.
- **Dlaždice synchronizace** (Agenda): logo (viz níže). Kdy se hýbe, říká čistý automat `logic/SyncTile.kt` (klepnutí, stav, čas), kreslí ho `ui/SyncTile.kt`, v klidu nic nepřekresluje. Po klepnutí s ním vibruje telefon (viz Vibrace). Ve widgetech Agenda a Týden se logo jen střídá mezi obrázky (`WidgetLogo`: klid, točení, fajfka, přeškrtnuté), řídí ho `SyncWorker`; stav je jen v paměti procesu, takže točení nemůže zůstat viset. `SyncStatus.finished` počítá skončené synchronizace, takže se neztratí ani velmi krátká. Chyba a ztráta spojení se píší na řádek s datem.
- **Přechody** (`ui/Motion.kt`): délky a tvary všech animací na jednom místě, společný seznam/prázdný stav a hláška chyby. Celé obrazovky přepíná `AnimatedContent` v `AppRoot`, hlavní stránky `HorizontalPager`; drží si posun seznamu. První načtení se neanimuje (data jsou do té doby `null`).
- **Odškrtnutí** (`logic/Ticking.kt`, `ui/Ticks.kt`): co se v kterém čase kreslí, počítá `tickFrame` / `untickFrame` (síť 24 × 24 jako logo), `TickMotion` to jen posouvá po snímcích obrazovky a v klidu nic nepřekresluje. Klepnutí pohne políčkem hned, na databázi se nečeká; změna odjinud je tichá (`quietTickFrame`). V Agendě odškrtnuté řádky čekají 5 s (`Waiting`, `WaitingRows`): mají společný konec, každé další odškrtnutí ho posune všem, a odjedou až když se seznamem nikdo nehýbe. Kdo má v systému delší čas na reakci, dostane ho i tady. Řádek drží jeden klíč před odškrtnutím i po něm (`Row.key`). Kalendář má stejný pohyb bez čekání. Fajfka při uložení (`SaveButton`) a v dalších políčkách je ze stejné funkce, chybné pole se zachvěje (`trembling`).
- **Vibrace** (`ui/Vibrations.kt`): jediné místo, odkud aplikace vibruje, vždy po klepnutí uživatele a jen když má systém odezvu dotyku zapnutou. Úroveň telefonu (`logic/Touch.kt`, `Motor`) se zjistí jednou: jemné prvky → vše; přesné cvaknutí → jen rána, uchopení a puštění; obyčejný motorek → jen rána. Síly jsou pevné hodnoty na začátku souboru. Ladicí sestavení (`cz.checkthat.debug`) jde mít vedle vydané aplikace.
- **Barvy podkladových kalendářů** (`logic/Palette.kt`): 16 míst spočítaných z tapety (1–8 odstíny kolem kruhu, 9–16 tóny palet) a šestnáct pevných (stejné i na serveru a ve widgetech). Nový kalendář dostane první místo dost daleko (ΔE2000 ≥ 15) od vlastních položek i ostatních kalendářů. Po změně tapety `Repo.sync` přepočítá barvy s `palette` místně a pošle je; kreslí se vždy jen `color`.
- **Správa podkladových kalendářů:** podržení karty zapne výběr (zaškrtnutí, smazání více najednou, řazení tažením za úchyt v `ui/DragOrder.kt`, pro TalkBack akce výš/níž). Pořadí platí i v zobrazení: vlastní položky, pak kalendáře podle `position`; nižší první spadnou do „+N“.
- **Viditelnost** (`logic/Visibility.kt`, na desktopu `ranges`/`rangeEnd` v `logic.js`): jak daleko dopředu ukazuje úkoly a podkladové kalendáře každý seznam zvlášť (Agenda a Kalendář v aplikaci, widgety Agenda a Týden, záložky Úkoly a Kalendář na desktopu). Ukládá se jen v zařízení. Prošlé úkoly se ukazují vždy, bez data jen u „Všechny“; v kalendáři rozsah omezuje jen budoucí události, historie zůstává.
- **Týden** (kalendář aplikace i widget) kreslí pruhy z `weekBars`; co se do řádků nevejde, rozhoduje `fitWeek` (`logic/Calendar.kt`): „+N“ v posledním řádku každého dne, kde něco chybí. Ve widgetu leží pruhy ve vrstvě nad sloupci dnů, nejsou klikací a jejich šířka se počítá z `LocalSize` (Glance neumí různé váhy).
- **Připomínky** plánuje telefon sám přes AlarmManager (funguje offline): max. 200 alarmů, 400 dní dopředu, Hotovo / Odložit v oznámení. One UI alarmy zdržuje; běh na pozadí bez omezení nabídne průvodce i Nastavení (`REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`).
- **Sync** při otevření, po změně a WorkManagerem ~15 min. Alarmy a widgety se obnovují jen po synchronizaci, která něco přinesla (a po každém zazvonění alarmu, takže okno 200 alarmů se posouvá samo). Povolené HTTP bez šifrování (server v domácí síti / za VPN), https funguje taky.
- Distribuce: podepsané APK v GitHub Release → Obtainium; F-Droid z tagu postaví totéž APK a vydá to naše (reprodukovatelný build, recept `docs/fdroid/cz.checkthat.yml`, popis a screenshoty v `fastlane/metadata/android/en-US/`). Verze je v `android/version.properties`.

### Desktop Linux (`desktop/`)

Plasma, GNOME i Cinnamon sdílejí jedna pravidla i postup synchronizace (`syncWith`): `desktop/plasmoid/contents/code/logic.js` (texty, skupiny, rychlé přidání, fronta, synchronizace, opakování, odpočty, podklady). Úložiště a síť má každé prostředí vlastní (`Store.qml`, `store.js`). Místní kopie drží otevřené i hotové položky (historie kalendáře), smazané ne, a ukládá se jen po změně. S 5 000 hotovými má asi 2 MB, načtení, uložení i výpočet měsíce trvají desítky milisekund. Formulář je hodnota, kterou mění jen pravidla: nový úkol `newForm` → `formWithText` (den a čas podle textu, dokud ho uživatel nezvolí ručně, `manual`), úprava `itemForm`, změny `formWithStart/AllDay/End`, uložení `newFields` / `editedItem`; panel opakování je `repeatPanel` → `panelRule`. Vrácení: úložiště si drží záznam před změnou a po ní (smazaný 6 s, odškrtnutý v `ticks`, dokud jeho řádek neodjede) a `undoneVersion` zapíše jen tehdy, když ho mezitím nic nezměnilo (`canUndo`). Kalendář: měsíc kreslí `monthWeeks` + `weekBars` + `fitWeek` (názvy) nebo `weekDots` (tečky), otevřený den `dayRows`, nový úkol z události `eventForm`; pravidla jsou shodná s aplikací. Pro GNOME z něj `packaging/logic-variant.sh es` udělá ES modul, pro Cinnamon `script` obyčejný skript.

- **Plasma 6** (`plasmoid/`): v panelu ikona s počtem, na ploše obyčejný widget s vlastní kartou přes celé přidělené místo; místo a velikost drží Plasma (`Layout.preferred*` se nenastavuje, velikost popupu v panelu je `implicitWidth/Height`). Kalendář je `CalendarPage.qml`, den se vysune zdola (`DayPanel.qml`). Okna úprav (`TaskDialog.qml` s panelem opakování `RepeatPage.qml`, odpočty, detail události) dědí z `FittingPopup.qml`: na ploše zůstanou celá na obrazovce, v malém okně (popup v panelu, okno zkratky) se otevřou jako samostatné okno. Místní kopie v QtQuick.LocalStorage (`Store.qml`), klíčovaná adresou serveru, ne widgetem.
- **GNOME Shell 46+** (`gnome/`): ikona s počtem v horní liště, obsah v rozbalovací nabídce, úpravy i den kalendáře jako vysouvací podstránky (`pages.js`), měsíc `calendar.js`, správa podkladových kalendářů `calendars.js`. Místní kopie jako JSON v `~/.local/share/checkthat/data/`, nastavení v GSettings.
- **Cinnamon 6+** (`cinnamon/`): desklet – karta na ploše, poprvé v pravém horním rohu, světlá/tmavá a barva podle motivu Cinnamonu, nastavitelné krytí. Obsah karty (seznam, stránky, `store.js`) je ten z GNOME: `packaging/cinnamon-desklet.sh` převede ES moduly na moduly Cinnamonu (`require`); vlastní je jen `desklet.js` (nastavení Cinnamonu, motiv, klávesnice přes `pushModal`, první umístění). Nastavení ve `~/.config/cinnamon/spices/checkthat@summit-w/`, nová verze se načte hned (`ReloadXlet`).
- **Zkratka pro přidání** (všude Meta/Super/Win+Ctrl+T, jde změnit): pole „Přidat úkol…“ s kurzorem nad okny, přidání nebo Esc ho vrátí. Plasma: `Plasmoid.globalShortcut` (výchozí jednou, `shortcutGiven`; mění se na stránce Klávesové zkratky Plasmy), na ploše otevře malé okno jen s polem (`AddWindow.qml`, umístí ho KWin na aktivní obrazovku), v panelu popup. GNOME: `Main.wm.addKeybinding` (`add-shortcut`), otevře nabídku; nastavení zkratku porovná se zkratkami GNOME. Cinnamon: `keybindingManager.addHotKey`, desklety nad okny přes `deskletContainer.raise()`; obsazenou (zkratky Cinnamonu, Muffin sám nehlásí) ukáže štítek v nastavení (`shortcut-taken`). Windows: `RegisterHotKey`, `Raise()`/`Lower()` v `DesktopWindow`; zkratka se v nastavení píše textem a odmítnutou hned ohlásí.
- **Logo jako tlačítko synchronizace** (vlevo od ozubeného kola, stejné i v aplikaci): kotouč s vyříznutými ručičkami. Co se v kterém čase kreslí, počítá `logoFrame` v `logic.js` (kruhy a čáry v síti 24 × 24), shodně `Logo.cs` a `Logo.kt`; hlídají to sdílené případy. Kdy se tlačítko hýbe, řídí ve widgetech `logoTap` / `logoNext` / `logoWake`. Kreslí ho `LogoButton.qml` (Canvas), `gnome/logo.js` (Cairo, i pro Cinnamon) a `LogoButton.cs` s vlastním malířem `LogoPicture.cs`; snímky běží jen při pohybu, v klidu není žádný časovač. Čas poslední synchronizace je v popisku, chyba na řádku pod záložkami, až když logo stojí. Názvy záložek drží `fitTabs`: nejdřív menší mezery, pak menší písmo, nakonec posun do stran (v GNOME a Cinnamonu se místo posunu rozšíří widget).
- **Pohyb** (stejný ve všech čtyřech widgetech i v aplikaci): změna 180 ms, objevení 280 ms, zmizení 200 ms, najetí myší 120 ms, bez odskakování; při vypnutých animacích v systému žádný. Délky jsou v každém widgetu na jednom místě: `look.js` (Plasma, z `Kirigami.Units`), `Motion` v `gnome/parts.js` (barvy ve `stylesheet.css`), `Motion.cs`. Seznam se neplní znovu celý: `listed` udělá z nadpisů skupin samostatné řádky a `listChanges` v `logic.js` (shodně v C#) vrátí jen odebrání, vložení a přesuny podle `id`. Plasma je provede v `ListModel` (`rows.js`, `MovingList.qml`), GNOME a Cinnamon v `RowList` (`parts.js`), Windows v `RowList.cs`. První naplnění a změny, které nejsou vidět, se neanimují. Nový pohyb vždy pokračuje z místa, kam došel předchozí, a nic na něj nečeká. Stránky jsou v Plasmě v `Slide.qml`, v GNOME a Cinnamonu je posouvá `slide`, ve Windows `Motion.Swap` / `Cover`.
- **Odškrtnutí** (stejné ve všech čtyřech widgetech i v aplikaci): tvar v čase (`tickFrame`, `boxFrame`), čekání (`waitTicked`, `waitLeft`) i odjezd (`leavingPlaces`, `rowAway`, `gapShut`) jsou čisté funkce v `logic.js`, shodně v `Ticking.cs` a `logic/Ticking.kt`; hlídají to sdílené případy, 5 s je v každém jedna konstanta (`TICK_WAIT`, `Ticking.Wait`). Úložiště si pamatuje odškrtnuté (`ticks`, `tickOff` / `tickBack`) a `listRows` je dál ukazuje, takže je synchronizace neodstraní ani neposune; řádky rozlišuje `rowKey` (výskyt opakovaného úkolu má vlastní klíč), další termín tak stojí vedle čekajícího řádku. Řádky odjedou, až na žádném čekajícím není myš ani výběr z klávesnice, a zahodí je `dropTicks`. Odchod ze seznamu (jiná stránka, nastavení, zavřená nabídka) čekání ukončí. V otevřeném dni se nečeká, seznam se přeskládá až po dokreslení fajfky. Prázdné políčko je nativní, teprve odškrtnuté se maluje: `TickPicture.qml` + `Waiting.qml`, `gnome/ticks.js` (i pro Cinnamon), `TickBox.cs` + `TaskRow.cs` + `Waiting.cs`. S vypnutými animacemi se vše přepne hned a kruh ubývá po sekundách.
- **Paměť widgetů** měří `desktop/tests/memory.py`: rozdíl PSS procesu prostředí s widgetem a bez něj a práci procesoru v klidu, se 60 úkoly, medián; porovná i dvě verze repa mezi sebou. Windows měří `windows/memory.ps1` (soukromá paměť procesu, stejných 60 úkolů, medián), v každém CI. Naměřeno v prosinci 2026: Plasma +29,5 MB, GNOME +16,4 MB, Cinnamon +30,1 MB, Windows 109 MB (v CI bez grafické karty; se šesti úkoly 59 MB), server po 300 synchronizacích 7,5 MB (`docker stats`).
- **Funkce všech:** přepínač Úkoly / Kalendář / Odpočty, pole „Přidat úkol…“ (rozpoznané datum a čas ukáže už při psaní, tlačítko v poli otevře celý formulář), stejný formulář pro nový úkol i úpravu (název, celý den, začátek, konec, opakování, připomínka, poznámka), skupiny Prošlé / Dnes / Zítra / Příštích 7 dní / Později / Bez data, odškrtnutí s vrácením přímo na řádku, úprava a smazání úkolů i odpočtů s lištou „Vrátit zpět“ na 6 s (jen po smazání), řádky podkladů s proužkem a detail jen pro čtení s tlačítky Skrýt kalendář a Vytvořit jako úkol. Kalendář: měsíc s názvy (Plasma a Windows v malé velikosti tečky, rozhoduje skutečné místo), den s vlastním polem pro přidání a odškrtnutím i vrácením; Esc zavírá jen nejvyšší vrstvu. Ozubené kolo (tvar `ic_settings` z aplikace) otevře stránku Nastavení uvnitř widgetu: Viditelnost, Podkladové kalendáře, Další nastavení (nativní okno), ve Windows Ukončit. Podkladové kalendáře (z Nastavení nebo ikonou kalendáře s řetízkem nad měsícem): seznam se stavem, přepínačem a pořadím (tažení za úchyt nebo šipky na něm), přidání z adresy nebo ze souboru, úprava, novější soubor, obnovení a smazání; mění se jen s připojením, chyba serveru se ukáže u pole a formulář zůstane vyplněný. Soubor .ics se vybírá v systémovém okně: Plasma `FileDialog` a obsah přes `head` (QML místní soubory číst nesmí), GNOME a Cinnamon portál `org.freedesktop.portal.FileChooser` (vše asynchronně, nabídka se na tu dobu zavře a vrátí se s rozepsaným formulářem), Windows `FileOpenPicker`. Vše jde ovládat klávesnicí. Sync každou minutu, funguje offline.
- **Instalace a aktualizace** (`packaging/`): `curl …/desktop/install | sh -s <token>` pozná prostředí (`XDG_CURRENT_DESKTOP`), uloží `~/.config/checkthat/desktop.env`, nainstaluje verzi do `~/.local/share/checkthat/versions/` a zapne systemd user timer, který jednou za hodinu porovná `/desktop/version` a při změně nainstaluje novou verzi (při neúspěchu zůstane předchozí).

### Windows (`windows/`)

WinUI 3, .NET 10, Windows 10 1809+ / 11, samostatná složka (bez MSIX). `CheckThat.Core` jsou pravidla přepsaná z `logic.js` (`Rules.cs`), místní kopie a sync (`Store.cs`) a aktualizace; `CheckThat` je okno v C# bez XAML: bez rámečku, měsíc `MonthView.cs`, den se vysune zdola, akryl na Windows 11, v pravém horním rohu pod ostatními okny. Instalace `irm …/windows/install | iex` do `%LOCALAPPDATA%\CheckThat`, aktualizace jednou za hodinu ze serveru, nová verze se spustí hned. Paměť ~58 MB vlastní, pracovní sada ~140 MB, zip ~67 MB (měří CI job „Windows widget“).

### Jazyky (`shared/i18n/`)

Aplikace i widgety mluví 34 evropskými jazyky podle jazyka systému (Android: i jazyk aplikace v nastavení; Linux: `LANGUAGE`/`LANG`, Plasma `Qt.locale().uiLanguages`; Windows: jazyk rozhraní), jinak anglicky; widgety mají i ruční volbu jazyka. Server a instalátory jsou jen anglicky. Každý jazyk je jeden soubor `shared/i18n/<kód>.json` (`widget` – Plasma, GNOME, Cinnamon, Windows; `app` – Android; `locale` – dny, měsíce, vzory dat, pravidla množného čísla a řadových číslovek; `recognize` – slova pro dnes/zítra/pozítří). `node shared/i18n/generate.mjs` z nich zapíše `TEXTS` v `logic.js`, `Texts.g.cs`, `TextTables.g.kt`, `res/values-*/strings.xml`, `locales_config.xml`, popis plasmoidu a nabídku jazyků Cinnamonu; s `--check` (v testech) hlídá úplnost a aktuálnost. Množná čísla podle CLDR (`rules.mjs`, stejně v `logic.js`, `Texts.cs`, `Texts.kt`), `{nth}` je řadová číslovka; šablony s řadovou číslovkou u dnů v týdnu můžou mít tvar pro každý den (rod).

## Data a synchronizace

Podrobně v [../shared/sync.md](../shared/sync.md). Ve zkratce:

- **Položka:** `id` (tvoří klient, takže jde vytvářet offline), `title`, `notes`, `start`/`end` (datum u celodenních, RFC 3339 s offsetem u časovaných, i přes více dní), `all_day`, `tz`, `rrule` (iCalendar), `reminders`, `done_at`, `created_at`, `updated_at`, `deleted_at`, `rev`.
- **Odpočet:** `id`, `name`, `date`, `year_known` (věk), `kind` (narozeniny / jiné), `reminders`. Nové dostanou výchozí připomínky 3 dny předem a v den v 9:00 (nastavuje klient).
- **Připomínky:** `{"kind": "before", "minutes": 15}` u časovaných, `{"kind": "day", "days_before": 3, "at": "09:00"}` u celodenních a odpočtů.
- **Podkladový kalendář:** metadata se synchronizují s ostatním, výskyty si klient stáhne celé, když se změní `events_rev`. `color` je vždy skutečná barva, kterou všichni ukazují; `palette` (1–16) říká, že ji telefon odvodil z tapety. `position` je pořadí: při stejném čase rozhoduje před názvem.
- Každá změna na serveru dostane rostoucí `rev`, vyhrává pozdější `updated_at`, mazání jen přes `deleted_at`. Změny čekají ve frontě, takže všichni klienti fungují offline. Po obnově ze zálohy (nové `data_id`) klienti kopii zahodí a stáhnou vše znovu.
- Opakování vlastních položek počítají klienti (opakovaná položka má v `start` nejbližší nesplněný výskyt, odškrtnutí ji posune), opakování podkladů rozbaluje server.
- API se mění jen přidáváním, protože server a aplikace se aktualizují v různou dobu.

## Vydávání a aktualizace

Jedna verze pro celý projekt. Před vydáním se v PR zvýší verze v `android/version.properties` a přidá changelog pro F-Droid (to udělá workflow `prepare-release.yml` spuštěný ručně s číslem verze: větev `verze-X.Y.Z` a PR, případně jen odkaz na jeho otevření); release se pak vydává na webu GitHubu (tag `vX.Y.Z` z `main`, musí sedět se souborem); `release.yml` pak sestaví:

1. zip pro Windows (na `windows-latest`),
2. podepsané APK (klíč v GitHub Secrets, záloha mimo GitHub – bez stejného klíče Android aktualizaci nepřijme),
3. přiloží k releasu `docker-compose.yml`, APK a zip pro Windows,
4. image serveru (`:verze` a `:latest`) se zabudovaným widgetem pro Plasmu, GNOME a Cinnamon a kontrolním součtem zipu pro Windows.

Zařízení si nové verze stahují sama, GitHub nepotřebuje přístup k serveru:

- **Android:** Obtainium sleduje releasy, F-Droid tagy.
- **Linux a Windows:** jednou za hodinu se zeptají vlastního serveru (`/desktop/version`, `/windows/version`); nová verze widgetu přichází s image serveru.
- **Server:** `docker compose pull && docker compose up -d`.

Závislosti hlídá Dependabot (jednou měsíčně, menší a opravné verze v jednom PR na ekosystém). README jsou jen anglicky.

### Obrázky a údaje hlavní stránky

- **Data** všech snímků jsou v `shared/showcase.json`: vymyšlené úkoly, kalendář, odpočty a pevné datum.
- **Snímky** (tmavé, anglicky, dvojnásobné rozlišení, bez okolí) pořizuje CI jako artefakty `showcase-*`: Android `ShowcaseTest.kt` (paleta z oranžové), Plasma, GNOME a Cinnamon `desktop/tests/showcase.py`, Windows `windows/showcase.ps1`. Widgety počítají dny od dneška, proto se v CI na chvíli nastaví hodiny (`at-showcase-time.sh`, ve Windows skript sám). Oranžové zvýraznění má Plasma, Cinnamon a Windows; GNOME 46 v CI volbu barvy nemá a zůstává modré.
- **Kreslení**: `docs/images/render.mjs <složka>` (Node a Chrome, bez závislostí) z nich složí `docs/screenshots/`, `docs/images/showcase.png`, `social.png`, `icon.png` a snímky pro F-Droid. Obrázek nahradí jen při viditelném rozdílu a vypíše, co změnil.
- **Údaje**: `docs/images/check-readme.mjs` porovná README se zdroji (nejnižší verze, počet jazyků, ukázka `docker-compose.yml`, paměť widgetu pro Windows) a ověří odkazy a kotvy v návodech. Běží v každém CI; ukázku z README navíc úloha „Server container“ spustí přesně tak, jak je na stránce.
- **Před vydáním** workflow „Prepare release“ stáhne snímky z úspěšného CI na posledním commitu `main`, obrázky obnoví, přidá do PR s verzí a do `docs/images/made-from.json` zapíše verzi a commit. Volba `trial` vyzkouší totéž na větvi bez PR. `release.yml` odmítne značku, když verze nesedí nebo se od toho commitu změnil kód aplikace či widgetů.

## Testy

| Část | Co se testuje | Kde |
| --- | --- | --- |
| Server | jednotky, API, kalendáře, kopie, obnova, rozdávání widgetů (`go test -race`) | `server/*_test.go`, CI „Server tests“ |
| Image | start jako v compose, sync, kopie, obnova, paměť | CI „Server container“ |
| Plasma, GNOME, Cinnamon | `logic.js` a jeho varianty (Node), QML v PySide6 proti skutečnému serveru, načtení widgetu ve skutečné Plasmě (`plasmawindowed` bez obrazovky, Fedora), instalace v testovacím domově, rozšíření v GNOME Shellu bez obrazovky, desklet ve skutečném Cinnamonu pod Xvfb (klikání a psaní přes xdotool) | `desktop/tests/`, CI „Desktop widget“, „Plasma widget in real Plasma“, „GNOME extension“, „Cinnamon desklet“ |
| Windows | `Rules.cs` proti všem sdíleným případům, sync proti serveru, aktualizace; program se spustí a změří | `windows/CheckThat.Core.Tests/`, CI „Windows widget“ |
| Android | logika (i proti sdíleným případům), sync proti skutečnému serveru, snímky obrazovek (Roborazzi), lint; reprodukovatelnost APK (dva buildy, `apksigcopier compare`) | `android/app/src/test/`, CI „Android app“, „Android reproducible build“ |

CI spouští u pull requestu jen joby částí, kterých se změna týká (změna serveru, `shared/` nebo CI spustí všechno), na `main` všechno. Příkazy pro spuštění jsou v [../CONTRIBUTING.md](../CONTRIBUTING.md) a v `CLAUDE.md`.
