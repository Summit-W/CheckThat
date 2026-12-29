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
