# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · Android: sdílení do CheckThatu · zkratka pro rychlé přidání (všechny desktopy) · Plasma: políčko a datum na střed řádku · Android: Material You všude · widget Týden s pruhy přes víc dní · server a desktopy: barva z palety a pořadí podkladových kalendářů · Android: barva podkladového kalendáře podle tapety · Android: výběr, mazání a řazení podkladových kalendářů · Android: jedno odsazení a zakulacení · Android: kulatá dlaždice synchronizace · Android: plynulé přechody v celé aplikaci · formální texty ve všech jazycích · stejné záhlaví hlavních stránek · Nastavení a průvodce prvním spuštěním · jednotný vzhled widgetů · Plasma: obyčejný widget na ploše místo karty v rohu · pravidla formuláře, vrácení a měsíce společná s aplikací · widgety na počítači: celý formulář, opakování, vrácení a Nastavení uvnitř · widgety na počítači: záložka Kalendář · widgety na počítači: správa podkladových kalendářů, 16 pevných barev · viditelnost úkolů a podkladových kalendářů všude · Android: přejíždění mezi stránkami · návody ověřené proti aplikaci, stejná osnova pro čtyři widgety · obecný název zařízení v příkazech · logo v aplikaci a widgetech, nová animace synchronizace · animace widgetů na počítači · hlavní stránka repa, její obrázky a jejich obnova před vydáním · Android: pohyb a vibrace (etapa AN). Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Každá etapa = jedna větev a jeden PR.

**Slučování**: další etapa začíná až po sloučení předchozí, vždy z aktuálního `main`. PR předat ke sloučení, až projde CI, větev nemá konflikty a popis uvádí, co je ověřené a co ne. Slučuje a vydává uživatel.

Pořadí AO, AS, AP, AQ, AR: widgety převezmou pohyb, který je v aplikaci hotový a v telefonu doladěný (AN, `logic/Ticking.kt`). **Novou verzi vydat až po AO, AS a AP**, aby se aplikace a widgety nechovaly rozdílně. AQ na vibracích nezávisí, ale upravuje stejný panel dne jako AO, proto až po ní.

**Jednotnost pohybu** (AN, AO i AP): stejný význam má všude stejný pohyb, tvar i časy; společné hodnoty jsou na jednom místě a hlídají je sdílené případy. Dokončení = fajfka perem, rána, kruh, odjezd doprava. Smazání = vyblednutí a zavření mezery, bez rány a kruhu, aby nešlo zaměnit s dokončením. Zaškrtnutí ve výběru (mazání podkladových kalendářů) není dokončení: krátké, bez rány a čekání, ale fajfka má stejný tvar a políčko stejné zaoblení. V PR vypsat všechna místa, kde se fajfka kreslí, a jak se chovají.

### AO · Stejné odškrtnutí ve widgetech na počítači

Plasma, GNOME, Cinnamon a Windows převezmou pohyb odškrtnutí z etapy AN (pero, zalití, kruh s paprsky, přeškrtnutí názvu), samozřejmě bez vibrací. Převezmou i **čekání 5 s s kruhem kolem políčka** a společný odjezd, ale jen v Úkolech. V otevřeném dni v Kalendáři hotové zůstává jako historie, stejně jako v aplikaci (AN): fajfka, rána a zešednutí bez časovače a odjezdu, vrátit jde kdykoliv.

- Nahrazuje dnešní zmizení po 400 ms a lištu „Vrátit zpět“ po odškrtnutí (přepsat i v `rozhodnuti.md`). Vrací se klepnutím na políčko přímo na řádku. Lišta zůstává jen pro smazání, kde řádek už není.
- U opakovaného úkolu lišta ukazovala další termín: napsat ho na čekající řádek místo data (stávající text `undo_next`).
- Odjezd počká, dokud je ukazatel myši nad čekajícím řádkem nebo na něm stojí výběr z klávesnice.
- Synchronizace během čekání řádek neodstraní ani neposune. Pravidlo, kdy jde vrátit, zůstává (podle obsahu, ne času).
- Délka 5 s je jedna společná konstanta v `logic.js`, Kotlinu a C#. Časovač běží jen při čekání, v klidu žádný.

Tvar v čase přidat do `logic.js` vedle `logoFrame`, shodně v C# a Kotlinu, hlídat ve sdílených případech. Barvy z prostředí, v klidu žádné překreslování, paměť nejvýš o 1 MB navíc proti stavu před etapou (změřit stejně jako v předchozí etapě animací). Widgety na telefonu řeší AP.

### AS · Jednotný vysouvací panel ve widgetech na počítači

Cíl: vše, co se ve widgetu otevírá nad obsahem, je **jeden a tentýž panel**, který vyjíždí zdola a **nikdy nepřesáhne kartu widgetu**. Platí shodně pro Plasmu, GNOME, Cinnamon a Windows i pro všechny tři záložky. Interaktivní návrh: [design/desktop/vysouvaci-panel.html](design/desktop/vysouvaci-panel.html) („Zpomalit pohyb“ ukáže průběh).

