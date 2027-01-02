# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · Android: sdílení do CheckThatu · zkratka pro rychlé přidání (všechny desktopy) · Plasma: políčko a datum na střed řádku · Android: Material You všude · widget Týden s pruhy přes víc dní · server a desktopy: barva z palety a pořadí podkladových kalendářů · Android: barva podkladového kalendáře podle tapety · Android: výběr, mazání a řazení podkladových kalendářů · Android: jedno odsazení a zakulacení · Android: kulatá dlaždice synchronizace · Android: plynulé přechody v celé aplikaci · formální texty ve všech jazycích · stejné záhlaví hlavních stránek · Nastavení a průvodce prvním spuštěním · jednotný vzhled widgetů · Plasma: obyčejný widget na ploše místo karty v rohu · pravidla formuláře, vrácení a měsíce společná s aplikací · widgety na počítači: celý formulář, opakování, vrácení a Nastavení uvnitř · widgety na počítači: záložka Kalendář · widgety na počítači: správa podkladových kalendářů, 16 pevných barev · viditelnost úkolů a podkladových kalendářů všude · Android: přejíždění mezi stránkami · návody ověřené proti aplikaci, stejná osnova pro čtyři widgety · obecný název zařízení v příkazech · logo v aplikaci a widgetech, nová animace synchronizace · animace widgetů na počítači · hlavní stránka repa, její obrázky a jejich obnova před vydáním · Android: pohyb a vibrace (etapa AN) · widgety na počítači: stejné odškrtnutí (etapa AO) · widgety na počítači: jednotný vysouvací panel, záložka Agenda (etapa AS) · widgety na telefonu: plynulá synchronizace a odškrtnutí (etapa AP) · widgety na počítači: kalendář se posouvá po týdnech (etapa AQ). Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Každá etapa = jedna větev a jeden PR.

**Slučování**: další etapa začíná až po sloučení předchozí, vždy z aktuálního `main`. PR předat ke sloučení, až projde CI, větev nemá konflikty a popis uvádí, co je ověřené a co ne. Slučuje a vydává uživatel.

Zbývá AR. **Nová verze může vyjít už teď**: aplikace i widgety se po AQ chovají shodně.

**Jednotnost pohybu** (AN, AO a AP): stejný význam má všude stejný pohyb, tvar i časy; společné hodnoty jsou na jednom místě a hlídají je sdílené případy. Dokončení = fajfka perem, rána, kruh, odjezd doprava. Smazání = vyblednutí a zavření mezery, bez rány a kruhu, aby nešlo zaměnit s dokončením. Zaškrtnutí ve výběru (mazání podkladových kalendářů) není dokončení: krátké, bez rány a čekání, ale fajfka má stejný tvar a políčko stejné zaoblení. V PR vypsat všechna místa, kde se fajfka kreslí, a jak se chovají.

### AR · Odpočty v agendě a kalendářích, výběr symbolu

Cíl: odpočty jsou vidět i mezi úkoly a v kalendáři, všude zlaté a se symbolem, který si uživatel zvolí. Schválený návrh (interaktivní): [design/odpocty-v-agende.html](design/odpocty-v-agende.html). Platí shodně pro aplikaci, widgety na telefonu i Plasmu, GNOME, Cinnamon a Windows.

1. **Agenda** (aplikace, widget Agenda, záložka Agenda na počítači)
   - Řádek: vlevo **zlatý proužek** stejného tvaru jako u podkladových kalendářů, název, pod ním „24. narozeniny“, „5. výročí“ nebo „každý rok“, vpravo **zlatý symbol** na místě času. Kde nadpis skupiny neurčuje den (Příštích 7 dní a Později na počítači), začíná druhý řádek datem jako na stránce Odpočty. Widget na telefonu má jen název (`widgetName`).
   - Ve svém dni stojí před úkoly i událostmi. Zobrazuje se nejbližší výskyt, po svém dni zmizí a nikdy není prošlý.
   - Neodškrtává se, nejde vybrat k hromadné změně ani přetáhnout a nepočítá se do počtů. Klepnutí otevře úpravu odpočtu, stejnou jako na stránce Odpočty.
   - **Bez data** se přesune hned za nejbližších 7 dní (před Později, v aplikaci před první pozdější den), jinak by ji odpočty z celého roku odsunuly na konec. Platí všude stejně a i bez odpočtů.
