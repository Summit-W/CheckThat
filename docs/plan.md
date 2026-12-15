# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · Android: sdílení do CheckThatu. Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Pořadí: K. Každá etapa = jedna větev a jeden PR.

### Etapa K – klávesová zkratka pro rychlé přidání

1. Globální zkratka otevře pole **Přidat úkol…** se zaměřeným kurzorem tak, aby bylo vidět i přes otevřená okna (widget jinak leží pod okny). Esc nebo uložení ho zase schová.
2. **Výchozí zkratka:** Meta+Shift+T, pokud v daném prostředí není obsazená; jinak Meta+Alt+T – na všech platformách stejná. Před volbou ověřit výchozí zkratky Plasmy 6, GNOME, Cinnamonu a Windows 11 (podezřelé: ve Windows Win+Shift+T prochází hlavní panel pozpátku a Win+Alt+T může patřit Herní liště). Jsou-li ve Windows obsazené obě, navrhnout uživateli jinou a počkat na odpověď.
3. Zkratka jde změnit v nastavení každého widgetu; když ji systém odmítne (je obsazená), nastavení to ukáže.
4. Plasma: globální zkratka plasmoidu; GNOME: klávesová vazba rozšíření (otevře menu v horní liště s polem); Cinnamon: vazba deskletu; Windows: `RegisterHotKey`, okno do popředí. Testy v harnessu každé platformy tam, kde jdou; nové texty do všech 34 jazyků.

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
