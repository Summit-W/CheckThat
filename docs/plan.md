# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · Android: sdílení do CheckThatu · zkratka pro rychlé přidání (všechny desktopy) · Plasma: políčko a datum na střed řádku · Android: Material You všude · widget Týden s pruhy přes víc dní · server a desktopy: barva z palety a pořadí podkladových kalendářů · Android: barva podkladového kalendáře podle tapety · Android: výběr, mazání a řazení podkladových kalendářů · Android: jedno odsazení a zakulacení · Android: kulatá dlaždice synchronizace · Android: plynulé přechody v celé aplikaci · formální texty ve všech jazycích · stejné záhlaví hlavních stránek · Nastavení a průvodce prvním spuštěním · jednotný vzhled widgetů · Plasma: obyčejný widget na ploše místo karty v rohu · pravidla formuláře, vrácení a měsíce společná s aplikací · widgety na počítači: celý formulář, opakování, vrácení a Nastavení uvnitř · widgety na počítači: záložka Kalendář · widgety na počítači: správa podkladových kalendářů, 16 pevných barev · viditelnost úkolů a podkladových kalendářů všude · Android: přejíždění mezi stránkami · návody ověřené proti aplikaci, stejná osnova pro čtyři widgety · obecný název zařízení v příkazech · logo v aplikaci a widgetech, nová animace synchronizace · animace widgetů na počítači · hlavní stránka repa, její obrázky a jejich obnova před vydáním. Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Každá etapa = jedna větev a jeden PR.

**Slučování**: další etapa začíná až po sloučení předchozí, vždy z aktuálního `main`. PR předat ke sloučení, až projde CI, větev nemá konflikty a popis uvádí, co je ověřené a co ne. Slučuje a vydává uživatel.

Pořadí AN, AO, AP, AQ: pohyb a vibrace se nejdřív doladí v telefonu, widgety pak převezmou hotový pohyb. **Novou verzi vydat až po AN, AO a AP**, aby se aplikace a widgety nechovaly rozdílně. AQ na vibracích nezávisí, ale upravuje stejný panel dne jako AO, proto až po ní.

**Jednotnost pohybu** (AN, AO i AP): stejný význam má všude stejný pohyb, tvar i časy; společné hodnoty jsou na jednom místě a hlídají je sdílené případy. Dokončení = fajfka perem, rána, kruh, odjezd doprava. Smazání = vyblednutí a zavření mezery, bez rány a kruhu, aby nešlo zaměnit s dokončením. Zaškrtnutí ve výběru (mazání podkladových kalendářů) není dokončení: krátké, bez rány a čekání, ale fajfka má stejný tvar a políčko stejné zaoblení. V PR vypsat všechna místa, kde se fajfka kreslí, a jak se chovají.

### AN · Pohyb a vibrace v aplikaci

**Stav:** hotové, síla je zvolená (úder výrazný, tikání jemné) a v ladicím sestavení přednastavená. Zbývá ověřit v telefonu, že je tikání cítit: pak ji zapsat jako pevné hodnoty do `ui/Vibrations.kt`, zrušit ostatní varianty a etapu odsud odebrat.

Cíl: odškrtnutí úkolu je malá obdoba synchronizace. Uživateli se její pohyb i vibrace mimořádně líbí a chce stejný zážitek i jinde v aplikaci. Návrh, interaktivní: [design/android/pohyb-a-vibrace.html](design/android/pohyb-a-vibrace.html) (pohyb i časy brát z něj; tlačítko „Jak je to dnes“ ukazuje současný stav).

Zásada: **pohyb a vibrace jsou jedna věc.** Vibrace přijde přesně ve chvíli, kdy se na obrazovce něco stane, nikdy samostatně. Synchronizace zůstává nejvýraznější.