2. **Kalendář** (aplikace, widget Týden, záložka Kalendář)
   - Zlatý pruh se symbolem a názvem, tmavý text. Řadí se za vlastní úkoly a před podkladové kalendáře; v „+N“ se počítá jako vlastní položka.
   - Opakuje se každý rok v celém rozsahu kalendáře, u známého roku ne před ním. 29. února jako dnes (`inYear`). Proběhlé je vybledlé.
   - V otevřeném dni stejný řádek jako v agendě, nahoře. V malém widgetu s tečkami má odpočet zlatý kosočtverec, symbol by nebyl čitelný.
3. **Symbol**
   - Ve formuláři odpočtu (telefon i widgety na počítači ve společném panelu z AS, nový i úprava) je pod datem řádek Symbol s názvem zvoleného a mřížka 6 × 4. Výběr má popisky pro čtečky a na počítači jde ovládat šipkami.
   - 24 symbolů, vždy **plné**: `cake, gift, balloon, champagne, confetti, star, heart, baby, flower-tulip, tree-evergreen, snowflake, egg, graduation-cap, book-open, briefcase, house, trophy, flag, airplane-tilt, island, train, music-notes, ticket, paw-print`. Pocházejí z Phosphor Icons 2.1.1 (`fill`, licence MIT): text licence přiložit a uvést v README. České názvy jsou v návrhu, doplnit je do `shared/i18n`.
   - Jeden zdroj pro všechny platformy (`shared/`), z něj generátor vytvoří vektory pro Android, symbolické SVG pro Plasmu, GNOME a Cinnamon a tvary pro Windows; `--check` v testech jako u textů.
   - Výchozí je `cake` pro narozeniny a `confetti` pro ostatní. Dokud uživatel symbol nezvolí sám, mění se s přepínačem Narozeniny. Přepínač dál určuje jen text.
   - Symbol nahradí dnešní dort a hvězdici všude: stránka Odpočty, widget Odpočty, seznam na počítači, připomínka. Ikona stránky Odpočty ve spodní liště zůstává.
4. **Data a synchronizace**
   - Nové nepovinné pole `icon` v `countdowns` (server: sloupec, migrace, kontrola délky a tvaru, ne výčet; `shared/sync.md`). Prázdné znamená výchozí podle druhu, neznámý symbol se zobrazí také jako výchozí, ale hodnota se zachová.
   - **Starší aplikace pole neposílá**: když chybí, server ponechá uloženou hodnotu. Smazat ji jde jen výslovně prázdnou hodnotou. Ověřit testem: starý klient upraví název, symbol zůstane.
   - Starší server pole zahodí, po odeslání by se symbol vrátil na výchozí. Výběr proto nabízet, jen když server pole umí, jinak krátké vysvětlení, že je potřeba aktualizace serveru.
   - Místní kopie na počítači i telefonu po aktualizaci jednou stáhnout znovu, záloha a obnova musí pole přenést.
5. **Barva**: odpočty jsou **zlaté všude**, i narozeniny na stránce Odpočty. Je to pevná barva, ne z tapety: na telefonu by jinak podle tapety zlatá být nemusela a neshodovala by se s počítačem. Proužek, symbol, číslo a pruh `#F2DC7E`, text na něm `#2A2408`, podklad kolečka na stránce Odpočty `#51461A`; na světlém pozadí proužek, symbol a číslo tmavší `#7A6210`. Hodnoty na jednom místě pro každou platformu. Novému podkladovému kalendáři se podobná `#C9A43A` nepřiděluje automaticky, ručně zvolit jde. V `rozhodnuti.md` upravit řádek o barvách z palety systému.
6. **Viditelnost**: u každého místa, kde se nastavují úkoly a podkladové kalendáře, přibude **Odpočty**: Nezobrazovat · Dnes a zítra · Dnes, zítra a 7 dní · Dnes a 30 dní · Všechny, **výchozí Všechny** i pro stávající instalace. Řádek je i u kalendářů, kde jinak úkoly nastavit nejde. Stránky a widgetu Odpočty se netýká.

Pravidla (výskyty, řazení, výchozí symbol, Bez data) do `logic.js`, C# a Kotlinu se sdílenými případy. Ověřit: 29. únor, přelom roku, odpočet dnes, víc odpočtů v jednom dni, rok bez věku, prázdná agenda jen s odpočty, kontrast ve světlém i tmavém vzhledu, `de`, `el` a `fi`. Do PR tabulka „funkce × místo“ a co zůstalo neověřené. Snímky a data v `shared/showcase.json` doplnit o odpočet v agendě.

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
