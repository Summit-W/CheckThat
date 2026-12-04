# Další prostředí: GNOME, Cinnamon, Windows – zadání

Navazuje na [navrh.md](navrh.md) a na současný widget pro Plasmu (`desktop/`). Vzhled je odsouhlasený na plátně: https://claude.ai/artifact/VCcU5u7fPjM2TRNXvZZ6pT (C = GNOME, D = Cinnamon, A = Windows/WinUI 3; varianta B/Slint zamítnutá). Barvy na plátně jsou ukázka – každý widget bere barvy, akcent a světlý/tmavý motiv ze svého prostředí.

## Pevná pravidla

- **Na každé platformě nativně.** Widget má vypadat jako součást prostředí, ne jako cizí program: GNOME = rozšíření GNOME Shell (Adwaita), Cinnamon = desklet, Windows = WinUI 3 (Fluent, akryl). Žádný společný „multiplatformní“ program.
- **Lehkost.** Žádný webview, Electron ani webové rozhraní na serveru. GNOME a Cinnamon běží uvnitř shellu (jednotky MB); Windows co nejméně (cíl pod 100 MB RAM, změřit a uvést v README).
- **Stejné funkce jako plasmoid** (`desktop/README.md`): přepínač Úkoly / Odpočty, pole „Přidat úkol…“ s datem, časem a připomínkou, skupiny Prošlé / Dnes / Zítra / Příštích 7 dní / Později / Bez data, odškrtnutí, úprava a smazání úkolů i odpočtů, řádky podkladových kalendářů s proužkem a detail jen pro čtení, počet prošlých + dnešních.
- **Stejná synchronizace** jako `logic.js`: místní kopie + fronta změn, `GET/POST /api/v1/sync`, vyhrává poslední zápis (`updated_at`), mazání přes `deleted_at`, funguje offline, sync každou minutu. Pravidla se nevymýšlejí znovu.
- **Angličtina a čeština** podle jazyka systému, texty převzaté z `TEXTS` v `logic.js`.
- **Instalace jedním příkazem ze serveru a automatické aktualizace ze serveru** jako u Plasmy (žádný GitHub token na počítači). Každé zařízení má vlastní token.

## Sdílená logika (GNOME + Cinnamon)

Oba běží v GJS, takže sdílejí jednu logiku s plasmoidem. `logic.js` zůstává jediným zdrojem (testy v Node ho pokrývají). Balicí skript z něj při sestavení udělá varianty, které jednotlivá prostředí umí načíst (Plasma `.pragma library`, GNOME 45+ ES modul `export`, Cinnamon `imports.*`) – ručně se neudržují kopie. Síť přes Soup 3, místní kopie jako JSON v `~/.local/share/checkthat/` (zápis atomicky přes dočasný soubor).

## Etapy (každá v nové konverzaci)

**E – GNOME Shell (rozšíření) (hotovo):**
1. `desktop/gnome/` – rozšíření `checkthat@summit-w`, GNOME 46 a novější (ES moduly).
2. Ikona v horní liště (zaškrtnutí v rámečku) s počtem prošlých a dnešních úkolů; bez nich jen ikona.
3. Kliknutí otevře rozbalovací okno jako na plátně (C): přepínač Úkoly / Odpočty jako dvojtlačítko, ⋯ (obnovit, nastavení), pole „Přidat úkol…“ s ikonou kalendáře, seznam po skupinách s odškrtáváním. Úprava a detail události uvnitř okna (vysune se jako podstránka), ne samostatné okno.
4. Nastavení (`prefs.js`, Adw): adresa serveru, token, jazyk, podkladové kalendáře zapnout/vypnout. Ukládá se v GSettings.
5. Instalace: `curl … /desktop/install | sh -s <token>` pozná prostředí podle `XDG_CURRENT_DESKTOP` a nainstaluje správnou variantu (`gnome-extensions install --force` + `enable`; na Waylandu se rozšíření načte po odhlášení – instalátor to řekne). Aktualizace stejným systemd timerem jako u Plasmy.
6. Později volitelně zveřejnit na extensions.gnome.org.

**F – Cinnamon (desklet):**
1. `desktop/cinnamon/` – desklet `checkthat@summit-w`, Cinnamon 6 a novější.
2. Karta na ploše jako na plátně (D), ve výchozím stavu v pravém horním rohu; vzhled z motivu Cinnamonu (akcentová barva, světlý/tmavý), průhlednost nastavitelná.
3. Stejné ovládání jako plasmoid; okna úprav jako modální dialogy Cinnamonu.
4. Nastavení přes `settings-schema.json` (adresa, token, jazyk, průhlednost, podkladové kalendáře).
5. Instalace do `~/.local/share/cinnamon/desklets/` stejným příkazem ze serveru (rozpozná Cinnamon), přidání na plochu přes `gsettings` (`enabled-desklets`), aktualizace timerem.