1. **Odškrtnutí** (Agenda, panel dne v Kalendáři, souhlas v průvodci; společný `TickBox`):
   - 0–110 ms políčko se pod prstem mírně stlačí. 60–330 ms se fajfka **napíše jedním tahem pera** v barvě `primary`: krátký tah dolů, zhoupnutí v rohu a zrychlující se švih nahoru, který o kousek přejede konec.
   - 330 ms **rána**: políčko se zalije barvou, fajfka v něm ztmavne (`onPrimary`), políčko krátce nadskočí a dosedne, rozběhne se kruh a osm paprsků. Hned nato se název přeškrtne zleva. Celé do 0,8 s.
   - **Čekání a odjezd** (Agenda): řádek plynule zešedne a zůstane na místě ještě **5 s**. Kruh z rány se usadí kolem políčka jako tenká čára a ubývá po směru hodin: je to časovač i nabídka vrácení. Žádný text ani lišta navíc. Po doběhnutí řádek odjede doprava, vybledne a mezera se plynule zavře.
   - Klepnutí na políčko během čekání úkol vrátí, kruh zmizí. Klepnutí na řádek dál otevře úpravu.
   - **Další odškrtnutí vrátí všem čekajícím plných 5 s** a řádky odjedou společně, krátce po sobě. Seznam se tak nikdy nepohne pod prstem při odškrtávání více úkolů. Ze stejného důvodu odjezd počká i na dokončení posouvání a zvednutí prstu.
   - Odchod z obrazovky nebo aplikace čekání ukončí, při návratu už řádek není (jako dnes). Ubíhání nesmí záviset na snímcích: po zastavení aplikace se nic neprodlužuje.
   - Kdo má v systému delší čas na reakci (`AccessibilityManager.getRecommendedTimeoutMillis`), dostane delší čekání. Čtečka oznámí „Dokončeno“ a políčko nabídne vrácení. S vypnutými animacemi řádek zešedne, kruh ubývá po vteřinách a řádek pak zmizí bez pohybu. Text zešednutého řádku musí zůstat čitelný.
   - Opakovaný úkol: odškrtnutý výskyt čeká stejně, další výskyt se objeví na svém místě hned jako dnes.
   - Poslední úkol dne odjede i s nadpisem dne; po úplně posledním se ukáže prázdný stav.
   - **Kalendář aplikace**: stejná fajfka, rána i zešednutí, ale bez časovače a odjezdu. Hotové tam zůstává jako historie (viz `rozhodnuti.md`) a vrátit jde kdykoliv.
   - Vrácení je klidné, 200 ms: čára i fajfka se stáhnou zpět a barva se vrátí, bez rány.
   - Kreslí se i mimo políčko, ale uvnitř dotykové plochy 44 dp; nic se neposouvá a neořezává.
   - Úkol se uloží hned po klepnutí, na animaci se nečeká. Klepnutí v průběhu ji přesměruje na vrácení. Několik úkolů rychle za sebou běží nezávisle.
   - **Tikání během čekání jako u stopek**: každou vteřinu nejslabší ťuknutí (`PRIMITIVE_LOW_TICK`, nízká síla), kruh s ním nepatrně zesílí a zase zeslábne; při odjezdu řádků jedno o trochu zřetelnější. Má být sotva znát v ruce a neslyšet na stole.
   - Tiká se **jednou za všechny čekající řádky**, podle společného času. Nové odškrtnutí rytmus začne znovu, vrácení posledního čekajícího ho hned ukončí, stejně jako odchod z obrazovky, zhasnutí displeje a přechod na jinou stránku. Jiná vibrace má přednost, tiknutí blíž než 150 ms se vynechá.
   - Spouštět po jednom podle časovače, ne jako jednu dlouhou skladbu (prodlevy ve skladbě mají hardwarový limit). Při delším čekání z přístupnosti tiká jen posledních 5 s. Telefon bez `PRIMITIVE_LOW_TICK` netiká vůbec, náhradní bzučení by rušilo.
   - Načtení obrazovky, změna z jiného zařízení ani posouvání seznamu animaci ani vibraci nespustí, jen klepnutí uživatele.
2. **Vibrace odškrtnutí**: slabé ťuknutí, když pero dosedne (60 ms), a jeden krátký pevný úder v okamžiku rány. Obojí poslat jako jednu skladbu (`VibrationEffect.Composition`) při klepnutí, aby časování drželo. Úder musí být zřetelně kratší a slabší než u loga. Slabší telefony viz bod 5. Nové klepnutí předchozí skladbu zruší.
   - **Sílu vybere uživatel v ruce**: připravit ladicí sestavení se třemi variantami úderu (jemná, střední, výrazná) a třemi silami tikání přepínanými přímo v něm a počkat na jeho volbu. Do vydání jde jen vybraná, žádné nové nastavení.
3. **Ostatní místa**, pohyb s jemnou vibrací ze systému (`HapticFeedbackType` / `HapticFeedbackConstants`, na starších verzích nejbližší náhrada nebo nic):

   | Kde | Pohyb | Vibrace |
   |---|---|---|
   | Řazení podkladových kalendářů | uchopený řádek se zvedne (o 3 % větší, stín), ostatní se pružně rozestoupí, po puštění dosedne | uchopení, slabé ťuknutí při každém přeskočení, dosednutí |
   | Přepínače | posun knoflíku jako dosud od systému | slabé ťuknutí, jiné pro zapnuto a vypnuto |
   | Uložení položky | na tlačítku se napíše fajfka stejným tahem | potvrzení slabší než u úkolu |
   | Chyba ve formuláři | pole se dvakrát krátce zachvěje, 320 ms | dvojité ťuknutí |
   | Panel dne v Kalendáři | zůstává | slabé ťuknutí, když tažení překročí mez zavření |

   Uložení nesmí zdržet: okno se zavírá stejně rychle jako dnes, fajfka se dopíše během zavírání.
