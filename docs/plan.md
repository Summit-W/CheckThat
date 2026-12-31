# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · Android: sdílení do CheckThatu · zkratka pro rychlé přidání (všechny desktopy) · Plasma: políčko a datum na střed řádku · Android: Material You všude · widget Týden s pruhy přes víc dní · server a desktopy: barva z palety a pořadí podkladových kalendářů · Android: barva podkladového kalendáře podle tapety · Android: výběr, mazání a řazení podkladových kalendářů · Android: jedno odsazení a zakulacení · Android: kulatá dlaždice synchronizace · Android: plynulé přechody v celé aplikaci · formální texty ve všech jazycích · stejné záhlaví hlavních stránek · Nastavení a průvodce prvním spuštěním · jednotný vzhled widgetů · Plasma: obyčejný widget na ploše místo karty v rohu · pravidla formuláře, vrácení a měsíce společná s aplikací · widgety na počítači: celý formulář, opakování, vrácení a Nastavení uvnitř · widgety na počítači: záložka Kalendář · widgety na počítači: správa podkladových kalendářů, 16 pevných barev · viditelnost úkolů a podkladových kalendářů všude · Android: přejíždění mezi stránkami · návody ověřené proti aplikaci, stejná osnova pro čtyři widgety. Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Každá etapa = jedna větev a jeden PR. Nejdřív AJ, potom AK (hlavní stránka popisuje stav po AJ). Písmeno AI je vynechané, pletlo by se.

### AJ · Obecný název zařízení a zrušení CHECKTHAT_PUBLIC_URL

Cíl: žádný příkaz nepředepisuje konkrétní název zařízení a server nemá nastavení, které slouží jen k doplnění textu.

1. **Zrušit `CHECKTHAT_PUBLIC_URL` úplně**, bez náhrady a bez mostu:
   - `server/main.go`: funkce `publicURL` a její komentář; `placeholderURL` zůstane jako konstanta.
   - `server/cli.go`: `token create` vypíše příkazy vždy s `http://<server>:<port>` a pod nimi větu, že se má nahradit adresou serveru. Závorka o nastavení v compose zmizí, podmínka také.
   - `deploy/README.md` (řádek tabulky Settings) a `deploy/docker-compose.yml` (komentář i zakomentovaný řádek).
   - Kontrola: `git grep -nE 'PUBLIC_URL|publicURL'` nic nenajde mimo tento plán a archiv. Kdo má proměnnou nastavenou, tomu server běží dál a ignoruje ji.
   - Hlavičky `X-Forwarded-*` s tím nesouvisejí a zůstávají, instalátor z nich dál pozná vlastní adresu.
2. **Název zařízení**: místo `phone` a `laptop` všude `device-name`.
   - V návodech kurzívou. Blok kódu ohraničený ``` kurzívu neumí, proto `<pre><code>… <i>device-name</i></code></pre>`. Bez lomených závorek: zkopírovaný příkaz by jinak shell pochopil jako přesměrování. Pod prvním výskytem věta „Replace *device-name* with a name of your choice.“
   - Soubory: `deploy/README.md` (create, revoke, delete), `android/README.md`, `desktop/README.md`, `desktop/gnome/README.md`, `desktop/cinnamon/README.md`, `windows/README.md` (instalace i odinstalace). V prostém textu, tedy v komentáři `deploy/docker-compose.yml` a v nápovědě příkazu `checkthat`, `<device-name>`.
   - Ukázky výstupu (`checkthat status`, `token list`) a testy smějí mít vymyšlené názvy.
   - Nápověda ve widgetech (`token_help`) a hlášení instalátoru už obecný název mají, nemění se.
3. **Aplikace, průvodce krok 3** podle [design/android/nazev-zarizeni.html](design/android/nazev-zarizeni.html): `TOKEN_COMMAND` v `SetupScreen.kt` končí `device-name`, v příkazu i v textu kurzívou (čtečka obrazovky ho čte normálně). Kopírování vloží prostý text `… token create device-name`, který je platný i bez úpravy.
   - `tokenNote` rozdělit na dva odstavce: „Replace device-name with a name of your choice. The token is shown only once.“ a „The command applies to Docker and the default container name; adjust it otherwise.“ Ve všech 34 jazycích, `device-name` se nepřekládá. Potom `node shared/i18n/generate.mjs`.
   - Příkaz se nesmí oříznout ani v `de`, `el`, `fi` a s velkým písmem.
4. Rozhodnutí obou bodů zapsat do `rozhodnuti.md`, upravit `architektura.md`, pokud se jich týká.

Ověřit: testy serveru (výstup `token create`), snímky kroku 3 v `cs,en,de,fi,el`, vykreslení kurzívy v náhledu PR na GitHubu.

### AK · Hlavní stránka repa

Cíl: stránka na úrovni nejlepších repozitářů. Sdělení: **lehký software s respektem k hardwaru a soukromí**, bez WebView. Schválený vzhled: [design/repo/hlavni-stranka.html](design/repo/hlavni-stranka.html), přesný text: [design/repo/README-navrh.md](design/repo/README-navrh.md), obrázek pro sdílení: [design/repo/nahled-odkazu.html](design/repo/nahled-odkazu.html). Návrhy ukazují dnešní snímky, ve výsledku budou nové podle bodu 2.

**Barvy projektu** (rozhodnuto): lahvová zelená `#0f4a3c` jako plocha a oranžová `#ff8250` jako doplněk, na zelené bílý text; na oranžové ploše jen tmavý text, bílý na ní není čitelný. Používají se jen navenek: README, obrázky, odznaky, ikona v obchodě. Aplikace a widgety dál berou barvy z tapety a ze systému.