**G – Windows (WinUI 3) (hotovo):**
1. `windows/` – C#, .NET 8+, Windows App SDK, Windows 10 1809+ / 11. Neprodukovat MSIX (vyžaduje podpisový certifikát) – samostatná (self-contained) složka v zipu.
2. Okno bez rámečku s Desktop Acrylic (na Win 11, jinak plná barva), zaoblené rohy, v pravém horním rohu pracovní plochy, přidržené pod ostatními okny, ne na hlavním panelu ani v Alt+Tab; po změně monitoru nebo DPI se vrátí do rohu. Volitelně ikona v oznamovací oblasti s počtem.
3. Ovládací prvky nativní (TextBox, CalendarDatePicker, TimePicker, CheckBox, MenuFlyout, ContentDialog), akcent a motiv ze systému, Segoe UI Variable.
4. Logika přepsaná do C# podle `logic.js`; testy (xUnit) běží nad stejnými případy jako `desktop/tests` (ideálně sdílené JSON fixtures, ať se pravidla nerozejdou). Místní kopie jako JSON v `%LOCALAPPDATA%\CheckThat`.
5. Instalace jedním příkazem v PowerShellu ze serveru: `irm http://<server>:16384/windows/install | iex` – stáhne zip ze serveru, rozbalí do `%LOCALAPPDATA%\CheckThat`, uloží adresu a token, zapne spuštění po přihlášení. Aktualizace: program se jednou za hodinu zeptá serveru (`/windows/version`), stáhne novou verzi a při příštím spuštění ji použije. Server dostane build z release workflow stejně jako widget pro Plasmu.
6. CI: job na `windows-latest` (sestavení + testy), release připojí zip k obrazu serveru.

Rozhodnutí z etapy G (popis pro další práci v [windows/README.cs.md](../../windows/README.cs.md)):
- UI je napsané v C# bez XAML souborů, takže C# jde přeložit i na Linuxu (`dotnet build windows/CheckThat -t:Compile`); program celý se sestavuje jen na Windows (CI). Aby build zapsal `resources.pri` (nese i styly WinUI, bez něj program hned spadne), má projekt jeden soubor prostředků `Strings/en-US/Resources.resw`.
- Pravidla jsou přepsaná z `logic.js` funkci po funkci (`windows/CheckThat.Core/Rules.cs`). `desktop/tests/logic-cases.mjs` z `logic.js` spočítá ~400 případů do `shared/logic-cases.json`; Node test hlídá, že soubor odpovídá `logic.js`, xUnit, že C# dává totéž. Texty se z `TEXTS` generují (`windows/tools/texts.mjs`), Node test hlídá, že jsou aktuální. Po změně `logic.js` obojí přegenerovat.
- Dvě odchylky od `logic.js`: záznam změněný znovu ve stejné vteřině, kdy se odesílal (`updated_at` má celé vteřiny), zůstane ve frontě (Store.StillWaiting – od prosince 2026 nahrazené společným pravidlem `stampAfter`); nečitelné datum se bere jako žádné (`logic.js` by ukázal „NaN“).
- Okno: bez rámečku, `OverlappedPresenter` bez lišty, `IsShownInSwitchers = false`, zaoblené rohy přes DWM, akryl jen na Windows 11. Pod ostatními okny ho drží `WM_WINDOWPOSCHANGING`; když se do popředí dostane plocha (`Progman`/`WorkerW`, např. Win+D), vynoří se nad ni. Pevná velikost 360×560 (DIP), v rohu hlavní obrazovky; po `WM_DISPLAYCHANGE`, `WM_DPICHANGED` a změně pracovní plochy se vrátí. Ikona v oznamovací oblasti zatím není; ukončit jde přes ⋯, znovu spustit z nabídky Start.
- Instalace do `%LOCALAPPDATA%\CheckThat\versions\<verze>` (jen x64; ARM64 Windows ho spustí v emulaci), `settings.json` a `data.json` vedle. Spouštění po přihlášení klíčem `HKCU\…\Run`, zástupce v nabídce Start, odinstalace v Nastavení → Aplikace (`CheckThat.exe --uninstall`). Nová verze se nepoužije až při příštím spuštění, ale hned: stáhne se vedle, Run/zástupce/odinstalace se přepnou na ni, spustí se s `--replace` a stará skončí (jako restart Plasmy). Ponechá se běžící a předchozí verze.
- Paměť (CI, Windows Server bez GPU): ~40 MB vlastní paměti, pracovní sada ~120 MB včetně sdílených knihoven; cíl pod 100 MB tedy platí pro to, co ukazuje Správce úloh.
- Zip (~65 MB) není v obrazu ani v binárce (od úklidu v prosinci 2026, dřív byl v obrazu). Release ho sestaví na `windows-latest`, přiloží k releasu a do binárky vloží jen jeho SHA-256. Server si zip své verze stáhne z releasu, až si o něj počítač poprvé řekne, ověří ho a drží v `<data>/windows/<verze>/`; streamuje ho bez načtení do paměti. Instalátor `install.ps1` je malý a je v binárce. Server se kvůli testům sestavuje i pro Windows (`droproot_unix.go`).