4. **Kde nevibrovat**: přepínání stránek, posouvání, obyčejná tlačítka, otevření položky, tichá synchronizace, Kalendář po zešednutí (nic tam neubíhá). Podržení řádku už vibruje ze systému, nezdvojovat.
5. **Jedno místo**: `LogoVibration` rozšířit na společnou třídu vibrací aplikace, která jako dosud respektuje systémové vypnutí odezvy na dotyk. Časy a tvar fajfky počítá čistá funkce času (obdoba `logoFrame` v `logic/Logo.kt`), aby šla testovat a převzít ve widgetech. V klidu se nic nepřekresluje.
   - **Tři úrovně podle toho, co telefon umí**, zjistit jednou při startu. Pohyb na obrazovce je ve všech stejný a vibrace nikdy není jediný nositel informace.

     | Telefon | Odškrtnutí | Tikání, řazení, přepínače |
     |---|---|---|
     | umí potřebné jemné prvky (`areAllPrimitivesSupported`) | celá skladba | vše |
     | neumí, ale má vlastní přesné cvaknutí (`areEffectsSupported(EFFECT_CLICK)` vrátí `YES`) | jedno `EFFECT_CLICK` v okamžiku rány | bez tikání; u ostatních jen uchopení a puštění při řazení |
     | ostatní, typicky obyčejný motorek | jedno `EFFECT_CLICK`, systém použije svou náhradu | nic |
     | bez vibrací | nic | nic |

   - Synchronizaci srovnat se stejnou tabulkou: rozjezd jen v první úrovni, rána ve všech kromě poslední (tak to dnes je).
   - V ladicím sestavení jde úroveň vynutit, aby se daly projít všechny i na jednom telefonu. Rozhodování o úrovni pokrýt testem.
6. S vypnutými animacemi v systému se stav změní hned a přijde jen jeden úder.
7. V `rozhodnuti.md` nahradit pravidla o čekání 400 ms a vrácení 6 s po odškrtnutí (v AO), a upravit řádek „krátké přechody bez odskakování“: platí dál pro přechody, seznamy a okna; odškrtnutí, řazení a uložení mají vlastní pohyb podle této etapy.

Ověřit: testy tvaru fajfky v čase a toho, že vibraci spustí jen klepnutí; snímky Roborazzi v 0, 200, 340 a 800 ms, světle i tmavě, největší písmo; plynulost při rychlém odškrtání deseti úkolů. Skutečný pocit z vibrací posoudí jen uživatel na telefonu, v PR to uvést jako neověřené.

### AO · Stejné odškrtnutí ve widgetech na počítači

Plasma, GNOME, Cinnamon a Windows převezmou pohyb odškrtnutí z etapy AN (pero, zalití, kruh s paprsky, přeškrtnutí názvu), samozřejmě bez vibrací. Převezmou i **čekání 5 s s kruhem kolem políčka** a společný odjezd, ale jen v Úkolech. V otevřeném dni v Kalendáři hotové zůstává jako historie, stejně jako v aplikaci (AN): fajfka, rána a zešednutí bez časovače a odjezdu, vrátit jde kdykoliv.

- Nahrazuje dnešní zmizení po 400 ms a lištu „Vrátit zpět“ po odškrtnutí. Vrací se klepnutím na políčko přímo na řádku. Lišta zůstává jen pro smazání, kde řádek už není.
- U opakovaného úkolu lišta ukazovala další termín: napsat ho na čekající řádek místo data (stávající text `undo_next`).
- Odjezd počká, dokud je ukazatel myši nad čekajícím řádkem nebo na něm stojí výběr z klávesnice.
- Synchronizace během čekání řádek neodstraní ani neposune. Pravidlo, kdy jde vrátit, zůstává (podle obsahu, ne času).
- Délka 5 s je jedna společná konstanta v `logic.js`, Kotlinu a C#. Časovač běží jen při čekání, v klidu žádný.

Tvar v čase přidat do `logic.js` vedle `logoFrame`, shodně v C# a Kotlinu, hlídat ve sdílených případech. Barvy z prostředí, v klidu žádné překreslování, paměť nejvýš o 1 MB navíc proti stavu před etapou (změřit stejně jako v předchozí etapě animací). Widgety na telefonu řeší AP.