**Logo není schválené.** Kotouč s vyříznutými ručičkami v návrzích je pracovní. Před začátkem etapy se zeptat uživatele, jestli platí; když ne, použít tvar dnešní ikony v barvách projektu. Ikona v zařízeních se v této etapě nemění.

1. **README.md** přepsat podle schváleného textu. První osoba v Acknowledgements je záměr autora, neměnit. Všechny odkazy a kotvy musí fungovat. Každé tvrzení ověřit proti kódu, co neplatí, opravit a uvést v PR. Ukázku `docker-compose.yml` spustit přesně tak, jak je na stránce; nesmí odporovat souboru `deploy/docker-compose.yml`.
2. **Snímky jednotné**: všechny **tmavé**, anglicky, se stejnými vymyšlenými úkoly, stejným pořadím skupin a stejným datem, ve stejném poměru stran a dvojnásobném rozlišení, bez okolí widgetu (panel GNOME, tapeta, černé okraje) a s průhlednými rohy.
   - Snímky vznikají v testech: Android (Roborazzi), Plasma, GNOME, Cinnamon a Windows (CI). Dnes má každý test jiný motiv i data. Připravit jednu sdílenou sadu dat a zvláštní snímek pro README, ať se kvůli němu nemění ostatní testy.
   - Windows tmavý snímek nemá vůbec: v úloze CI před spuštěním přepnout `AppsUseLightTheme` na 0. Snímky se nesmějí přebarvovat dodatečně.
   - Snímky pro README mají zvýraznění v oranžové projektu: Android přes ukázkovou paletu v testu (text na oranžové tmavý, tak jak ho dává Material You), widgety přes barvu zvýraznění daného prostředí, kde to jde.
   - Nahradit `docs/screenshots/` a zkontrolovat, co na ně odkazuje v podsložkách.
3. **Složený obrázek a ikona**: `docs/images/showcase.png` (1688 × 900: uprostřed telefon, vlevo Plasma, vpravo Windows, pozadí `#0f4a3c`, za telefonem velký oranžový znak), `docs/images/social.png` (1280 × 640, do 1 MB) a `docs/images/icon.png`. Vykreslit z HTML návrhů malým skriptem uloženým u nich, aby šly po změně vzhledu vytvořit znovu. Žádná nová závislost projektu.
4. **Paměť změřit, ne odhadnout.** Čísla na stránce musí mít zdroj:
   - GNOME a Cinnamon (chybí): rozdíl PSS (paměť procesu včetně poměrné části sdílené) procesu `gnome-shell` / `cinnamon` bez widgetu a s ním, po ustálení, medián aspoň z pěti měření se stejnými daty. Stejně ověřit Plasmu.
   - Windows: vlastní paměť procesu (CI ji už vypisuje, 57–58 MB). Server: `docker stats` v klidu a po zátěži.
   - Hodnoty zaokrouhlit nahoru, postup popsat v `architektura.md`. Kdyby GNOME nebo Cinnamon vyšly vysoko, napsat skutečnost a v PR na to upozornit. Neuvádět srovnání s jinými programy.
