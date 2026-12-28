# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · Android: sdílení do CheckThatu · zkratka pro rychlé přidání (všechny desktopy) · Plasma: políčko a datum na střed řádku. Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Pořadí: O → P → Q → R → S. Každá etapa = jedna větev a jeden PR. O a P jsou jen Android a jdou vydat samostatně; R a S potřebují server z etapy Q (vydat Q–S společně, nebo Q dřív).

Podklad: snímky a zadání uživatele z 28. 12. 2026 (Galaxy S25, One UI, růžová paleta z tapety).

### Etapa O – Android: Material You všude

**Příčina modré:** `dynamicDarkColorScheme()` čte od Androidu 14 hotové role (`system_primary_dark`…). Samsung je nechává ve výchozí modré a podle tapety plní jen palety (`system_accent1/2/3_*`, `system_neutral1/2_*`). Glance čte palety, proto jsou widgety správně (`#FEB3AE`) a aplikace ne (`#93B8FF`). Stejná chyba jinde: material-components-android #3924.

1. **Schéma z palet** (`ui/Theme.kt`): sestavit `darkColorScheme` vždy z `android.R.color.system_*`, nikdy z rolí. Mapování převzít z `dynamicDarkColorScheme31` v material3 (je `internal`): primary = accent1_200, onPrimary = accent1_800, primaryContainer = accent1_700, onPrimaryContainer = accent1_100, stejně secondary (accent2) a tertiary (accent3), plochy z neutral2. Tóny, které paleta nemá (4, 6, 12, 17, 22, 24), dopočítat přes `ColorUtils.colorToM3HCT` / `M3HCTToColor` z `androidx.core` (už v projektu, žádná nová závislost). `error` zůstává z Material 3. Aplikace je dál vždy tmavá.
2. **Pevné barvy pryč**, všechno z palety:
   - `AgendaScreen.StatusPill`: synchronizováno = primary, synchronizuji / čeká = tertiary, offline = outline, chyba = error.
   - `CountdownsScreen` (`BirthdayColor`, `OtherColor`): primaryContainer a tertiaryContainer s jejich `on…` barvou, i ve widgetu Odpočty.
   - `CountdownsWidget`, `WidgetConfigActivity`: počet dní místo modré `#9AABFF` / `#3346B0` = accent1_200, s tmavým textem accent1_600.
   - `WidgetLook`: pozadí, text a čáry z neutral1 (světlý / tmavý text zůstává volbou kvůli čitelnosti na tapetě); náhled v nastavení widgetu stejně.
   - `res/layout/widget_preview_*.xml`, `widget_preview_bg.xml`: `@android:color/system_*`.
3. **Vlastní položky v kalendáři aplikace** mají `primary` / `onPrimary` jako ve widgetu Týden (dnes `primaryContainer`), i zvýrazněné „+N“.
4. **Ikona aplikace** vždy podle tapety: pozadí `@android:color/system_accent1_600`, symbol `system_accent1_50`; `monochrome` zůstává pro tematické ikony. Launcher si ikonu pamatuje, takže se po změně tapety může překreslit až po jeho restartu – ověřit na telefonu a napsat to uživateli. Ikona pro F-Droid (PNG) se nemění.
5. **Zvýraznění při stisku podle tvaru dlaždice.** Pozadí se zakulacuje, ale `clickable` ne, proto se při podržení vybarví obdélník. Všude `clip(tvar)` před `background` a `clickable`:
   - dlaždice: `CalendarCard`, `StatusPill`, karta výchozích připomínek v Odpočtech, `Field` a kolečka dnů v `NewItemSheet`;
   - kolečka: oblast zaškrtnutí v Agendě a v panelu dne, výběr barvy kalendáře;
   - řádky odsazené od okrajů (Agenda, panel dne, Odpočty, `FormRow`, `SwitchRow`, nastavení widgetu): zakulacení 12 dp;
   - widgety: `cornerRadius` na tlačítkách 44 dp a řádcích.
   Plasma, GNOME a Cinnamon mají zvýraznění zakulacené už teď.
6. **Nalezeno na stejných snímcích:** číslo týdne v kalendáři aplikace („T53“) je dole uříznuté (`WeekRow`, výška 8 dp) – dát mu místo i při větším písmu; `BackgroundCalendarsContent` nemá odsazení od stavového řádku a navigační lišty (nadpis je hned pod hodinami).

**Testy:** schéma ze zadaných palet na JVM (primary = accent1_200 i když jsou role modré – přesně případ Samsungu); snímky obrazovek s růžovou i modrou paletou. `grep` na `Color(0x` v `android/app/src/main` smí najít jen ukázkové schéma pro testy a barvy podkladů. **Na telefonu:** aplikace a widgety mají stejný odstín, změna palety se projeví po otevření aplikace.

### Etapa P – widget Týden: vícedenní položka jako jeden pruh