Rozhodnutí z etapy E (popis pro další práci v [desktop/gnome/README.cs.md](../../desktop/gnome/README.cs.md)):
- `desktop/packaging/logic-variant.sh es|script` udělá z `logic.js` ES modul (smaže `.pragma library`, přidá `export { … }` všech funkcí a proměnných nejvyšší úrovně) nebo prostý skript pro Cinnamon (`imports.*`, etapa F ho jen použije). Jen sh/sed/grep, aby běžel i při sestavení obrazu (alpine). Node test (`logic-variants.test.mjs`) hlídá, že obě varianty dávají na sdílených případech totéž co `logic.js`. `desktop/gnome/logic.js` se v gitu nedrží.
- Rozšíření je ve stejném archivu jako plasmoid (`checkthat-desktop/gnome/checkthat@summit-w`), server se proto nemění. Instalátor pozná prostředí podle `XDG_CURRENT_DESKTOP` (KDE / GNOME / X-Cinnamon → zatím odmítne), bez něj (ssh) podle nainstalovaných programů; jde i vynutit argumentem `gnome`/`plasma`. Volba se uloží do `desktop.env` (`CHECKTHAT_DESKTOP`), `checkthat-setup` podle ní předá práci `checkthat-setup-gnome`. Aktualizace, odinstalace a timer jsou společné.
- Instalace: `gnome-extensions pack` + `install --force` (zkompiluje i schéma), nastavení přes `gsettings --schemadir`. Běžící Shell nové rozšíření nezná, takže `gnome-extensions enable` selže; pak se UUID připíše rovnou do `org.gnome.shell enabled-extensions` (a smaže z `disabled-extensions`) a rozšíření se načte po dalším přihlášení. Nová verze rozšíření se za běhu načíst nedá (ani na X11 bez restartu Shellu), takže aktualizace se projeví po přihlášení – instalátor i README to říkají.
- Místní kopie: jeden JSON na server v `~/.local/share/checkthat/data/<sha256 adresy>.json` (kopie, obě fronty, události podkladů, sbalené skupiny), zápis `GLib.file_set_contents_full` (dočasný soubor + přejmenování, práva 0600). `store.js` nepoužívá nic ze Shellu, takže ho testy pouštějí v čistém gjs proti skutečnému serveru.
- UI: St widgety v `PopupMenuSection` nabídky panelu; podstránky (datum nového úkolu, úprava, odpočet, detail události) se vysouvají přes seznam (`ease` translation_x). Výběr času, připomínky a data se rozbaluje přímo v řádku (žádná vnořená menu – v nabídce panelu nejdou). Esc: nabídka Shellu ho zachytává ve fázi capture a zavírá se, proto se rozšíření připojí na `captured-event` dřív a Esc nejdřív vrátí podstránku / smaže rozepsaný text. Barvy textu bere z nabídky Shellu (světlá i tmavá), pozadí jsou neutrální šedé s průhledností, akcent z `org.gnome.desktop.interface accent-color` (GNOME 47+, na 46 modrá Adwaity), přepínače jsou `PopupMenu.Switch` Shellu. Pozor: St neumí záporné okraje (`margin-top: -4px` udělal výšku 2³²).
- `metadata.json` uvádí GNOME 46–51; vyzkoušené je jen 46 (Ubuntu 24.04, CI). Na novějších verzích se může projevit změna API Shellu – kód se drží věcí, které v 46–49 platí (`St.BoxLayout` orientation/vertical se volí podle toho, co verze má).
- Testy: `desktop/tests/test_gnome.py` – balík (metadata, schéma, syntaxe), `store.js` v gjs proti serveru (přidání, odškrtnutí, úpravy, mazání, offline, chyba serveru) a celé rozšíření v GNOME Shellu bez obrazovky (`--headless --virtual-monitor`), nainstalované přes `checkthat-setup-gnome` a ovládané testovacím rozšířením `tests/gnome-shell/probe@checkthat-tests` (přidá, odškrtne, Esc, sbalí skupinu, přepne jazyk, otevře nastavení, vyfotí nabídku). CI job „GNOME extension“ na ubuntu-24.04, snímky jako artefakt `gnome-screenshots`.

## Jak ověřovat

- Logika: unit testy (Node pro `logic.js` a jeho varianty, xUnit pro Windows).
- GNOME: logika, `store.js` v gjs a celé rozšíření v GNOME Shellu 46 bez obrazovky (CI); skutečná zkouška (vzhled, Wayland, přihlášení) u uživatele.
- Cinnamon: tady jen logika a sestavení balíčku; skutečná zkouška u uživatele (Linux Mint s Cinnamonem).
- Windows: sestavení a testy v CI; vzhled a paměť u uživatele ve virtuálce s Windows 11.
