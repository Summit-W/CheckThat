# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · Android: sdílení do CheckThatu · zkratka pro rychlé přidání (všechny desktopy) · Plasma: políčko a datum na střed řádku · Android: Material You všude · widget Týden s pruhy přes víc dní · server a desktopy: barva z palety a pořadí podkladových kalendářů · Android: barva podkladového kalendáře podle tapety · Android: výběr, mazání a řazení podkladových kalendářů · Android: jedno odsazení a zakulacení · Android: kulatá dlaždice synchronizace · Android: plynulé přechody v celé aplikaci · formální texty ve všech jazycích · stejné záhlaví hlavních stránek · Nastavení a průvodce prvním spuštěním · jednotný vzhled widgetů · Plasma: obyčejný widget na ploše místo karty v rohu · pravidla formuláře, vrácení a měsíce společná s aplikací · widgety na počítači: celý formulář, opakování, vrácení a Nastavení uvnitř · widgety na počítači: záložka Kalendář · widgety na počítači: správa podkladových kalendářů, 16 pevných barev · viditelnost úkolů a podkladových kalendářů všude. Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Každá etapa = jedna větev a jeden PR.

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

Dělat jako poslední, po AD–AG. Každé tvrzení ověřit proti skutečné aplikaci, ne proti starší verzi návodu.

1. Projít všechny: `README.md`, `android/README.md`, `desktop/README.md`, `desktop/gnome/README.md`, `desktop/cinnamon/README.md`, `windows/README.md`, `deploy/README.md`, `server/*dist/README.md`, `shared/README.md`, `shared/sync.md`, `CONTRIBUTING.md`, `docs/architektura.md` a texty průvodce v aplikaci. Každý příkaz spustit, každou cestu v nabídkách proklikat, každý odkaz otevřít.
2. **Už známá chyba**: `android/README.md` → Adding items slibuje rozpoznání dnů v týdnu a dat („Meeting on Wednesday“, „Trip Sat 8:00 – Sun 16:00“, „Holidays 27.–31. 12.“, „by Friday“). Rozpozná se jen dnes, zítra, pozítří, čas a rozmezí časů. Příklady nahradit skutečnými a napsat, že ostatní se vybírá ve formuláři. Příklady ověřit testem nad `Recognize.kt`.
3. Po předchozích etapách neplatí: ⋯ a „Configure…“, roh obrazovky a layer-shell, „opakování jen na telefonu“, „podkladové kalendáře se přidávají v telefonu nebo příkazem“, „události na dnešek a 7 dní“, „Agenda“ v Nastavení a „Create a task for this event“.
4. Návody čtyř widgetů mají stejnou osnovu a stejně popsané funkce, liší se jen instalací a tím, co je dané prostředím.
5. Nové snímky obrazovek s vymyšlenými daty všude, kde se vzhled změnil.
6. Do PR napsat seznam nalezených chyb a jejich oprav.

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
