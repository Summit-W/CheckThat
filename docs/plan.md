# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · Android: sdílení do CheckThatu · zkratka pro rychlé přidání (všechny desktopy) · Plasma: políčko a datum na střed řádku · Android: Material You všude · widget Týden s pruhy přes víc dní · server a desktopy: barva z palety a pořadí podkladových kalendářů. Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Pořadí: R → S. Každá etapa = jedna větev a jeden PR. Obě potřebují server s poli `palette` a `position` (vydat společně, nebo server dřív).

Podklad: snímky a zadání uživatele z 28. 12. 2026 (Galaxy S25, One UI, růžová paleta z tapety).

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
