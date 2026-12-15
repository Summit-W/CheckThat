# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid. Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Pořadí: L → J → K. Každá etapa = jedna větev a jeden PR.

### Etapa L – Plasma: neviditelný widget na ploše nesmí chytat myš

Oprava chyby, malá; dělat první.

**Projev:** Když je karta připnutá v rohu (`keepInCorner`), reaguje na ploše prázdný obdélník asi 380×640 jako CheckThat: pravé tlačítko tam otevře nabídku widgetu místo nabídky plochy. V režimu úprav je v tom místě vidět prázdný rámeček s úchyty.

**Příčina:** Kartu v rohu kreslí samostatné okno (`CornerWindow.qml`), widget v Plasmě zůstává na ploše jen jako jeho hostitel. `main.qml` ho chce zmenšit na jeden `gridUnit` přes `Layout.maximumWidth/Height`, jenže Plasma maximum u widgetů na ploše ignoruje: v `GridLayoutManager::adjustToItemSizeHints` (plasma-workspace, `components/containmentlayoutmanager`) je ta část zakomentovaná, uplatní se jen minimum a preferovaná velikost, a ty umí widget pouze zvětšit. Hostiteli tak zůstane velikost, se kterou ho `checkthat-setup --place` přidal (`addWidget(…, 380, 640)`), nebo ta uložená. Obsah je prázdný, ale `ContainmentItem::mousePressEvent` (libplasma) hledá widget pod myší přes `isVisible() && contains()` a hostitele najde. Levé tlačítko bere jeho obal `AppletContainer` (podržení spouští režim úprav).

**Řešení:**

1. V `main.qml` dát `PlasmoidItem` masku `containmentMask`: při `root.inCorner` prázdná položka (`Item` 0×0), jinak `null`. `contains()` pak vrací `false` a pravé tlačítko dostane plocha. Ověřeno v čistém Qt Quick (PySide6), v běžící Plasmě zatím ne.
2. Stejnou masku dát obalu widgetu (předek s vlastností `editModeCondition`), aby plochou procházelo i levé tlačítko. Jen mimo režim úprav (`Plasmoid.containment.corona.editMode`): v něm musí jít hostitel dál vybrat, přesunout i odebrat. Když se obal nenajde, nic se neděje a platí aspoň bod 1.
3. Velikost hostitele ani instalátor neměnit: po vypnutí rohu se na stejném místě ukáže celá karta a maska se zruší. Nepoužívat `visible: false` – Plasma ho při vložení widgetu přepisuje na `true`.
4. Neúčinné `Layout.maximum*` z `main.qml` odebrat a opravit větu o „small invisible dot“ v `desktop/README.md`.

**Testy** (`test_plasmoid.py`): s připnutým rohem `contains()` uprostřed widgetu vrací `false`, po vypnutí `keepInCorner` `true`; obal (náhradní položka v testu) má masku jen mimo režim úprav. Harness běží mimo Wayland, takže `inCorner` je v něm vždy `false` – podmínku pro test zpřístupnit.

**Vyzkoušet v Plasmě:** pravé tlačítko v místě hostitele otevře nabídku plochy, tažení levým tam kreslí výběr, karta v rohu funguje beze změny, v režimu úprav jde hostitel odebrat, po vypnutí rohu jde karta normálně ovládat. Stávající instalace se musí spravit samotnou aktualizací.

**Zeptat se uživatele:** na jeho snímku je hostitel na levém monitoru a karta na pravém, i když ji `CornerWindow.placeOnScreen` má dávat na obrazovku hostitele. Příčina není zjištěná; opravovat jen když kartu chce na monitoru hostitele.

### Etapa M – Windows: přechod na .NET 10

Údržba, malá. Podpora .NET 8 skončila v listopadu 2026 (bez bezpečnostních oprav); .NET 10 je LTS do listopadu 2028.

1. `TargetFramework` na `net10.0` (`CheckThat.Core`, `CheckThat.Core.Tests`) a `net10.0-windows10.0.19041.0` (`CheckThat`); v CI a v release workflow `dotnet-version: 10.0.x`.
2. Ověřit, že s .NET 10 jde aktuální Windows App SDK; balíčky (Windows App SDK, SDK.BuildTools, testovací xunit/Test.Sdk) zvednout na nejnovější stabilní, pokud to přechod vyžaduje.
3. Aplikace je self-contained, takže uživatelé nic neinstalují: novou verzi dostanou běžnou aktualizací. Vyzkoušet, že aktualizace ze stávající verze (.NET 8) na novou projde.
4. Opravit upozornění nového překladače/analyzátorů, pokud se objeví; chování neměnit.
5. V CI zkontrolovat paměť (job „Windows widget“ ji vypisuje) a velikost zipu proti dnešku (~40 MB vlastní paměti) a čísla přepsat v `docs/architektura.md`; zmínky o .NET 8 v `windows/README.md`, CLAUDE.md a architektuře změnit na .NET 10.

**Testy:** `dotnet test windows/CheckThat.Core.Tests` (lokálně .NET 10 SDK v `~/.dotnet`), `dotnet build windows/CheckThat -t:Compile`, CI job „Windows widget“.

**Vyzkoušet ve Windows:** aktualizace ze stávající instalace se sama spustí v nové verzi, widget se synchronizuje a ukazuje úkoly.

### Etapa J – Android: sdílení do CheckThatu

1. Aplikace přijímá `ACTION_SEND` s `text/plain` (Sdílet → CheckThat) a otevře obrazovku **Nová položka** předvyplněnou; uloží se až po potvrzení uživatelem.
2. **Rozdělení textu:** je-li `EXTRA_SUBJECT` (e-mail), je to název a celý text jde do poznámky. Jinak první neprázdný řádek = název, zbytek = poznámka. Příliš dlouhý název se zkrátí na hranici slova a celý původní řádek zůstane v poznámce.
3. Na názvu běží stejné rozpoznání dnes/zítra/pozítří a času jako při ručním psaní.
4. Funguje i bez spojení se serverem (běžná fronta změn). Rozdělení textu jako čistá funkce v `logic/` s testy; obrazovka v Roborazzi. Nové texty (pokud budou) do všech 34 jazyků.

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