5. **Stejné sdělení i jinde**: `fastlane/…/full_description.txt` a `short_description.txt` (limit 80 znaků), úvody návodů v podsložkách. U požadavků všude „or newer“. V `android/README.md` je hlavní způsob instalace stažení APK z posledního vydání; Obtainium jen jedna věta s odkazem jako možnost pro automatické aktualizace, bez postupu.
6. **Soubory pro komunitu** (anglicky, stručně, formálně):
   - `SECURITY.md`: podporovaná je poslední verze, hlášení přes GitHub → Security → Report a vulnerability, neuvádět osobní e-mail.
   - `.github/ISSUE_TEMPLATE/`: hlášení chyby (verze, část, prostředí, postup, očekávaný a skutečný stav, upozornění nevkládat tokeny a osobní data) a návrh funkce s odkazem na rozsah projektu; `config.yml`.
   - `.github/pull_request_template.md`: co a proč, jak ověřeno, dotčené části, texty podle CONTRIBUTING.
   - Do `CONTRIBUTING.md` pravidlo: názvy PR anglicky, protože se z nich skládají poznámky k verzím.
7. **Staré větve**: vypsat vzdálené větve se zavřeným PR a předložit uživateli seznam. Smazat **až po jeho výslovném souhlasu**. Větev bez PR nebo se změnami, které nejsou v `main`, uvést zvlášť a nemazat.
8. **Co nastaví uživatel na GitHubu** (připravit mu přesné texty do popisu PR):
   - About → Description: „Lightweight, self-hosted tasks, calendar and countdowns for one person. Android app and native widgets for KDE Plasma, GNOME, Cinnamon and Windows. No WebView, no telemetry.“
   - About → Topics doplnit: `gnome-shell-extension`, `cinnamon-desklet`, `winui3`, `windows`, `lightweight`, `privacy` (celkem nejvýš 20).
   - Settings → General: Social preview (`docs/images/social.png`), vypnout Wiki a Projects, zapnout Automatically delete head branches.
   - Settings → Security: zapnout Private vulnerability reporting (dnes vypnuté, `SECURITY.md` na něj odkazuje).

Ověřit: náhled README na větvi ve světlém i tmavém motivu GitHubu a na telefonu, diagram Mermaid, odznaky, kotvy, odkazy. Po dokončení smazat `docs/design/repo/README-navrh.md` (platí skutečné README).

## Menší věci

- [ ] F-Droid: po přijetí receptu (`docs/fdroid/cz.checkthat.yml`) do fdroiddata doplnit odkaz na F-Droid do README a `android/README.md` vedle Obtainia; v receptu případně `commit:` na celý hash.
- [ ] Windows: ikona v oznamovací oblasti s počtem (zatím jen Nastavení → Ukončit).
- [ ] GNOME: případně zveřejnit na extensions.gnome.org; vyzkoušet na GNOME 47+.
- [ ] Okamžité změny (SSE) místo synchronizace každou minutu, jen pokud by minuta vadila.

## Mosty ke smazání

Kód, který převádí starší instalace a data, a kdy ho jde smazat (viz [rozhodnuti.md](rozhodnuti.md)):

- `android/…/widget/Widgets.kt`: `looksFrom` a její použití ve `Widgets.looks` – odvodí jednotný vzhled z widgetů nastavených před verzí 0.18. Smazat, až všechny telefony jednou spustí 0.18; pak stačí výchozí hodnota „jednotný“.

- `desktop/packaging/checkthat-setup`: `was_in_the_corner`, `move_from_the_corner` a soubor `from-corner` (i v `checkthat-update`) – přesun widgetu Plasmy z rohu obrazovky na plochu. Smazat, až všechny počítače jednou aktualizují z 0.18 nebo starší.

- `showBackground` / `show-background` / `show_background`: `desktop/plasmoid/contents/config/main.xml` a `main.qml`, `desktop/gnome/extension.js` a schéma, `desktop/cinnamon/desklet.js` a `settings-schema.json`, `windows/CheckThat.Core/Settings.cs` (`Hidden`), `windows/packaging/install.ps1`, seznam v `checkthat-setup` – vypnuté podkladové kalendáře se převedou na „Nezobrazovat“ v obou záložkách. Smazat, až všechny počítače jednou aktualizují z 0.18 nebo starší.

Dočasná obejití:

- `android/build.gradle.kts`: R8 připnuté na 9.6.1. Odebrat, až AGP přinese R8 9.6 nebo novější (dokud je připnuté, nové AGP s ním dostane starší R8, než by mělo).
