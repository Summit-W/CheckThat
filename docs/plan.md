# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · Android: sdílení do CheckThatu · zkratka pro rychlé přidání (všechny desktopy) · Plasma: políčko a datum na střed řádku · Android: Material You všude · widget Týden s pruhy přes víc dní · server a desktopy: barva z palety a pořadí podkladových kalendářů · Android: barva podkladového kalendáře podle tapety · Android: výběr, mazání a řazení podkladových kalendářů · Android: jedno odsazení a zakulacení · Android: kulatá dlaždice synchronizace · Android: plynulé přechody v celé aplikaci · formální texty ve všech jazycích · stejné záhlaví hlavních stránek · Nastavení a průvodce prvním spuštěním. Podrobnosti etap v [archiv/](archiv/).
## Další etapy

Každá etapa = jedna větev a jeden PR.

Návrh obrazovek: [`design/android/nastaveni.html`](design/android/nastaveni.html). Nové texty podle [pravidel](../CONTRIBUTING.md#writing-texts), ve všech 34 jazycích.

### Z · Vzhled widgetů na jednom místě

1. **Nastavení → Widgety na ploše → Vzhled**: náhled, průhlednost pozadí, tmavý text a přepínač **Jednotný vzhled widgetů**. Pod názvem v Nastavení je skutečná hodnota („Pozadí 20 %, světlý text“).
2. Společný vzhled se uloží jednou v aplikaci. Zapnutý přepínač = všechny widgety berou společný vzhled; vypnutý = každý svůj, nastavený podržením na ploše jako dnes. Vypnutí nechá widgetům společný vzhled jako výchozí stav.
3. **Přechod starších instalací**: když mají všechny widgety stejný vzhled (nebo žádný není), přepínač je zapnutý s tímto vzhledem; když se liší, je vypnutý a nic se nezmění. Pokud vznikne převodní kód, zapsat ho do Mostů ke smazání.
4. **Agenda**: rozsah úkolů a podkladových kalendářů. Platí pro widget Agenda; při více widgetech Agenda s různým rozsahem zůstává nastavení u widgetu a řádek uvede „Podle widgetu“.
5. **`WidgetConfigActivity`** používá stejné prvky a záhlaví jako Nastavení. Při jednotném vzhledu ukáže, že vzhled je společný, a změna platí pro všechny.
6. Widgety se překreslí hned po změně, posuvník je překresluje až po puštění.

Testy: `WidgetLookTest` pro společný a vlastní vzhled a pro přechod starších instalací; snímky.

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