### AP · Plynulý pohyb ve widgetech na telefonu

Dnes se po klepnutí na logo ve widgetu jen vymění pootočené logo a fajfka, bez pohybu (záznam od uživatele, S25, verze 0.20.0). Cíl: stejná synchronizace a stejné odškrtnutí jako v aplikaci, plynule.

**Jak**: widget kreslí launcher, ale umí sám přehrát `AnimatedVectorDrawable` nastavený jako `indeterminateDrawable` prvku `ProgressBar`. Ten je v `RemoteViews` povolený a animaci sám spustí (ověřeno ve zdrojích AOSP, `ProgressBar.startAnimation` a `drawTrack`). Běží celá v launcheru plnou snímkovou frekvencí, bez posílání snímků z aplikace. Barva přes `setIndeterminateTintList` (Android 12+, naše minimum). Do Glance vložit přes `AndroidRemoteViews`. Nepřidávat knihovnu a neposílat bitmapy po snímcích.

1. **Nejdřív prototyp**: jen logo ve widgetu Agenda, ladicí sestavení pro uživatele. Launcher Samsungu se může chovat jinak než AOSP a v CI to ověřit nejde. Pokračovat až po jeho potvrzení. Když by se animace nespouštěla, zkusit `ViewFlipper` s `autoStart` a řadou obrázků; když neuspěje ani ten, zastavit a napsat to uživateli.
2. **Synchronizace** (Agenda, Týden): po klepnutí rozjezd a točení, po odpovědi rána s fajfkou a návrat do loga, bez spojení dobrzdění, zešednutí a přeškrtnutí. Tvar a časy z `logoFrame`; animace generovat skriptem, nekreslit ručně. Obě ručičky se smějí točit společně, protože jsou ve tvaru vyříznuté. Každý stav je vlastní rozvržení, aby se animace při změně stavu spustila od začátku.
   - Nová data a konec synchronizace poslat jednou aktualizací. Jiná aktualizace widgetu během točení ho nesmí restartovat.
   - Točení má konečný počet opakování (asi 60 s) a pak klidné logo: kdyby systém aplikaci ukončil, widget se nesmí točit navždy.
3. **Odškrtnutí** (Agenda): fajfka perem, rána, zešednutí a ubývající kruh jako jedna animace. Řádek po doběhnutí zmizí; odjezd doprava jen když ho launcher zvládne, jinak bez pohybu. Čekání sjednotit na 5 s (dnes 8), vrácení klepnutím zůstává. Další odškrtnutí prodlouží čekání všem jako v aplikaci; u starších řádků se obnoví jen kruh, ne rána.
   - Řádky seznamu launcher při posouvání skládá znovu: rána se nesmí přehrát podruhé. Raději klidný zešednutý stav bez kruhu.
   - Řádek se odstraní i po ukončení aplikace systémem (záloha přes WorkManager jako dnes, smí se o chvíli opozdit).
4. **Bez vibrací**: Android vibrace z aplikace na pozadí zahazuje (`IGNORED_BACKGROUND`), neobcházet jiným druhem vibrace.
5. S vypnutými animacemi v systému se ukáže rovnou výsledný stav. Náhled ve výběru widgetů zůstává klidný.
6. V `rozhodnuti.md` nahradit řádek „Widgety na telefonu jen střídají obrázky loga“ a zapsat, co z toho launcher zvládl.

Ověřit: testy tvarů proti `logoFrame`, snímky Roborazzi klidných stavů, velikost APK před a po. Plynulost, spotřebu a chování při posouvání posoudí uživatel na telefonu, v PR uvést jako neověřené.

### AQ · Widgety na počítači: kalendář se posouvá jako v aplikaci

Cíl: záložka Kalendář v Plasmě, GNOME, Cinnamonu a Windows se **plynule posouvá po týdnech** a chová se stejně jako Kalendář v aplikaci. Listování po celých měsících se ruší. Interaktivní návrh: [design/desktop/kalendar-posouvani.html](design/desktop/kalendar-posouvani.html) (schválený uživatelem; chování, rozvržení i zakulacení brát z něj, písmo, barvy a ovládací prvky zůstávají z prostředí). Předloha: `ui/CalendarScreen.kt`. Nejdřív dokončit v Plasmě a dát uživateli vyzkoušet, pak převést jinam.