**Dnešní stav**
- Plasma: panel dne (`DayPanel.qml`, `daySheet`) se posouvá celý přes `y` a nic ho neořezává, při vyjetí i zajetí je proto vidět na ploše pod widgetem (nahlášeno uživatelem). Úkol, událost a odpočet se otevírají jinak, jako okno přes widget (`FittingPopup`).
- GNOME a Cinnamon: den i formuláře přijíždějí ze strany jako podstránky (`slide`).
- Windows: den vyjíždí zdola, úkol, událost a odpočet jsou systémové `ContentDialog`.

1. **Pohyb**
   - Spodní hrana panelu stojí po celou dobu na spodní hraně karty, pohybuje se jen horní. Obsah je připnutý k horní hraně a odkrývá se s ní. Zajíždí stejnou cestou zpět.
   - Nic se nesmí vykreslit mimo kartu, ani na jediném snímku, ani v zaoblených rozích. Pouhé `clip: true` v Plasmě ořezává do obdélníku, rohy by přečnívaly; panel má proto vlastní zaoblení dolních rohů stejné jako karta. Bez vykreslování přes mezipaměť (`layer`), stačí měnit výšku.
   - Časy a křivka jsou společné (`Look.appear` a `Look.vanish`, `Motion`). Zavření uprostřed otevírání plynule pokračuje z místa, kde panel je. S vypnutými animacemi se ukáže hned.
2. **Co je v panelu**: nový úkol a úprava úkolu, opakování, detail události, nový odpočet a úprava odpočtu, den v kalendáři. Všude stejné záhlaví (název, ×), okraje, zaoblení a umístění tlačítek dole. Nastavení, Viditelnost a správa podkladových kalendářů zůstávají celými stránkami se šipkou zpět.
3. **Výška** podle obsahu, nejvýš 94 % karty. **V malém widgetu se každý panel otevře až úplně nahoru přes celou kartu**, i když má málo obsahu (přání uživatele); malý je widget s kartou nižší než zhruba 420 px, hranice je jedna společná konstanta odvozená z písma. Při změně velikosti s otevřeným panelem se výška plynule přizpůsobí.
   **Texty nikde nepřetékají**: tlačítka dole jsou vedle sebe, a když se jejich celé texty nevejdou, skládají se pod sebe na celou šířku. Text tlačítka se nezkracuje ani nezmenšuje. Ověřit „Skrýt kalendář“ a „Vytvořit jako úkol“ v nejmenší šířce ve všech 34 jazycích.
   Co se nevejde na výšku, se posouvá uvnitř, záhlaví a tlačítka stojí. Změna obsahu (rozbalení data, opakování) mění výšku plynule. Musí fungovat i v nejmenším widgetu; výběr data a času se proto otevírá uvnitř panelu, ne jako další okno.
4. **Vrstvení**: z otevřeného dne se formulář i událost vysunou jako další panel přes něj, po zavření je den na svém místě i s pozicí seznamu a rozepsaným textem. Opakování vymění obsah formuláře, zpět ho vrátí beze ztráty.
5. **Zavření**: ×, Esc (jen horní panel), klepnutí nad panel. Je-li ve formuláři neuložená změna, klepnutí nad panel ho nezavře. Obsah pod formulářem je ztmavený a neaktivní. Den v kalendáři se zatím chová jako dnes, podle aplikace ho upraví AQ. Po zavření se výběr z klávesnice vrátí na řádek, ze kterého se panel otevřel.
6. **Jedna komponenta** pro každé prostředí, použitá všude (Plasma např. `Sheet.qml`, GNOME a Cinnamon ve společných modulech, Windows vlastní prvek místo `ContentDialog`). `FittingPopup` a nepoužité cesty odstranit. V panelu Plasmy a v nabídce GNOME platí totéž, panel nesmí měnit velikost okna ani nabídky trhaně. Okno zkratky (Meta+Ctrl+T) použije stejný formulář, samo se na něj plynule zvětší. Systémové okno pro výběr souboru .ics zůstává.
7. **Název záložky Agenda**: první záložka widgetů na počítači se jmenuje **Agenda**, ne Úkoly, ve všech 34 jazycích stejně jako v aplikaci (`agenda`). Totéž v Nastavení → Viditelnost („Záložka Agenda“), v návodech, README a architektuře. Uložená hodnota `tasks` se nemění. Slovo „úkol“ u jednotlivých položek („Přidat úkol…“, volba rozsahu Úkoly) zůstává.

