# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · Android: sdílení do CheckThatu · zkratka pro rychlé přidání (všechny desktopy) · Plasma: políčko a datum na střed řádku · Android: Material You všude · widget Týden s pruhy přes víc dní · server a desktopy: barva z palety a pořadí podkladových kalendářů · Android: barva podkladového kalendáře podle tapety · Android: výběr, mazání a řazení podkladových kalendářů · Android: jedno odsazení a zakulacení · Android: kulatá dlaždice synchronizace · Android: plynulé přechody v celé aplikaci · formální texty ve všech jazycích · stejné záhlaví hlavních stránek · Nastavení a průvodce prvním spuštěním · jednotný vzhled widgetů. Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Každá etapa = jedna větev a jeden PR.

### AA · Plasma: obyčejný widget na ploše místo karty v rohu

Cíl: widget se v Plasmě chová přesně jako ostatní widgety. Dá se umístit do mřížky, roztahovat, odebrat i přenést na jinou plochu a obsah se velikosti přizpůsobí. **Vzhled a funkce zůstávají stejné jako dnes**: vlastní zakulacená karta s nastavitelnou průhledností, seznam, odpočty, přidávání, dialogy, ikona v panelu. Ruší se jen okno mimo plochu. Zkoušet lokálně ve skutečné Plasmě na Fedoře, automatické testy mřížku a restart nepoznají.