1. **Posouvání**
   - Jeden souvislý pás týdnů, 53 týdnů zpět i dopředu (jako `WEEKS_AROUND`). Otevře se s dnešním týdnem nahoře.
   - Touchpad a dotyk: obsah plynule sleduje pohyb se setrvačností a dosedne na začátek týdne. Kolečko myši: jeden zub je jeden týden, animovaně; rychlé otáčení se sčítá a pohyb se neseká ani nevrací. Myši s jemným kolečkem se chovají jako touchpad.
   - ‹ ›, Page Up a Page Down plynule dojedou na týden, kterým začíná předchozí nebo další měsíc. Název měsíce, klepnutí na už otevřenou záložku Kalendář a Home vrátí na dnešní týden; zdaleka se většina cesty přeskočí (jako `glideTo`).
   - Šipky chodí po dnech a týdnech, pohled se posune jen o tolik, aby byl den vidět. Enter den otevře.
   - Posun na konci pásu nesmí přejít na jiný prvek ani na plochu. S vypnutými animacemi se pohled přesune hned.
2. **Týden** jako v aplikaci
   - Název měsíce nahoře je podle čtvrtka horního týdne, přepne se v polovině týdne a prolne se. Dny ostatních měsíců jsou tlumené a barva se mění plynule.
   - Nad prvním dnem je zkratka měsíce a nad týdnem s prvním dnem výraznější čára. Pod pondělím je číslo týdne (`weekNumber`, ISO). Texty převzít ze `shared/i18n`, nepřidávat kopie.
   - Nejvýš tři řádky názvů a „+N“ podle `fitWeek`, proběhlé a hotové vybledlé.
   - Týdny mají stejnou výšku a v klidu je vidět jen celý počet týdnů. Výška se odvodí z místa (v návrhu zhruba 106 px na týden s názvy), při změně velikosti widgetu zůstane nahoře stejný týden. GNOME a Cinnamon mají pevnou výšku, widget při posouvání nemění velikost.
   - Malý widget má dál tečky, bez čísel týdnů a zkratek. Rozhoduje skutečné místo.
   - **Zakulacení podle návrhu je schválené a závazné** („takto to je perfektní“), stejné ve všech čtyřech widgetech: pruhy a „+N“ 4 px, zvýraznění dne pod myší 7 px, dnešek a otevřený den jako plný kruh, pole „Přidat na…“ 9 px, horní rohy panelu dne 14 px jako karta. Pruh, který pokračuje z minulého nebo do dalšího týdne, má na té straně rovný okraj až ke kraji. Hodnoty držet na jednom místě (`look.js` a obdoby), ne jako kopie. Zaoblení samotné karty zůstává podle prostředí.
3. **Otevřený den** jako v aplikaci
   - Panel kalendář nad sebou neztmaví a neblokuje: dá se dál posouvat a klepnutí na jiný den jen plynule vymění obsah panelu. Opakované klepnutí na stejný den, ×, Esc nebo stažení panelu dolů ho zavře.
   - Otevřený den je v kalendáři označený kroužkem. Kdyby ho panel zakryl, jeho týden vyjede nahoru.
   - Hotové zůstává na svém místě podle času jako v aplikaci, ne na konci (`dayRows`), takže se po odškrtnutí nic neposune.
   - Pole „Přidat na…“, formulář i detail události zůstávají. Rozepsaný text v poli se při přepnutí dne neztratí.
4. **Pravidla a výkon**
   - Výpočty (pořadí týdnů, měsíc podle horního týdne, cíl skoku na měsíc) jen v `logic.js` a shodně v C#, se sdílenými případy. `monthWeeks` odstranit, pokud ho nic jiného nepoužívá.
   - Vytvářet jen týdny na obrazovce a několik kolem ní (Plasma `ListView`, Windows virtualizace; v GNOME a Cinnamonu řádky recyklovat), nikdy všech 107. Při posouvání nic nepočítat znovu, pokud se data nezměnila. V klidu žádné překreslování.
   - Změřit `desktop/tests/memory.py` a `windows/memory.ps1` před a po, nejvýš o 1 MB navíc.
   - Příchozí synchronizace ani půlnoc nesmí posunout pohled.
5. **Dokumentace**: v `rozhodnuti.md` nahradit řádek „Kalendář ve widgetech ukazuje celý měsíc, ne plynulé týdny“ a větu o kolečku, upravit `architektura.md`, návody čtyř widgetů, README a kalendář v `design/desktop/widgety.html`. Výběr data ve formuláři (`MonthGrid`) zůstává po měsících.

Ověřit: kolečko, touchpad i klávesnice ve skutečné Plasmě, přechod přes Nový rok a týden 53, změna velikosti při posunutém pohledu, otevření dne dole na obrazovce, `de`, `el` a `fi`. Do PR tabulka „chování × widget“ a co zůstalo neověřené.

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