Ověřit ve skutečné Plasmě záznamem obrazovky po snímcích: pod widgetem ani vedle něj se při otevření a zavření nic neobjeví, na ploše i v panelu, s průhlednou kartou, v nejmenší i velké velikosti. Totéž v GNOME, Cinnamonu a Windows, nebo výslovně uvést, co zůstalo neověřené. Do PR tabulka „co se otevírá × widget“. Paměť nejvýš o 1 MB navíc. Do `rozhodnuti.md` zapsat jednotný panel a upravit řádek o vysouvání úprav v Cinnamonu a GNOME.

### AP · Plynulý pohyb ve widgetech na telefonu

Dnes se po klepnutí na logo ve widgetu jen vymění pootočené logo a fajfka, bez pohybu (záznam od uživatele, S25, verze 0.20.0). Cíl: stejná synchronizace a stejné odškrtnutí jako v aplikaci, plynule.

**Jak**: widget kreslí launcher, ale umí sám přehrát `AnimatedVectorDrawable` nastavený jako `indeterminateDrawable` prvku `ProgressBar`. Ten je v `RemoteViews` povolený a animaci sám spustí (ověřeno ve zdrojích AOSP, `ProgressBar.startAnimation` a `drawTrack`). Běží celá v launcheru plnou snímkovou frekvencí, bez posílání snímků z aplikace. Barva přes `setIndeterminateTintList` (Android 12+, naše minimum). Do Glance vložit přes `AndroidRemoteViews`. Nepřidávat knihovnu a neposílat bitmapy po snímcích.

1. **Nejdřív prototyp**: jen logo ve widgetu Agenda, ladicí sestavení pro uživatele. Launcher Samsungu se může chovat jinak než AOSP a v CI to ověřit nejde. Pokračovat až po jeho potvrzení. Když by se animace nespouštěla, zkusit `ViewFlipper` s `autoStart` a řadou obrázků; když neuspěje ani ten, zastavit a napsat to uživateli.
2. **Synchronizace** (Agenda, Týden): po klepnutí rozjezd a točení, po odpovědi rána s fajfkou a návrat do loga, bez spojení dobrzdění, zešednutí a přeškrtnutí. Tvar a časy z `logoFrame`; animace generovat skriptem, nekreslit ručně. Obě ručičky se smějí točit společně, protože jsou ve tvaru vyříznuté. Každý stav je vlastní rozvržení, aby se animace při změně stavu spustila od začátku.
   - Nová data a konec synchronizace poslat jednou aktualizací. Jiná aktualizace widgetu během točení ho nesmí restartovat.
   - Točení má konečný počet opakování (asi 60 s) a pak klidné logo: kdyby systém aplikaci ukončil, widget se nesmí točit navždy.
3. **Odškrtnutí** (Agenda): fajfka perem, rána, zešednutí a ubývající kruh jako jedna animace. Řádek po doběhnutí zmizí; odjezd doprava jen když ho launcher zvládne, jinak bez pohybu. Čekání sjednotit na 5 s (dnes 8), vrácení klepnutím zůstává. Další odškrtnutí prodlouží čekání všem jako v aplikaci; u starších řádků se obnoví jen kruh, ne rána.
   - Řádky seznamu launcher při posouvání skládá znovu: rána se nesmí přehrát podruhé. Raději klidný zešednutý stav bez kruhu.
   - Řádek se odstraní i po ukončení aplikace systémem (záloha přes WorkManager jako dnes, smí se o chvíli opozdit).
4. **Bez vibrací**: Android vibrace z aplikace na pozadí zahazuje (`IGNORED_BACKGROUND`), neobcházet jiným druhem vibrace.
5. S vypnutými animacemi v systému se ukáže rovnou výsledný stav. Náhled ve výběru widgetů zůstává klidný.
6. V `rozhodnuti.md` nahradit řádek „Widgety na telefonu jen střídají obrázky loga“ a zapsat, co z toho launcher zvládl.

Ověřit: testy tvarů proti `logoFrame`, snímky Roborazzi klidných stavů, velikost APK před a po. Plynulost, spotřebu a chování při posouvání posoudí uživatel na telefonu, v PR uvést jako neověřené.

### AQ · Widgety na počítači: kalendář se posouvá jako v aplikaci

Cíl: záložka Kalendář v Plasmě, GNOME, Cinnamonu a Windows se **plynule posouvá po týdnech** a chová se stejně jako Kalendář v aplikaci. Listování po celých měsících se ruší. Interaktivní návrh: [design/desktop/kalendar-posouvani.html](design/desktop/kalendar-posouvani.html) (schválený uživatelem; chování, rozvržení i zakulacení brát z něj, písmo, barvy a ovládací prvky zůstávají z prostředí). Předloha: `ui/CalendarScreen.kt`. Panel dne stojí na společném panelu z AS. Nejdřív dokončit v Plasmě a dát uživateli vyzkoušet, pak převést jinam.

