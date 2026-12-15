# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · zkratka pro rychlé přidání (všechny desktopy). Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Pořadí: J. Každá etapa = jedna větev a jeden PR.

### Etapa J – Android: sdílení do CheckThatu

1. Aplikace přijímá `ACTION_SEND` s `text/plain` (Sdílet → CheckThat) a otevře obrazovku **Nová položka** předvyplněnou; uloží se až po potvrzení uživatelem.
2. **Rozdělení textu:** je-li `EXTRA_SUBJECT` (e-mail), je to název a celý text jde do poznámky. Jinak první neprázdný řádek = název, zbytek = poznámka. Příliš dlouhý název se zkrátí na hranici slova a celý původní řádek zůstane v poznámce.
3. Na názvu běží stejné rozpoznání dnes/zítra/pozítří a času jako při ručním psaní.
4. Funguje i bez spojení se serverem (běžná fronta změn). Rozdělení textu jako čistá funkce v `logic/` s testy; obrazovka v Roborazzi. Nové texty (pokud budou) do všech 34 jazyků.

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
