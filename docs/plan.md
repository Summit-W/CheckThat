# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · Android: sdílení do CheckThatu · zkratka pro rychlé přidání (všechny desktopy) · Plasma: políčko a datum na střed řádku · Android: Material You všude · widget Týden s pruhy přes víc dní · server a desktopy: barva z palety a pořadí podkladových kalendářů · Android: barva podkladového kalendáře podle tapety · Android: výběr, mazání a řazení podkladových kalendářů. Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Pořadí: T → U, obě jen Android a jdou vydat samostatně. Každá etapa = jedna větev a jeden PR. Podklad: snímky a video uživatele z 28. 12. 2026 (verze 0.16.0). Návrhy: [odsazeni.html](design/android/odsazeni.html), [synchronizace.html](design/android/synchronizace.html) (živé, otevřít v prohlížeči).

### Etapa T – Android: jedno odsazení a jedno zakulacení

**Teď:** označení při stisku má někde obsah až u hrany. V Agendě a v panelu dne má seznam okraje 8 dp vlevo a 16 dp vpravo a čas končí přesně na hraně označení (vlevo 12 dp, vpravo 0). V Odpočtech a ve formulářích je obsah u hrany z obou stran. Den v kalendáři se označí hranatě.

**Pravidlo pro celou aplikaci:** označení i dlaždice jsou 8 dp od okraje obrazovky nebo listu, obsah 12 dp od jejich hrany, zakulacení 12 dp. Obsah tak všude začíná i končí **20 dp** od okraje, stejně jako nadpisy obrazovek. Hodnoty jen jednou v `Theme.kt` (`ROW_SHAPE`, vnější a vnitřní okraj) a jeden společný modifikátor pro řádek (okraj → `clip` → `clickable` → vnitřní okraj), aby nešly rozejít.

1. **Agenda a panel dne** (`AgendaItem`, `DayPanelRow`): seznam 8 / 8 dp, vpravo vnitřních 12 dp. Políčko má kolem sebe místo na prst (44, v panelu 40 dp) – zarovnat podle **viditelného** čtverečku, ne podle té oblasti.
2. **Odpočty:** řádek 68 dp, ikona 44 dp a blok s počtem dní stejně vysoký, takže je nahoře, dole i po stranách 12 dp. Oddělovací čára je od 20 dp do 20 dp před koncem, tedy přesně tam, kde končí zakulacení označení.
3. **Den v kalendáři** (`WeekRow`): označení se zakulacením 12 dp, 2 dp od čar týdne a od sousedních dnů. Klikací zůstává celé pole dne bez mezer (společný `interactionSource`, `indication` jen na zmenšeném tvaru). Štítky zůstávají nad označením.
4. **Dlaždice a formuláře:** výchozí připomínky v Odpočtech, karty podkladových kalendářů (i při výběru), řádky v `NewItemSheet`, `CountdownForm`, `WidgetConfigActivity` podle stejného pravidla. Obsah se nesmí posunout, rozšíří se jen označení.
5. **Výjimky, které zůstávají:** kolečka (políčka, výběr barvy, dny v týdnu), štítek synchronizace, tlačítka a horní rohy vysouvacích listů.
6. **Čas v panelu dne** – *čeká na výběr uživatele*:
   - **1:** širší sloupec (podle nejdelšího času dne při nastavené velikosti písma), vždy jeden řádek;
   - **2:** začátek vlevo nahoře, konec vpravo dole, úzký sloupec; jediný čas je svisle uprostřed.

   V obou případech nesmí být čas zalomený uprostřed. `DayEntry` k tomu potřebuje začátek a konec zvlášť, ne jeden hotový text. Pozor na 12hodinový čas („11:30 am–1:00 pm“), ten se do jednoho řádku nevejde: u varianty 1 tam použít zápis varianty 2.

**Testy:** v Roborazzi snímky stisknutého řádku Agendy, Odpočtů, panelu dne a dne v kalendáři; test, že vzdálenost obsahu od levé a pravé hrany označení je stejná (`getUnclippedBoundsInRoot`); čas `16:45–18:15` a `11:30 am–1:00 pm` i s větším písmem (`fontScale` 1,3).

### Etapa U – Android: animace synchronizace

**Teď:** štítek se kreslí přímo ze stavu, který se během pár setin vteřiny změní tam a zpět: text blikne, tečka změní barvu a poskočí a štítek se zúží ze 152 na 137 dp.

1. **Stálá velikost:** šířka podle nejširšího textu, který štítek v daném jazyce ukazuje běžně (`Synchronizováno`, `Synchronizovat`, `Bez spojení`, `Chyba`, `Čeká: 99`), změřená jednou přes `TextMeasurer`. Nic uvnitř ji nezmění.
2. **Průběh po klepnutí** (štítek i ⋯ → Synchronizovat): text plynule zmizí → načítání **alespoň 1 s** → teprve když server odpověděl, přechod do fajfky → fajfka chvíli zůstane → tečka a text se vrátí. Časy z návrhu: 460 ms, ≥ 1000 ms, 520 ms, 560 ms, 560 ms. Přechod do fajfky navazuje na okamžitou polohu animace, nikde žádný skok.
3. **Varianta** – *čeká na výběr uživatele*. Štítek s textem: A prstenec, B tři tečky, C vlnka, D obrys. Nebo místo štítku **kulatá dlaždice 44 dp se dvěma šipkami**: E (šipky se uzavřou v kruh s fajfkou), F (šipky se složí do fajfky). Tvary, křivky a časy převzít ze `synchronizace.html`, kde jsou v dp.
   U dlaždice (E, F) nahradí text ikona: v pořádku = šipky, čekající změny = číslo v rohu, bez spojení = šedé přeškrtnuté šipky, chyba = vykřičník v rohu. Bez spojení a chyba jsou navíc slovy na řádku s datem. Bod 1 odpadá, načítání se točí hned od klepnutí a zastaví se plynule v základní poloze.
4. **Když to nevyjde:** místo fajfky se tvar vrátí v tečku v barvě stavu a text je „Bez spojení“ nebo „Chyba“. Fajfka se nikdy neukáže bez úspěšné synchronizace. Změna, která mezitím čeká, se ukáže až po doběhnutí.
5. **Tichá synchronizace** (otevření aplikace, odškrtnutí): štítek se nehne, pokud je hotová do 1 s; trvá-li déle, spustí se stejné načítání. Chyba nebo ztráta spojení se ukáže vždy, přechodem textu.
6. Další klepnutí během animace nic nespustí. Průběh oddělit od kreslení: čistý stavový automat v `logic/` (vstup: klepnutí, stav synchronizace, čas), kreslení v jednom `Canvas`, který v klidu nic nepřekresluje. S vypnutými animacemi v systému jen prolnutí textu; TalkBack hlásí stav slovy.

**Testy:** automat (odpověď za 20 ms, za 3 s, chyba, ztráta spojení, dvojí klepnutí, odchod z obrazovky), stejná šířka štítku ve všech stavech a 34 jazycích, snímky klíčových okamžiků s ručně posouvanými hodinami. **Na telefonu:** plynulost při 120 Hz.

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