1. **Odstranit režim v rohu úplně**, bez volby v nastavení: `CornerWindow.qml`, v `main.qml` vše kolem `inCorner`, `wantCorner`, `containmentMask` a `findContainer`, v `main.xml` `keepInCorner`, `cornerWidth` a `cornerHeight`, jejich řádky v `configGeneral.qml`, instalaci `layer-shell-qt` v `install.sh`, `layershell_stub.py` a testy rohu. Osiřelé texty (`in_corner`, `in_corner_text`, případně rozměry) smazat ve všech 34 jazycích, pokud je nepoužívá jiný widget.
2. **Velikost a mřížka**
   - Velikost určuje uživatel v režimu úprav. Karta vyplní celé přidělené místo, žádné vlastní odsazení od okraje.
   - Velikost i místo musí přežít restart Plasmy, odhlášení a aktualizaci widgetu. Pozor na `Layout.preferredWidth/Height` ve `FullView.qml` a `main.qml`: Plasma podle nich po restartu umí uloženou velikost zvětšit ([KDE 525564](https://bugs.kde.org/show_bug.cgi?id=525564)). Na ploše je proto nenastavovat, v panelu (popup) zůstanou.
   - Výchozí velikost při instalaci určuje dál `checkthat-setup`.
3. **Přizpůsobení obsahu** od nejmenší velikosti po celou výšku obrazovky:
   - Nejmenší rozměry ověřit a případně zmenšit, ale ne pod `switchWidth`/`switchHeight`, aby se karta na ploše nezměnila v ikonu.
   - Úzký widget: názvy se zkrátí třemi tečkami, datum zůstane celé, přepínač Úkoly / Odpočty, ⋯ i pole pro přidání se vejdou i v nejdelších jazycích (`de`, `el`, `fi`).
   - Nízký widget: seznam se posouvá, záhlaví a pole pro přidání zůstávají vidět.
   - Výběr data se nesmí ořezat ani v malém widgetu; když se nevejde dovnitř, otevřít ho jako vyskakovací okno.
   - Při roztahování nic neposkakuje.
4. **Myš a režim úprav**: podržení a pravé tlačítko patří Plasmě jako u ostatních widgetů, kliknutí do seznamu a do pole funguje bez předchozího označení widgetu.
5. **Zkratka pro přidání úkolu** (Meta+Ctrl+T) musí fungovat i s okny přes celou plochu. Widget na ploše se nad okna vytáhnout nedá, proto otevře malé okno jen s polem „Přidat úkol…“ (stejný `QuickAdd.qml`, vzhled jako okno úpravy úkolu) na aktivní obrazovce a s kurzorem v poli. Enter přidá a zavře, Esc zavře. V panelu dál otevírá popup.
6. **Po aktualizaci i při nové instalaci vpravo nahoře**: z dnešního neviditelného hostitele se stane obyčejný viditelný widget, který se sám ukáže zhruba v pravém horním rohu hlavní obrazovky, zarovnaný do mřížky, mimo panely, s rozměry dosavadní karty (`cornerWidth` × `cornerHeight`, jinak 380 × 660). Uživatel nemusí nic přesouvat.
   - Přesun proběhne **jen jednou**, při první aktualizaci z verze s rohem. Potom platí místo, kam widget dá uživatel, a další aktualizace ho nemění.
   - Kdo měl roh vypnutý (`keepInCorner=false`) nebo má widget jen v panelu, tomu se nic nepřesune.
   - Nejde-li místo existujícímu widgetu změnit skriptem Plasmy, odebrat ho a přidat znovu (`desktop.addWidget(plugin, x, y, šířka, výška)` jako v `checkthat-setup`) a přenést celé nastavení včetně tokenu, jazyka, průhlednosti a zkratky. Místní kopie a **neodeslané změny se nesmí ztratit**.
   - Vyzkoušet s více monitory, s panelem nahoře a se zvětšením obrazovky (125 %, 150 %).
   - Převodní kód zapsat do Mostů ke smazání.
7. **Dokumentace**: `desktop/README.md` (roh, layer-shell, zkratka), snímky v `docs/screenshots/`, `architektura.md` a `rozhodnuti.md`: nahradit rozhodnutí o rohu, o hostiteli karty s `containmentMask` a o vlastním pozadí jen upřesnit. GNOME, Cinnamon a Windows se nemění.

Vyzkoušet lokálně: posun a roztažení v mřížce, restart Plasmy (`systemctl --user restart plasma-plasmashell`), přepnutí monitoru a změna rozlišení (kde widget skončí a jakou má velikost, výsledek zapsat do README), aktualizace z 0.18, zkratka přes maximalizované okno, světlý i tmavý motiv. Automaticky: karta vyplní zadanou velikost, žádný ořez v nejmenší velikosti v `de,el,fi`, zkratka přidá úkol.

### Společné pro etapy AB–AF: widgety na počítači

Schválený návrh: [design/desktop/widgety.html](design/desktop/widgety.html) (Plasma), [design/android/viditelnost-a-prejizdeni.html](design/android/viditelnost-a-prejizdeni.html) (telefon). Pořadí etap dodržet, AA musí být hotová dřív (jen kvůli Plasmě).

- **Plasma, GNOME, Cinnamon a Windows musí umět zcela totéž**: stejné funkce, stejné pořadí a názvy, stejné chování, stejné výchozí hodnoty. Liší se jen vzhled ovládacích prvků, ten zůstává nativní pro dané prostředí. Etapa není hotová, dokud funkce není ve všech čtyřech; do PR patří tabulka „funkce × widget“ se způsobem ověření.
- Pravidla jen v `logic.js` a shodně v `Rules.cs`; nové odpovědi do `shared/logic-cases.json`, kontrolují je testy Windows i Androidu. Kde pravidlo už má Android, chová se desktop stejně jako on.
- Texty ze `shared/i18n` ve všech 34 jazycích, stejný text pro stejnou věc i v aplikaci. Před novým textem hledat, jestli už neexistuje.
- Panely se vysouvají zdola uvnitř karty (krátce, bez odskoku) nebo se otevřou tak, jak je v daném prostředí zvykem u dnešních dialogů. S animacemi vypnutými v systému se přepne hned. Nic neposkakuje, seznam si drží pozici.
- Úkoly fungují i bez připojení (fronta změn jako dnes). Podkladové kalendáře se mění jen s připojením, jinak se zobrazí `needsServer`.
- Vše musí jít ovládat klávesnicí (Tab, Enter, Esc zavře jen nejvyšší panel), prvky mají popisky pro čtečky, texty se vejdou i v `de`, `el`, `fi` v nejmenší velikosti widgetu.
- Zkoušet lokálně ve skutečném prostředí. Co na počítači není k dispozici, ověřit testem v CI a v PR to výslovně uvést.

### AB · Společná pravidla: konec, opakování, datum z textu, vrácení, historie

Cíl: připravit pravidla pro další etapy. Ve widgetech se vzhled ještě nemění.

1. **Položka**: `itemForm`, `editedItem`, `newItem` a `buildFields` umí začátek, konec (i přes více dní), celý den, opakování, připomínku a poznámku. Posun začátku posune i konec, délka zůstane; konec nikdy není před začátkem. Další připomínky (z importu) a neznámá pravidla opakování se úpravou jiných polí neztratí.
2. **Opakování** jako v `Repeat.kt`: nikdy, každý den, týden (dny v týdnu), měsíc, rok, vlastní interval. Nově **konec opakování**: nikdy, k datu, po počtu opakování (`UNTIL`, `COUNT`; odškrtnutí počet snižuje jako dnes). Aplikace konec opakování ve formuláři dnes nenabízí, doplnit ho i tam, aby byl formulář všude shodný.
3. **Datum a čas z textu**: převést `Recognize.kt` do `logic.js` a C#, slova brát ze `shared/i18n` → `recognize`. Rozsah stejný jako v aplikaci (dnes, zítra, pozítří, časy a rozmezí časů), nic navíc. Společné případy do `logic-cases.json`, včetně toho, co se rozpoznat nemá („Koupit 3 rohlíky“). QML nemusí umět lookbehind ani `\p{L}` v regulárních výrazech, ověřit ve skutečné Plasmě.
4. **Vrácení**: vrátí přesně předchozí verzi položky (odškrtnutí, posun opakované na další termín, smazání) s novým razítkem (`stampAfter`), takže projde i po odeslání na server.
5. **Historie**: místní kopie si nechává dokončené položky jako Android (dnes je `dropClosed` zahazuje), smazané dál zahazuje. Zvednout `DATA_VERSION`, aby se jednou stáhlo vše; neodeslané změny zůstanou. Seznam Úkoly se tím nezmění. Upravit `shared/sync.md` (pravidlo 7 a 8). Změřit velikost kopie a rychlost s tisíci dokončených položek.
6. **Měsíc**: které dny mřížka ukazuje, pruhy přes více dní, kolik se jich vejde a „+N“. Vyjít z `Calendar.kt` (`daysWith`, `weekBars`, `fitWeek`), začátek týdne stejný jako v dnešním výběru data.

### AC · Widgety na počítači: úkoly jako v aplikaci a ikona Nastavení

1. **Přidání**: rozpoznané datum a čas se ukáže štítkem v poli už při psaní, Enter uloží. Tlačítko vpravo v poli otevře celý formulář s předvyplněným názvem i datem. Ručně zvolené datum má přednost před textem. Totéž platí pro okno zkratky.
2. **Formulář** (nový i úprava): Název, Celý den, Začátek, Konec (Přidat konec / odebrat), Opakování (vlastní panel), Připomínka, Poznámka, Smazat a Uložit; u nového Zrušit a Uložit. Datum a čas vybírá ovládací prvek daného prostředí. Zavření bez uložení nic nezmění.
3. **Vrácení**: po odškrtnutí a po smazání se dole na 6 s ukáže lišta s názvem a tlačítkem **Vrátit zpět**; u opakované i další termín. Další akce lištu nahradí. Lišta nesmí překrývat tlačítka otevřeného panelu.
4. **Nastavení místo ⋯**: vpravo nahoře je ve všech widgetech ozubené kolo (stejný tvar a význam jako v aplikaci, `ic_settings`), popisek „Nastavení“. Otevře stránku Nastavení uvnitř widgetu, šipka zpět vrací na předchozí obsah. Řádky v tomto pořadí:
   - Viditelnost (až s etapou AF),
   - Podkladové kalendáře (až s etapou AE), pod názvem „Zobrazeno 3 ze 4“,
   - Synchronizovat, pod názvem skutečný čas poslední synchronizace nebo důvod chyby,
   - Další nastavení (server, jazyk, vzhled, zkratka): otevře dosavadní nativní okno nastavení,
   - jen Windows: Ukončit, oddělené na konci.

   Nabídka ⋯ se ruší. „Obnovit“ a „Synchronizovat“ sjednotit na „Synchronizovat“. Stejně sjednotit „Vrátit“ a „Vrátit zpět“, pokud jde o tutéž akci.
5. Upravit rozhodnutí „Desktop umí přidat a upravit název… opakování jen zobrazuje“.

### AD · Widgety na počítači: záložka Kalendář

1. Přepínač **Úkoly · Kalendář · Odpočty** (v tomto pořadí); otevřená záložka se pamatuje jako dnes.
2. **Měsíc**: otevře se na aktuálním, ‹ › a kolečko myši mění měsíc, klepnutí na název měsíce vrátí na dnešek. Dnešek je plné kolečko, dny sousedních měsíců jsou tlumené. Vlastní úkoly v barvě zvýraznění, události v barvě kalendáře, vícedenní položka je jeden pruh s názvem na začátku. Co se nevejde, je „+N“.
3. **Malý widget**: když se nevejdou názvy, jsou pod číslem nejvýš tři barevné tečky. Rozhoduje skutečné místo, ne pevná velikost; při roztahování se vzhled přepne bez poskočení.
4. **Den**: klepnutí vysune panel s názvem dne, polem „Přidat na úterý 5. ledna…“ a seznamem. Položky jdou odškrtnout, vrátit a klepnutím upravit stejným formulářem jako v Úkolech. Text bez data platí pro otevřený den; rozpoznané datum v textu má přednost. Název dne v poli skloňovat správně ve všech jazycích, jinak použít tvar bez skloňování.
5. **Hotové a proběhlé**: dokončené úkoly jsou zašedlé, přeškrtnuté a na konci dne; proběhlé události zašedlé. V záložce Úkoly se nezobrazují.
6. **Opakované úkoly** ukazují i budoucí výskyty; odškrtnout jde jen nejbližší, stejně jako v aplikaci.
7. **Událost podkladového kalendáře**: detail (kalendář, čas, místo, opakování) s tlačítky **Skrýt kalendář** a **Vytvořit jako úkol**. Druhé otevře předvyplněný nový úkol, událost zůstane beze změny. V aplikaci se `createTask` „Vytvořit úkol k této události“ změní na stejný text „Vytvořit jako úkol“.
8. Vlastní úkoly se v Kalendáři zobrazují vždy všechny, rozsah (etapa AF) omezuje jen podkladové kalendáře.

### AE · Widgety na počítači: správa podkladových kalendářů

Server vše potřebné umí (`/api/v1/calendars…`), chybí jen ovládání. Otevírá se ikonou kalendáře s řetízkem vedle ‹ › (stejná jako v aplikaci) a z Nastavení.

1. **Seznam**: barva, název, stav (aktualizováno před…, nahraný soubor, chyba s důvodem), přepínač zobrazení. Tažením i klávesnicí se mění pořadí, to určuje prioritu. Klepnutí otevře úpravu.
2. **Přidat a upravit**: „Z adresy“ nebo „Ze souboru“, název (prázdný = podle kalendáře), barva, ukázka řádku, Smazat s potvrzením. U adresy navíc Obnovit nyní. Změny platí na všech zařízeních. Chyby `calendarError_*` se ukážou u pole, formulář zůstane vyplněný.
3. **Soubor .ics**: tlačítko otevře **systémové okno pro výběr souboru** s filtrem `.ics`.
   - Plasma: okno KDE (stejné jako v Kate). Ověřit čtení souboru z QML, `XMLHttpRequest` na `file://` bývá zakázaný.
   - GNOME a Cinnamon: portál `org.freedesktop.portal.FileChooser` nebo jiné nativní okno. Rozšíření běží v procesu Shellu, nesmí ho zablokovat.
   - Windows: `FileOpenPicker` navázaný na okno widgetu.
   - Během výběru se widget v panelu ani nabídka GNOME nesmí zavřít tak, že by se ztratil rozepsaný formulář. Zrušení výběru nic nezmění.
   - Po výběru se ukáže název souboru a předvyplní název kalendáře; odešle se až tlačítkem Přidat. Limit 5 MB hlídat už před odesláním.
   - Soubor se dál nesleduje, server má kopii obsahu. V úpravě je **Nahrát novější soubor**: nahradí události, zachová název, barvu i pořadí. U kalendáře z adresy tím stahování skončí, uživatel to předem potvrdí.
4. **Barvy**: 16 pevných barev stejných ve všech widgetech, v aplikaci (Pevné barvy, dnes 8) i na serveru (`calendarColors`): dosavadních osm a `#5C7FD6 #9A7BE0 #A5B93B #A9795A #B04A6E #E89A86 #6CCBA0 #B5A2E6`. Doplnit jejich názvy do `colorNames`. Nový kalendář dostane první volnou. Kalendář s barvou z tapety telefonu (`palette`) ji ve widgetu ukáže jako první možnost a uložení bez změny barvy ji zachová. Starší server nové barvy odmítne, widget to musí ohlásit srozumitelně.
5. **Skrýt kalendář** v detailu události je stejné jako vypnutí přepínače.

### AF · Viditelnost úkolů a podkladových kalendářů všude

1. **Volby všude stejné**: Dnes a zítra · Dnes, zítra a 7 dní · Dnes a 30 dní · Všechny; podkladové kalendáře navíc Nezobrazovat. Nahradí dosavadní „Skryté“ a „Vše“, 30 dní přibude. Prošlé úkoly se zobrazují vždy, úkoly bez data jen u „Všechny“ (jako dnes v `agenda()`).
2. **Kde se nastavuje co**

   | Místo | Úkoly | Podkladové kalendáře | Výchozí |
   | --- | --- | --- | --- |
   | Aplikace: Agenda | ano | ano | Všechny / 7 dní (jako dnes) |
   | Aplikace: Kalendář | vždy všechny | ano | Všechny |
   | Android widget Agenda | ano | ano | 7 dní / 7 dní (jako dnes) |
   | Android widget Týden | ano | ano | Všechny / Všechny |
   | Desktop: záložka Úkoly | ano | ano | Všechny / 7 dní (jako dnes) |
   | Desktop: záložka Kalendář | vždy všechny | ano | Všechny |

3. **Aplikace**: v Nastavení místo dlaždice „Agenda“ řádek **Viditelnost úkolů** s podtitulkem „Aplikace a widgety“ a ikonou oka. Podnabídka má části „V aplikaci“ (Agenda, Kalendář) a „Widgety na ploše“ (Agenda, Týden), pod názvem skutečné hodnoty. Volba se uloží hned. Není-li widget na ploše, jeho řádek se neukáže; víc widgetů stejného druhu s různým nastavením ukáže „Podle widgetu“ (`perWidget`) a otevře výběr. Stejné volby zůstávají v nastavení widgetu při jeho přidání, nově i u Týdne.
4. **Desktop**: Nastavení → Viditelnost, části Záložka Úkoly a Záložka Kalendář. Nastavení platí pro daný počítač. Dosavadní „zobrazovat podkladové kalendáře“ se odstraní: vypnuté se převede na Nezobrazovat v obou záložkách (převod zapsat do Mostů ke smazání).
5. Rozsah nemění připomínky, počty v panelu ani nic na serveru. Počet u ikony dál počítá prošlé a dnešní úkoly.

### AG · Aplikace: přejíždění mezi stránkami

Cíl: mezi Agendou, Kalendářem a Odpočty se přejíždí prstem doleva a doprava, plynule a bez poskakování.

1. `HorizontalPager` místo `AnimatedContent(tab, …)`; obsah sleduje prst, po puštění doběhne nebo se vrátí. Klepnutí ve spodní liště použije stejný pohyb.
2. **Stojí na místě**: tlačítko +, spodní lišta a dlaždice Nastavení. Záhlaví je proto jedno společné nad stránkami, ne v každé zvlášť (`PageHeader`).
3. **Záhlaví během přejezdu** se řídí polohou prstu: nadpis a podtitulek stojí, první polovinu se dosavadní vytrácí, druhou se objevuje nový. Druhá dlaždice zůstává na místě a vymění se v ní jen ikona (synchronizace ↔ podkladové kalendáře); cestou na Odpočty dlaždice plynule zmizí. Dvě stejné ikony se nikdy nepotkají.
4. Zvýraznění ve spodní liště se posouvá spolu s prstem.
5. Každá stránka si drží pozici posunu a rozbalení. Opětovné klepnutí na otevřenou stránku dál vrací na začátek, resp. na dnešek.
6. **Střety gest**: svislý posun kalendáře, tažení pro řazení, výběr více položek, otevřený panel dne nebo list (přejíždění vypnuté) a systémové gesto Zpět od okraje.
7. S vypnutými animacemi v systému se stránka přepne hned. Čtečka ohlásí novou stránku a neviditelná tlačítka přeskočí. Ověřit plynulost na telefonu v release sestavení; vedlejší stránky nesmí zpomalit start.

### AH · Oprava všech návodů

Dělat jako poslední, po AA–AG. Každé tvrzení ověřit proti skutečné aplikaci, ne proti starší verzi návodu.

1. Projít všechny: `README.md`, `android/README.md`, `desktop/README.md`, `desktop/gnome/README.md`, `desktop/cinnamon/README.md`, `windows/README.md`, `deploy/README.md`, `server/*dist/README.md`, `shared/README.md`, `shared/sync.md`, `CONTRIBUTING.md`, `docs/architektura.md` a texty průvodce v aplikaci. Každý příkaz spustit, každou cestu v nabídkách proklikat, každý odkaz otevřít.
2. **Už známá chyba**: `android/README.md` → Adding items slibuje rozpoznání dnů v týdnu a dat („Meeting on Wednesday“, „Trip Sat 8:00 – Sun 16:00“, „Holidays 27.–31. 12.“, „by Friday“). Rozpozná se jen dnes, zítra, pozítří, čas a rozmezí časů. Příklady nahradit skutečnými a napsat, že ostatní se vybírá ve formuláři. Příklady ověřit testem nad `Recognize.kt`.
3. Po předchozích etapách neplatí: ⋯ a „Configure…“, roh obrazovky a layer-shell, „opakování jen na telefonu“, „podkladové kalendáře se přidávají v telefonu nebo příkazem“, „události na dnešek a 7 dní“, „Agenda“ v Nastavení a „Create a task for this event“.
4. Návody čtyř widgetů mají stejnou osnovu a stejně popsané funkce, liší se jen instalací a tím, co je dané prostředím.
5. Nové snímky obrazovek s vymyšlenými daty všude, kde se vzhled změnil.
6. Do PR napsat seznam nalezených chyb a jejich oprav.

## Menší věci

- [ ] F-Droid: po přijetí receptu (`docs/fdroid/cz.checkthat.yml`) do fdroiddata doplnit odkaz na F-Droid do README a `android/README.md` vedle Obtainia; v receptu případně `commit:` na celý hash.
- [ ] Windows: ikona v oznamovací oblasti s počtem (zatím jen ⋯ → Ukončit).
- [ ] GNOME: případně zveřejnit na extensions.gnome.org; vyzkoušet na GNOME 47+.
- [ ] Okamžité změny (SSE) místo synchronizace každou minutu, jen pokud by minuta vadila.

## Mosty ke smazání

Kód, který převádí starší instalace a data, a kdy ho jde smazat (viz [rozhodnuti.md](rozhodnuti.md)):

- `android/…/widget/Widgets.kt`: `looksFrom` a její použití ve `Widgets.looks` – odvodí jednotný vzhled z widgetů nastavených před verzí 0.18. Smazat, až všechny telefony jednou spustí 0.18; pak stačí výchozí hodnota „jednotný“.

Dočasná obejití:

- `android/build.gradle.kts`: R8 připnuté na 9.6.1. Odebrat, až AGP přinese R8 9.6 nebo novější (dokud je připnuté, nové AGP s ním dostane starší R8, než by mělo).