**Teď:** `WeekWidget` kreslí každý den zvlášť (`daysWith`), takže položka přes tři dny jsou tři štítky. Kalendář aplikace už má pruhy z `weekBars`.

1. Data brát z `weekBars` (stejné řádky i pořadí jako v aplikaci), jen bez proběhlých a odškrtnutých. `fitDay` pak smazat, pokud ho nic jiného nepoužívá.
2. Rozvržení: `Box` se dvěma vrstvami. Dole sedm sloupců dnů s čárami, čísly a klepnutím (otevře den jako dosud), nad nimi řádky pruhů. Glance neumí různé váhy, proto šířka pruhu = počet dní × šířka sloupce z `LocalSize`. Řádek má nejvýš 7 dílů a počet řádků zůstává do 7 (limit Glance je 10 potomků).
3. Pruh, který pokračuje do vedlejšího týdne, má na té straně rovný okraj až ke kraji (jako v aplikaci): tvary z drawable obarvené paletou, protože `cornerRadius` umí jen všechny rohy stejně. Název je jednou, na začátku pruhu.
4. Den, kam se všechno nevejde, má v posledním řádku „+N“ podle stejných pravidel jako kalendář aplikace: pravidlo vytáhnout do `logic/Calendar.kt` a použít na obou místech. Vlastní položky se nikdy neschovají za podklad.
5. Pruhy samy nejsou klikací, klepnutí propadne na den pod nimi. Stejně upravit náhled v nastavení widgetu a `widget_preview_week.xml`.

**Testy:** pravidlo pro „+N“ (přesah přes konec i začátek týdne, víc pruhů než řádků, vlastní + podklad); snímek widgetu, pokud jde Glance v Roborazzi vykreslit. **Na telefonu:** položka so–st přes hranici týdne, velikosti 4×2 a 4×4, klepnutí na pruh i vedle něj.

### Etapa Q – server a desktopy: barva z palety a pořadí kalendářů

Zásada: **`color` je vždy skutečná barva, kterou všichni ukazují.** Server si pamatuje odstín z telefonu a předá ho všem, takže je kalendář všude stejný. Widgety na počítači už dnes berou jakýkoli hex a kvůli barvě se nemění.

1. **Nová pole** v `calendars` (migrace, sync, `sync.md`, JSON kopie):
   - `palette`: 1–16 = barva podle tapety a její místo v paletě (etapa R), `null` = pevná barva;
   - `position`: pořadí. Migrace ho vyplní podle `created_at` a zvedne `rev` kalendářů (ne `events_rev`), aby si ho klienti stáhli. Nový kalendář jde na konec.
2. **Pravidla barvy:** s `palette` server přijme libovolné `#RRGGBB`; bez něj jen dnešní osmici. Změna samotného `color` (starší aplikace, výběr pevné barvy) `palette` zruší. `palette` bez `color` = 422 `invalid_color`. Stávající kalendáře zůstávají pevné.
3. **Pořadí:** `PUT /api/v1/calendars/order` s `{ids: […]}`; všechno v jedné transakci, nové `rev` jen těm, které se posunuly; neznámá nebo chybějící id nevadí (chybějící zůstanou za ostatními). Podle `position` řadí i `GET /api/v1/calendars` a CLI `list`.
4. **CLI:** u automatické barvy vypsat `auto`. `calendar add` dál přiděluje pevnou barvu.
5. **Obnova ze starší zálohy:** `restoreFrom` kopíruje pevný seznam sloupců a na záloze bez nových sloupců by spadla. Kopírovat jen sloupce, které záloha má, ostatní nechat výchozí a pořadí doplnit.
6. **Desktopy:** při stejném čase rozhoduje pořadí kalendáře, až pak název (`logic.js`, `Rules.cs`, případ do `logic-cases.json`). Nic jiného neschovávají, takže tím priorita končí.

**Testy:** migrace a obnova ze zálohy starého schématu, pravidla `palette` / `color`, pořadí, starší klient bez nových polí.

### Etapa R – Android: automatická barva podkladového kalendáře

1. **Barvy** (čistá funkce v `logic/`): odstín = odstín accent1 z tapety + posun, sytost 48. Místa 1–8 jsou takto odvozené odstíny, protože samotná paleta nestačí: stejně světlé tóny accent2 a accent1 jsou od vlastních položek skoro k nerozeznání (ΔE 7–10), viditelně jiný odstín má jen accent3 – ten odpovídá místu 1.

   | místo | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
   | --- | --- | --- | --- | --- | --- | --- | --- | --- |
   | posun odstínu | +60° | +195° | +270° | +120° | +330° | +150° | +225° | +30° |
   | tón | 70 | 70 | 70 | 70 | 55 | 55 | 55 | 55 |

   Spočítáno pro 24 odstínů tapety: nejmenší rozdíl mezi sebou i od vlastních položek je ΔE2000 17, tmavý text na nich má kontrast aspoň 5 : 1.

   Místa 9–16 jsou barvy přímo z palety (odstín a sytost dané palety, jen tón se mění):

   | místo | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 |
   | --- | --- | --- | --- | --- | --- | --- | --- | --- |
   | paleta | accent3 | accent3 | accent3 | accent2 | accent2 | accent2 | accent1 | accent1 |
   | tón | 80 | 60 | 45 | 80 | 60 | 45 | 60 | 45 |

   Jsou si navzájem bližší (ΔE 13–15) a místo 12 je skoro jako vlastní položky (ΔE 7), proto slouží hlavně k ručnímu výběru. Na tónu 45 je tmavý text špatně čitelný: `OnBgColor` nahradit volbou tmavého nebo světlého textu podle kontrastu, v aplikaci i ve widgetu Týden (i po ztmavení `chipColor`).
