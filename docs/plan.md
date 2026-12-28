# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · Android: sdílení do CheckThatu · zkratka pro rychlé přidání (všechny desktopy) · Plasma: políčko a datum na střed řádku · Android: Material You všude · widget Týden s pruhy přes víc dní · server a desktopy: barva z palety a pořadí podkladových kalendářů · Android: barva podkladového kalendáře podle tapety · Android: výběr, mazání a řazení podkladových kalendářů. Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Pořadí: T → U → V, všechny jen Android a jdou vydat samostatně. Každá etapa = jedna větev a jeden PR. Podklad: snímky a video uživatele z 28. 12. 2026 (verze 0.16.0). Návrhy: [odsazeni.html](design/android/odsazeni.html), [synchronizace.html](design/android/synchronizace.html) (živé, otevřít v prohlížeči).

### Etapa T – Android: jedno odsazení a jedno zakulacení

**Teď:** označení při stisku má někde obsah až u hrany. V Agendě a v panelu dne má seznam okraje 8 dp vlevo a 16 dp vpravo a čas končí přesně na hraně označení (vlevo 12 dp, vpravo 0). V Odpočtech a ve formulářích je obsah u hrany z obou stran. Den v kalendáři se označí hranatě.

**Pravidlo pro celou aplikaci** (uživatel ho schválil na návrhu a chce ho u všech dlaždic): označení i dlaždice jsou 8 dp od okraje obrazovky nebo listu, zakulacení 12 dp a obsah je **23,5 dp** od levé i pravé hrany. Měří se k **viditelnému** okraji (proužek, políčko, kolečko, poslední číslice), ne k rámečku prvku ani k oblasti pro prst. Obsah tak všude začíná i končí 31,5 dp od okraje; na stejné svislici jsou nadpisy oddílů, nadpis obrazovky i datum. Hodnoty jen jednou v `Theme.kt` (`ROW_SHAPE`, vnější a vnitřní okraj) a jeden společný modifikátor pro řádek (okraj → `clip` → `clickable` → vnitřní okraj), aby nešly rozejít.

1. **Agenda a panel dne** (`AgendaItem`, `DayPanelRow`): seznam 8 / 8 dp, uvnitř 23,5 dp z obou stran. Proužek i políčko začínají viditelným okrajem na stejném místě. Políčko má kolem sebe místo na prst (44, v panelu 40 dp) – zarovnat podle **viditelného** čtverečku, ne podle té oblasti.
2. **Odpočty:** řádek 68 dp, ikona 44 dp a blok s počtem dní stejně vysoký, takže má nahoře i dole 12 dp; po stranách 23,5 dp. Oddělovací čára je od 20 dp do 20 dp před koncem, tedy přesně tam, kde končí zakulacení označení.
3. **Den v kalendáři** (`WeekRow`): označení se zakulacením 12 dp, 2 dp od čar týdne a od sousedních dnů. Klikací zůstává celé pole dne bez mezer (společný `interactionSource`, `indication` jen na zmenšeném tvaru). Štítky zůstávají nad označením.
4. **Dlaždice a formuláře:** výchozí připomínky v Odpočtech, karty podkladových kalendářů (i při výběru), řádky v `NewItemSheet`, `CountdownForm`, `WidgetConfigActivity` podle stejného pravidla, 8 + 23,5 dp. Ověřit, že se dlouhé názvy a překlady vejdou i s větším písmem.
5. **Výjimky, které zůstávají:** úzký den v mřížce kalendáře (jen zakulacení), textová pole, kolečka (políčka, výběr barvy, dny v týdnu), štítek synchronizace, tlačítka a horní rohy vysouvacích listů.
6. **Čas v panelu dne** (uživatel vybral variantu 2 v návrhu): začátek vlevo nahoře, konec vpravo dole, úzký sloupec stejný pro všechny řádky; jediný čas je svisle uprostřed. Čas se nikdy nezalomí uprostřed. `DayEntry` k tomu potřebuje začátek a konec zvlášť, ne jeden hotový text. Šířku ověřit i pro 12hodinový čas („11:30 am“).

**Testy:** v Roborazzi snímky stisknutého řádku Agendy, Odpočtů, panelu dne a dne v kalendáři; test, že vzdálenost obsahu od levé a pravé hrany označení je stejná (`getUnclippedBoundsInRoot`); čas `16:45–18:15` a `11:30 am–1:00 pm` i s větším písmem (`fontScale` 1,3).

### Etapa U – Android: kulatá dlaždice synchronizace

Uživatel vybral **variantu E** (`synchronizace.html`): místo štítku s textem kulatá dlaždice 44 dp se dvěma šipkami.

**Teď:** štítek se kreslí přímo ze stavu, který se během pár setin vteřiny změní tam a zpět: text blikne, tečka poskočí a štítek se zúží ze 152 na 137 dp.