1. **Posouvání**
   - Jeden souvislý pás týdnů, 53 týdnů zpět i dopředu (jako `WEEKS_AROUND`). Otevře se s dnešním týdnem nahoře.
   - Touchpad a dotyk: obsah plynule sleduje pohyb se setrvačností a dosedne na začátek týdne. Kolečko myši: jeden zub je jeden týden, animovaně; rychlé otáčení se sčítá a pohyb se neseká ani nevrací. Myši s jemným kolečkem se chovají jako touchpad.
   - ‹ ›, Page Up a Page Down plynule dojedou na týden, kterým začíná předchozí nebo další měsíc. Název měsíce, klepnutí na už otevřenou záložku Kalendář a Home vrátí na dnešní týden; zdaleka se většina cesty přeskočí (jako `glideTo`).
   - Šipky chodí po dnech a týdnech, pohled se posune jen o tolik, aby byl den vidět. Enter den otevře.
   - Posun na konci pásu nesmí přejít na jiný prvek ani na plochu. S vypnutými animacemi se pohled přesune hned.
2. **Týden** jako v aplikaci
   - Název měsíce nahoře je podle čtvrtka horního týdne, přepne se v polovině týdne a prolne se. Dny ostatních měsíců jsou tlumené a barva se mění plynule.
   - Nad prvním dnem je zkratka měsíce a nad týdnem s prvním dnem výraznější čára. Pod pondělím je číslo týdne (`weekNumber`, ISO). Texty převzít ze `shared/i18n`, nepřidávat kopie.
   - Nejvýš tři řádky názvů a „+N“ podle `fitWeek`, proběhlé a hotové vybledlé.
   - Týdny mají stejnou výšku a v klidu je vidět jen celý počet týdnů. Výška se odvodí z místa (v návrhu zhruba 106 px na týden s názvy), při změně velikosti widgetu zůstane nahoře stejný týden. GNOME a Cinnamon mají pevnou výšku, widget při posouvání nemění velikost.
   - Malý widget má dál tečky, bez čísel týdnů a zkratek. Rozhoduje skutečné místo.
   - **Zakulacení podle návrhu je schválené a závazné** („takto to je perfektní“), stejné ve všech čtyřech widgetech: pruhy a „+N“ 4 px, zvýraznění dne pod myší 7 px, dnešek a otevřený den jako plný kruh, pole „Přidat na…“ 9 px, horní rohy panelu dne 14 px jako karta. Pruh, který pokračuje z minulého nebo do dalšího týdne, má na té straně rovný okraj až ke kraji. Hodnoty držet na jednom místě (`look.js` a obdoby), ne jako kopie. Zaoblení samotné karty zůstává podle prostředí.
3. **Otevřený den** jako v aplikaci
   - Panel kalendář nad sebou neztmaví a neblokuje: dá se dál posouvat a klepnutí na jiný den jen plynule vymění obsah panelu. Opakované klepnutí na stejný den, ×, Esc nebo stažení panelu dolů ho zavře.
   - Otevřený den je v kalendáři označený kroužkem. Kdyby ho panel zakryl, jeho týden vyjede nahoru.
   - Hotové zůstává na svém místě podle času jako v aplikaci, ne na konci (`dayRows`), takže se po odškrtnutí nic neposune.
   - Pole „Přidat na…“, formulář i detail události zůstávají. Rozepsaný text v poli se při přepnutí dne neztratí.
4. **Pravidla a výkon**
   - Výpočty (pořadí týdnů, měsíc podle horního týdne, cíl skoku na měsíc) jen v `logic.js` a shodně v C#, se sdílenými případy. `monthWeeks` odstranit, pokud ho nic jiného nepoužívá.
   - Vytvářet jen týdny na obrazovce a několik kolem ní (Plasma `ListView`, Windows virtualizace; v GNOME a Cinnamonu řádky recyklovat), nikdy všech 107. Při posouvání nic nepočítat znovu, pokud se data nezměnila. V klidu žádné překreslování.
   - Změřit `desktop/tests/memory.py` a `windows/memory.ps1` před a po, nejvýš o 1 MB navíc.
   - Příchozí synchronizace ani půlnoc nesmí posunout pohled.
5. **Dokumentace**: v `rozhodnuti.md` nahradit řádek „Kalendář ve widgetech ukazuje celý měsíc, ne plynulé týdny“ a větu o kolečku, upravit `architektura.md`, návody čtyř widgetů, README a kalendář v `design/desktop/widgety.html`. Výběr data ve formuláři (`MonthGrid`) zůstává po měsících.

Ověřit: kolečko, touchpad i klávesnice ve skutečné Plasmě, přechod přes Nový rok a týden 53, změna velikosti při posunutém pohledu, otevření dne dole na obrazovce, `de`, `el` a `fi`. Do PR tabulka „chování × widget“ a co zůstalo neověřené.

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