2. **Volba pro nový kalendář:** první místo (v pořadí 1–16), které je od vlastních položek a od **skutečných barev všech kalendářů** (i pevných a skrytých) vzdálené aspoň ΔE 15; když žádné není, to nejvzdálenější. Příklad s růžovou tapetou: místo 1 je zlaté a místo 2 modré, tedy skoro jako stávající žlutý a světle modrý kalendář, takže nový dostane fialové místo 3.
3. **Formulář – výběr barvy ve dvou skupinách s nadpisem:** „Material You“ (mřížka 2 × 8: v prvním řádku místa 1–8, ve druhém 9–16, spočítané z aktuální tapety) a pod ní „Pevné barvy“ (dnešní osmice, 1 × 8). Vybraná je vždy jedna barva z obou skupin. U nového kalendáře je předvybrané místo podle bodu 2, jde ale vybrat kterékoli, i to podobné jinému kalendáři. Výběr z první skupiny pošle `palette` i `color`, z druhé jen `color`. U stávajících kalendářů zůstane vybraná jejich pevná barva. Text `colorHint` („Modrá patří tvým položkám“) už neplatí – nahradit nebo smazat. Popisky pro TalkBack: „Material You, barva 3 z 16“.
4. **Změna tapety:** telefon si pamatuje paletu, ze které barvy naposled poslal. Když se změní (kontrola při otevření aplikace a v `SyncWorker`, tedy nejpozději asi za 15 minut), přepočítá kalendáře s `palette`, uloží je místně a pošle serveru; počítače je dostanou do minuty. Porovnává se vždy jen s **vlastní** zapamatovanou paletou, ne s barvou ze serveru, jinak by se dva telefony přepisovaly dokola. Bez spojení se odeslání zkusí při další synchronizaci.
5. Aplikace i widgety kreslí `color`, nic si nepřepočítávají. Zvýšit `DATA_VERSION`, aby se nová pole stáhla i do existující kopie. Starší server (`invalid_color`): poslat nejbližší pevnou barvu.

**Testy:** rozdíly barev míst 1–8 a čitelnost textu na všech 16 pro celý kruh odstínů, volba místa vedle pevných barev, změna palety pošle barvy jednou, proti skutečnému serveru.

### Etapa S – Android: výběr, mazání a řazení podkladových kalendářů

Funkce jako v Hodinách od Samsungu, vzhled zůstává náš (stejné karty, písmo a barvy).

1. **Dlouhé podržení** karty zapne výběr (s krátkým zavibrováním) a kartu vybere. Klepnutím se přidávají a ubírají další.
2. **V režimu výběru:** nahoře zaškrtnutí všech, počet vybraných a „Zrušit“; na kartě vlevo zaškrtávátko, místo přepínače vpravo úchyt; dole lišta s tlačítkem „Smazat“ (bez vybraných neaktivní). „Přidat kalendář“ a nápověda se schovají. Zpět, „Zrušit“ i smazání režim ukončí.
3. **Smazání** se potvrzuje jedním dialogem s počtem kalendářů. Maže se po jednom na serveru; když některý selže, zůstane vybraný a ukáže se důvod. Z formuláře kalendáře se „Smazat“ odebere (mazání je na jednom místě) a upraví se `backgroundHint`.
4. **Řazení** tažením za úchyt, ostatní karty uhýbají a seznam se u okraje posouvá; bez knihovny (`LazyColumn` + `animateItem`). Uloží se po puštění přes `PUT …/order`; při chybě se pořadí vrátí a ukáže se důvod. Pro TalkBack akce „Posunout výš / níž“.
5. **Priorita v zobrazení:** vyšší kalendář má přednost v kalendáři aplikace i ve widgetech Týden a Agenda. V `weekBars` je pořadí: vlastní položky, pak pozice kalendáře, pak délka jako dosud; nižší kalendáře tedy první spadnou do „+N“. V Agendě rozhoduje při stejném čase.
6. Nové texty (počet vybraných a potvrzení s množným číslem, vybrat vše, posunout) do všech 34 jazyků.

**Testy:** priorita ve `weekBars` a v Agendě, přesun v seznamu jako čistá funkce, mazání více kalendářů a pořadí proti serveru; snímek režimu výběru (cs, en, de).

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