1. **Průběh po klepnutí** (dlaždice i ⋯ → Synchronizovat): šipky se plynule roztočí, točí se **alespoň 1 s** a dokud server neodpoví, pak navážou na okamžitou rychlost, zastaví se v základní poloze a uzavřou v kruh, uvnitř se nakreslí fajfka, chvíli zůstane a kruh se zase rozpojí na šipky. Tvary, křivky a časy převzít z návrhu (v dp): zavření 560 ms, fajfka 560 ms, návrat 520 ms.
2. **Stavy:** v pořádku = šipky (primary); čekající změny = číslo v rohu (tertiary); bez spojení = šedé přeškrtnuté šipky; chyba = vykřičník v rohu (error). Číslo a vykřičník se objeví a zmizí zvětšením s prolnutím.
3. **Slova na řádku s datem:** bez spojení a chyba nahradí datum prolnutím s posunem o 6 dp (staré zmizí nahoru za 220 ms, nové přijde zdola za 340 ms se zpožděním 160 ms), zároveň s přeškrtnutím šipek, i zpátky. Dnešní zvláštní řádek `statusMessage` tím zmizí a seznam pod ním neposkočí; delší chyba od serveru se smí zalomit, výška se pak mění plynule.
4. **Když to nevyjde:** fajfka se nikdy neukáže bez úspěšné synchronizace, šipky dojedou do základní polohy a přeškrtnou se.
5. **Tichá synchronizace** (otevření aplikace, odškrtnutí): dlaždice se nehne, pokud je hotová do 1 s; trvá-li déle, spustí se stejné točení. Bez spojení a chyba se ukážou vždy, stejným přechodem.
6. Další klepnutí během animace nic nespustí. Průběh oddělit od kreslení: čistý stavový automat v `logic/` (vstup: klepnutí, stav synchronizace, čas), kreslení v jednom `Canvas`, který v klidu nic nepřekresluje. TalkBack hlásí stav slovy (dnešní texty zůstávají).

**Testy:** automat (odpověď za 20 ms, za 3 s, chyba, ztráta spojení, dvojí klepnutí, odchod z obrazovky); snímky klíčových okamžiků s ručně posouvanými hodinami a všech čtyř stavů. **Na telefonu:** plynulost při 120 Hz.

### Etapa V – Android: plynulé přechody v celé aplikaci

**Teď:** aplikace má animaci jen u řazení podkladových kalendářů a posunu kalendáře na týden. Všechno ostatní se objeví a zmizí ze snímku na snímek. Cíl: nic neskočí, ale nic ani nezdržuje.

**Pravidla** (jedno místo, `ui/Motion.kt`): malá změna (barva, políčko, text) 150–200 ms, objevení 250–300 ms, zmizení o něco rychlejší. Posun nejvýš 6–12 dp, žádné odskakování. Animace nikdy nebrání klepnutí a další vstup ji hned přesměruje. Žádná nová knihovna. S vypnutými animacemi v systému se vše přepne hned.

1. **Záložky** Agenda / Kalendář / Odpočty: krátké prolnutí (fade through). Zachovat pozici posunu, u + jen prolnout.
2. **Celé obrazovky** (Podkladové kalendáře, Server a token): příjezd zprava s prolnutím a zpět, i gestem Zpět. Dnes se vrací přes `return`, takže přepsat na jeden `AnimatedContent`.
3. **Panel dne v kalendáři:** vyjede zdola a zajede zpět; při zavření tažením dojede z místa, kde ho prst pustil. Při přepnutí na jiný den se prolne jen obsah a výška se změní plynule. Spodní odsazení kalendáře se mění spolu s panelem. Kroužek vybraného dne se prolne.
4. **Seznamy** (Agenda, Odpočty, panel dne): `animateItem()` – nová položka se prolne, smazaná zmizí a ostatní plynule dojedou. První načtení po otevření aplikace se neanimuje.
5. **Odškrtnutí:** fajfka se nakreslí, čtvereček se vyplní, text ztlumí. Stejně zpátky.
6. **Texty a hlášky:** chyby ve formulářích a prázdný stav („Nic naplánovaného“) se prolnou a místo pro ně se otevře plynule (`AnimatedVisibility`, `animateContentSize`). Název měsíce v kalendáři se prolne.
7. **Formuláře:** přepnutí Celý den, přidání konce, dny v týdnu u opakování a přepnutí adresa / soubor mění výšku plynule. Výběr barvy: kroužek se prolne.
8. **Výběr podkladových kalendářů:** přechod do výběru a zpět (zaškrtávátka, úchyty, spodní lišta) plynule.
9. **Widgety na ploše** plynulé přechody neumí (kreslí je launcher), zůstávají beze změny.

**Testy:** stávající testy obrazovek projdou s ručně posouvanými hodinami; Zpět uprostřed přechodu, rychlé střídání dnů a záložek, zavření panelu tažením, odškrtnutí a hned vrácení. **Na telefonu:** projít vše při 120 Hz a s vypnutými animacemi.

## Menší věci

- [ ] F-Droid: po přijetí receptu (`docs/fdroid/cz.checkthat.yml`) do fdroiddata doplnit odkaz na F-Droid do README a `android/README.md` vedle Obtainia; v receptu případně `commit:` na celý hash.
- [ ] Windows: ikona v oznamovací oblasti s počtem (zatím jen ⋯ → Ukončit).
- [ ] GNOME: případně zveřejnit na extensions.gnome.org; vyzkoušet na GNOME 47+.
- [ ] Okamžité změny (SSE) místo synchronizace každou minutu, jen pokud by minuta vadila.

## Mosty ke smazání

Kód, který převádí starší instalace a data, a kdy ho jde smazat (viz [rozhodnuti.md](rozhodnuti.md)):

- (nic)

Dočasná obejití:

- `android/build.gradle.kts`: R8 připnuté na 9.6.1. Odebrat, až AGP přinese R8 9.6 nebo novější (dokud je připnuté, nové AGP s ním dostane starší R8, než by mělo).
