# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · Android: sdílení do CheckThatu · zkratka pro rychlé přidání (všechny desktopy) · Plasma: políčko a datum na střed řádku · Android: Material You všude · widget Týden s pruhy přes víc dní · server a desktopy: barva z palety a pořadí podkladových kalendářů · Android: barva podkladového kalendáře podle tapety. Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Každá etapa = jedna větev a jeden PR. Etapa S potřebuje server s polem `position` (vydat společně, nebo server dřív).

Podklad: snímky a zadání uživatele z 28. 12. 2026 (Galaxy S25, One UI, růžová paleta z tapety).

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
