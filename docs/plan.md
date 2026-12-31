# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · Android: sdílení do CheckThatu · zkratka pro rychlé přidání (všechny desktopy) · Plasma: políčko a datum na střed řádku · Android: Material You všude · widget Týden s pruhy přes víc dní · server a desktopy: barva z palety a pořadí podkladových kalendářů · Android: barva podkladového kalendáře podle tapety · Android: výběr, mazání a řazení podkladových kalendářů · Android: jedno odsazení a zakulacení · Android: kulatá dlaždice synchronizace · Android: plynulé přechody v celé aplikaci · formální texty ve všech jazycích · stejné záhlaví hlavních stránek · Nastavení a průvodce prvním spuštěním · jednotný vzhled widgetů · Plasma: obyčejný widget na ploše místo karty v rohu · pravidla formuláře, vrácení a měsíce společná s aplikací · widgety na počítači: celý formulář, opakování, vrácení a Nastavení uvnitř · widgety na počítači: záložka Kalendář · widgety na počítači: správa podkladových kalendářů, 16 pevných barev · viditelnost úkolů a podkladových kalendářů všude · Android: přejíždění mezi stránkami · návody ověřené proti aplikaci, stejná osnova pro čtyři widgety. Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Každá etapa = jedna větev a jeden PR. Pořadí AJ, AK, AM, AL: hlavní stránka přijde poslední, protože popisuje stav po AJ, její snímky mají mít logo z AK a tabulka paměti hodnoty po AM. Písmeno AI je vynechané, pletlo by se.

**Slučování**: další etapa začíná až po sloučení předchozí, vždy z aktuálního `main`. PR předat ke sloučení, až projde CI, větev nemá konflikty a popis uvádí, co je ověřené a co ne. Slučuje a vydává uživatel. Etapy AJ, AK a AM hlavní stránku ani její snímky nemění, to udělá AL; mění jen návody, kterých se týkají.

### AJ · Obecný název zařízení a zrušení CHECKTHAT_PUBLIC_URL

Cíl: žádný příkaz nepředepisuje konkrétní název zařízení a server nemá nastavení, které slouží jen k doplnění textu.

1. **Zrušit `CHECKTHAT_PUBLIC_URL` úplně**, bez náhrady a bez mostu:
   - `server/main.go`: funkce `publicURL` a její komentář; `placeholderURL` zůstane jako konstanta.
   - `server/cli.go`: `token create` vypíše příkazy vždy s `http://<server>:<port>` a pod nimi větu, že se má nahradit adresou serveru. Závorka o nastavení v compose zmizí, podmínka také.
   - `deploy/README.md` (řádek tabulky Settings) a `deploy/docker-compose.yml` (komentář i zakomentovaný řádek).
   - Kontrola: `git grep -nE 'PUBLIC_URL|publicURL'` nic nenajde mimo tento plán a archiv. Kdo má proměnnou nastavenou, tomu server běží dál a ignoruje ji.
   - Hlavičky `X-Forwarded-*` s tím nesouvisejí a zůstávají, instalátor z nich dál pozná vlastní adresu.
2. **Název zařízení**: místo `phone` a `laptop` všude `device-name`.
   - V návodech kurzívou. Blok kódu ohraničený ``` kurzívu neumí, proto `<pre><code>… <i>device-name</i></code></pre>`. Bez lomených závorek: zkopírovaný příkaz by jinak shell pochopil jako přesměrování. Pod prvním výskytem věta „Replace *device-name* with a name of your choice.“
   - Soubory: `deploy/README.md` (create, revoke, delete), `android/README.md`, `desktop/README.md`, `desktop/gnome/README.md`, `desktop/cinnamon/README.md`, `windows/README.md` (instalace i odinstalace). V prostém textu, tedy v komentáři `deploy/docker-compose.yml` a v nápovědě příkazu `checkthat`, `<device-name>`.
   - Ukázky výstupu (`checkthat status`, `token list`) a testy smějí mít vymyšlené názvy.
   - Nápověda ve widgetech (`token_help`) a hlášení instalátoru už obecný název mají, nemění se.
3. **Aplikace, průvodce krok 3** podle [design/android/nazev-zarizeni.html](design/android/nazev-zarizeni.html): `TOKEN_COMMAND` v `SetupScreen.kt` končí `device-name`, v příkazu i v textu kurzívou (čtečka obrazovky ho čte normálně). Kopírování vloží prostý text `… token create device-name`, který je platný i bez úpravy.
   - `tokenNote` rozdělit na dva odstavce: „Replace device-name with a name of your choice. The token is shown only once.“ a „The command applies to Docker and the default container name; adjust it otherwise.“ Ve všech 34 jazycích, `device-name` se nepřekládá. Potom `node shared/i18n/generate.mjs`.
   - Příkaz se nesmí oříznout ani v `de`, `el`, `fi` a s velkým písmem.
4. Rozhodnutí obou bodů zapsat do `rozhodnuti.md`, upravit `architektura.md`, pokud se jich týká.

Ověřit: testy serveru (výstup `token create`), snímky kroku 3 v `cs,en,de,fi,el`, vykreslení kurzívy v náhledu PR na GitHubu.

### AK · Logo v aplikaci a widgetech, nová animace synchronizace

Cíl: jeden znak, který je vidět v aplikaci i ve všech widgetech a zároveň slouží jako tlačítko synchronizace. Schválený návrh, jde spustit klepnutím: [design/logo/logo-a-synchronizace.html](design/logo/logo-a-synchronizace.html). Předloha tvaru: [design/logo/logo.svg](design/logo/logo.svg).

**Znak**: plný kotouč, ze kterého jsou vyříznuté hodinové ručičky ve tvaru L. Delší ručička prořezává okraj, takže kotouč je zároveň písmeno C. V síti 24 × 24: kruh se středem 12;12 a poloměrem 8,6, výřez `M11.6 7.9V12.3H23`, tloušťka 3, oblé konce. Výřez je opravdu průhledný, ne přebarvený, aby fungoval na každém pozadí.

1. **Animace** (stejná všude, čísla jsou konstanty v návrhu):
   Vzorem je příprava easter eggu Androidu 17: napětí roste a skončí jednou ranou.
   - **Nabíjení po klepnutí** (nejméně 2,1 s a dokud server neodpoví): dlouhá ručička se zkrátí a kotouč se uzavře. Ručičky se začnou točit, každá jinou rychlostí, a **zrychlují až do extrému** (konec asi 14 a 10 otáček za sekundu). Znak se přitom **čím dál víc klepe** a **světlá do bílé**, na konci se lehce stáhne jako před odpálením.
   - Při takové rychlosti by ostré ručičky na displeji poskakovaly nebo se zdánlivě točily pozpátku. Od poloviny nabíjení se proto kreslí rozmazaně: poloprůhledná výseč, kterou ručička za snímek urazí, a ostrá ručička slábne.
   - **Čekání na pomalý server** (v návrhu „Nekonečné čekání“): trvá, dokud nepřijde odpověď nebo nevyprší spojení. Není to smyčka, všechny hodnoty jsou plynulé funkce času, takže nemá šev. Světlo a klepání se jen pomalu nadechují (perioda 1,9 s), aby to nebylo úmorné. Ostré ručičky by při této rychlosti na 60 Hz displeji zdánlivě stály nebo couvaly, proto je během 0,2 s nahradí rozmazaný kotouč a dva chvosty, které se točí nejvýš 5 otáček za sekundu. Rána i brzdění musí umět navázat z kteréhokoli okamžiku.
   - **Rána** (úspěch): fajfka je tam **naráz, bez doběhu**. Bílý kotouč poskočí a pruží zpět, vyběhne z něj jeden kruh a krátké paprsky, barva se vrátí asi za 0,4 s. Bílý záblesk je jen jeden a jen v ploše znaku. Potom se fajfka pootočí o 45° zpět do loga.
   - Fajfka je celá uvnitř plného kotouče. Nesmí vzniknout otevřený kruh s fajfkou, která z něj vyčnívá, to je logo TickTicku.
   - **Telefon vibruje s animací**: slabé, houstnoucí ťukání při nabíjení a jedno silné při ráně (`VibrationEffect.Composition`, na zařízení bez podpory jen rána). Jen po klepnutí a jen když má systém odezvu dotyku zapnutou.
   - **Chyba nebo bez spojení**: žádná rána. Ručičky plynule **dobrzdí stále ve směru hodin** (asi 1,6 s), klepání i světlo přitom slábnou a obě se samy zastaví přesně v poloze loga. Nikdy se nevracejí proti směru. Brzdění navazuje na okamžitou rychlost bez cuknutí a začne z kteréhokoli místa nabíjení; výpočet je v návrhu (`brake`). **Až když stojí**, znak zešedne a přeškrtne se, teprve pak se ukáže text chyby. Při dalším klepnutí škrt zase zajede zpět. Počet čekajících změn a vykřičník zůstávají jako dnes.
   - **Synchronizace, kterou nikdo nespustil** a trvá přes 1 s: jen klidné otáčení ručiček a návrat do loga, bez klepání, světla, rány a vibrací. Efekt patří jen ke klepnutí.
   - Kruh a paprsky přesahují tlačítko: nesmějí se oříznout ani posunout okolí a nezachytávají klepnutí.
   - Pravidla, kdy se tlačítko hýbe, se nemění: tichá synchronizace do 1 s se neukáže, další klepnutí během animace se ignoruje. S animacemi vypnutými v systému se jen vystřídají stavy logo, fajfka, logo.
   - Výpočet polohy ručiček v čase napsat jednou v `logic.js` a shodně v Kotlinu a C#, společné případy do `shared/logic-cases.json`. Nahradit `SyncPose` v `SyncTile.kt`, stavový automat nechat. Smazat kreslení šipek a kruhu s fajfkou.
   - Překreslovat jen po dobu pohybu. V klidu nesmí widget brát procesor ani držet časovač; ověřit měřením.
2. **Aplikace**: logo v kulaté dlaždici v záhlaví Agendy místo šipek, v barvě `primary`. Dál na úvodní obrazovce průvodce, v prázdném seznamu (tlumeně) a jako malá ikona oznámení. „Telefon je připojen“ zůstává s fajfkou.
3. **Widgety na počítači** (Plasma, GNOME, Cinnamon, Windows): logo jako tlačítko vlevo od ozubeného kola, v barvě zvýraznění daného prostředí, popisek i text pro čtečky „Synchronizovat“, ovladatelné klávesnicí. **Řádek „Synchronizovat“ v Nastavení widgetu se ruší** ve všech čtyřech, logo je jediné ovládání. Co ukazoval, se přesune: čas poslední synchronizace do popisku loga („Synchronizovat · Synchronizováno 15:42“, i pro čtečky), chyba a stav bez spojení zůstávají v řádku se stavem ve widgetu, kde už jsou. Nepoužité texty a testy řádku smazat.
   - V záhlaví je málo místa. Názvy záložek se nesmí uříznout ani v `de`, `el`, `fi` v nejmenší velikosti widgetu: nejdřív zmenšit mezery, potom písmo záložek; když ani to nestačí, záložky se posouvají do stran. Logo a ozubené kolo jsou vidět vždy.
   - Ikona v panelu GNOME a Plasmy, ikona widgetu v seznamu widgetů (Plasma dnes používá systémovou `view-calendar-tasks`) a `CheckThat.ico` pro Windows.
4. **Widgety na telefonu**: logo jako tlačítko vpravo nahoře ve widgetu Agenda, v řádku prvního nadpisu, aby seznam nepřišel o místo; dotyková plocha aspoň 48 dp. Do Týdne a Odpočtů jen pokud nic nezmenší ani nepřekryje, jinak vynechat.
   - Widgety na ploše neumí libovolnou animaci, kreslí je launcher. Rána s paprsky tu nebude, cílem je roztočení a fajfka. Vyzkoušet na skutečném telefonu `ProgressBar` s vlastní animovanou kresbou (`AnimatedVectorDrawable`) přes `AndroidRemoteViews`. Když v One UI nefunguje spolehlivě, stačí vystřídat stavy logo, točení (statický snímek), fajfka, logo. Výsledek uvést v PR.
5. **Ikona aplikace**: adaptivní, barvy dál podle tapety, k ní vrstva `monochrome` pro tematické ikony. Znak se musí vejít do bezpečné zóny. Ikona pro F-Droid (`fastlane/…/icon.png`) v barvách projektu: plocha `#0f4a3c`, znak `#ff8250`.
6. **Políčka úkolů se nemění**, zůstávají podle prostředí.
7. **Úklid a dokumentace**: smazat osiřelé ikony, přepsat rozhodnutí o variantě E v `rozhodnuti.md`, `architektura.md` a návody widgetů (tlačítko v tabulce Controls). `design/android/synchronizace.html` označit jako nahrazený.

Ověřit: snímky všech fází v aplikaci i ve čtyřech widgetech, světlý i tmavý motiv, čitelnost v 16 px, `de,el,fi` v nejmenší velikosti, animace vypnuté v systému, odpověď serveru hned, za 3 s a žádná. Plynulost posoudit na skutečném zařízení.

### AM · Animace widgetů na počítači

Cíl: widgety na počítači se pohybují stejně plynule jako aplikace. Návrh, vlevo dnešní stav a vpravo cíl, ovládají se společně: [design/desktop/animace.html](design/desktop/animace.html).

Dnes animuje Plasma jen panel dne a řazení kalendářů, GNOME jen přechod do podstránky, Windows jen vyjetí panelu dne a Cinnamon nic.

1. **Co se hýbe**, stejně ve všech čtyřech widgetech:
   - **Odškrtnutí**: políčko se vyplní, fajfka se nakreslí (180–220 ms), text zešedne, řádek chvíli počká a sbalí se. Ostatní řádky dojedou na jeho místo. Totéž pozpátku u „Zpět“.
   - **Přidání, smazání, změna data**: řádek se rozbalí, sbalí nebo přejede na nové místo, i když změna přišla ze synchronizace.
   - **Záložky**: obsah přejede do strany podle směru, zvýraznění záložky se posune s ním. Měsíc v kalendáři stejně.
   - **Nastavení a podstránky** zprava, návrat doprava. **Panel dne** zdola.
   - **Skupiny úkolů** se rozbalují a sbalují, šipka se otočí. Lišta „Zpět“ vyjede a zajede.
   - **Najetí myší a stisk**: pozadí se rozsvítí za 120 ms, nic neposkakuje.
2. **Pravidla** jako na Androidu (`ui/Motion.kt`): změna 180 ms, objevení 280 ms, zmizení 200 ms, bez odskakování. Animace nikdy nebrání klepnutí a další vstup ji přesměruje. První zobrazení a otevření panelu GNOME neanimuje celý seznam. Délky na jednom místě v každém widgetu. Bez animací, když je má systém vypnuté.
3. **Prostředky prostředí, žádná knihovna**: Plasma `Behavior`, `Transition` a délky z `Kirigami.Units`; GNOME a Cinnamon `actor.ease()`; Windows `ImplicitAnimations` a přechody WinUI. Každý widget si nechává vzhled svého systému.
   - GNOME a Cinnamon dnes seznam při změně staví celý znovu. Musí najít řádek podle `id` a měnit jen rozdíl, jinak není co animovat. Totéž ověřit ve Windows.
4. **Paměť a procesor hlídat měřením**, před a po, se stejnými 60 úkoly, medián aspoň ze sedmi spuštění:
   - Paměť: Plasma, GNOME i Cinnamon nejvýš +2 MB, Windows nejvýš +3 MB.
   - V klidu nesmí přibýt žádná práce procesoru: žádný běžící časovač ani překreslování. Při animaci krátký nárůst nevadí.
   - Orientační předběžné měření v QML mimo Plasmu: animace řádků asi +0,7 MB, logo se synchronizací dalších asi +0,7 MB, v klidu rozdíl procesoru neměřitelný. Kdyby skutečnost limit překročila, uvést to v PR a neškrtat potichu.
   - Výsledky doplnit do tabulky paměti na hlavní stránce (AL).

Ověřit: testy widgetů (stav po animaci i přerušení uprostřed), rychlé odškrtnutí několika úkolů za sebou, synchronizace během animace, 200 úkolů, vypnuté animace. Plynulost posoudit na skutečném počítači, ne v CI.

### AL · Hlavní stránka repa

Cíl: stránka na úrovni nejlepších repozitářů. Sdělení: **lehký software s respektem k hardwaru a soukromí**, bez WebView. Schválený vzhled: [design/repo/hlavni-stranka.html](design/repo/hlavni-stranka.html), přesný text: [design/repo/README-navrh.md](design/repo/README-navrh.md), obrázek pro sdílení: [design/repo/nahled-odkazu.html](design/repo/nahled-odkazu.html). Návrhy ukazují dnešní snímky, ve výsledku budou nové podle bodu 2.

**Barvy projektu** (rozhodnuto): lahvová zelená `#0f4a3c` jako plocha a oranžová `#ff8250` jako doplněk, na zelené bílý text; na oranžové ploše jen tmavý text, bílý na ní není čitelný. Používají se jen navenek: README, obrázky, odznaky, ikona v obchodě. Aplikace a widgety dál berou barvy z tapety a ze systému.

**Logo** je hotové z etapy AK ([design/logo/logo.svg](design/logo/logo.svg)), na obrázcích oranžové na zelené.

1. **README.md** přepsat podle schváleného textu. První osoba v Acknowledgements je záměr autora, neměnit. Všechny odkazy a kotvy musí fungovat. Každé tvrzení ověřit proti kódu, co neplatí, opravit a uvést v PR. Ukázku `docker-compose.yml` spustit přesně tak, jak je na stránce; nesmí odporovat souboru `deploy/docker-compose.yml`.
2. **Snímky jednotné**: všechny **tmavé**, anglicky, se stejnými vymyšlenými úkoly, stejným pořadím skupin a stejným datem, ve stejném poměru stran a dvojnásobném rozlišení, bez okolí widgetu (panel GNOME, tapeta, černé okraje) a s průhlednými rohy.
   - Snímky vznikají v testech: Android (Roborazzi), Plasma, GNOME, Cinnamon a Windows (CI). Dnes má každý test jiný motiv i data. Připravit jednu sdílenou sadu dat a zvláštní snímek pro README, ať se kvůli němu nemění ostatní testy.
   - Na snímku Plasmy z testu chybí ozubené kolo i ikona kalendáře v poli, ve skutečném widgetu jsou. Náhradní `Kirigami.Icon` v `desktop/tests/qml-stubs` umí jen název z motivu, ne cestu k souboru (`Qt.resolvedUrl`), a v CI není sada ikon Breeze. Snímek pro README proto pořídit ve skutečné Plasmě (`test_plasma`), nebo obojí doplnit. Na každém snímku ověřit, že jsou vidět logo, ozubené kolo a kalendář v poli.
   - Windows tmavý snímek nemá vůbec: v úloze CI před spuštěním přepnout `AppsUseLightTheme` na 0. Snímky se nesmějí přebarvovat dodatečně.
   - Snímky pro README mají zvýraznění v oranžové projektu: Android přes ukázkovou paletu v testu (text na oranžové tmavý, tak jak ho dává Material You), widgety přes barvu zvýraznění daného prostředí, kde to jde.
   - Nahradit `docs/screenshots/` a zkontrolovat, co na ně odkazuje v podsložkách.
3. **Složený obrázek a ikona**: `docs/images/showcase.png` (1688 × 1280: uprostřed telefon, vlevo Plasma a GNOME, vpravo Cinnamon a Windows, nad každým widgetem bílá ikona a název prostředí, pozadí `#0f4a3c`, za telefonem velký oranžový znak). Rámečky, zaoblení i stíny musí být součástí jednoho obrázku, aby se na telefonu zmenšily spolu s ním; žádný widget na něm nesmí mít useknutý řádek, `docs/images/social.png` (1280 × 640, do 1 MB) a `docs/images/icon.png`. Vykreslit z HTML návrhů malým skriptem uloženým u nich, aby šly po změně vzhledu vytvořit znovu. Žádná nová závislost projektu.
   - **Ikony prostředí** jsou v [design/repo/ikony/](design/repo/ikony/) (barevné, čitelné na světlém i tmavém GitHubu), patří do `docs/images/os/`. Jsou i v popiscích čtyř widgetů pod tabulkou Platforms. Plasma, GNOME a Cinnamon jsou loga projektů ze sady Simple Icons, neupravovat jejich tvar.
   - **Windows má schválně obecnou ikonu okna a slovo „Windows“**, ne logo: Microsoft na použití loga vyžaduje licenci. Nenahrazovat ho logem.
4. **Paměť změřit, ne odhadnout.** Čísla na stránce musí mít zdroj:
   - GNOME a Cinnamon (chybí): rozdíl PSS (paměť procesu včetně poměrné části sdílené) procesu `gnome-shell` / `cinnamon` bez widgetu a s ním, po ustálení, medián aspoň z pěti měření se stejnými daty. Stejně ověřit Plasmu.
   - Windows: vlastní paměť procesu (CI ji už vypisuje, 57–58 MB). Server: `docker stats` v klidu a po zátěži.
   - Hodnoty zaokrouhlit nahoru, postup popsat v `architektura.md`. Kdyby GNOME nebo Cinnamon vyšly vysoko, napsat skutečnost a v PR na to upozornit. Neuvádět srovnání s jinými programy.
5. **Stejné sdělení i jinde**: `fastlane/…/full_description.txt` a `short_description.txt` (limit 80 znaků), úvody návodů v podsložkách. U požadavků všude „or newer“. V `android/README.md` je hlavní způsob instalace stažení APK z posledního vydání; Obtainium jen jedna věta s odkazem jako možnost pro automatické aktualizace, bez postupu.
6. **Soubory pro komunitu** (anglicky, stručně, formálně):
   - `SECURITY.md`: podporovaná je poslední verze, hlášení přes GitHub → Security → Report a vulnerability, neuvádět osobní e-mail.
   - `.github/ISSUE_TEMPLATE/`: hlášení chyby (verze, část, prostředí, postup, očekávaný a skutečný stav, upozornění nevkládat tokeny a osobní data) a návrh funkce s odkazem na rozsah projektu; `config.yml`.
   - `.github/pull_request_template.md`: co a proč, jak ověřeno, dotčené části, texty podle CONTRIBUTING.
   - Do `CONTRIBUTING.md` pravidlo: názvy PR anglicky, protože se z nich skládají poznámky k verzím.
7. **Staré větve**: vypsat vzdálené větve se zavřeným PR a předložit uživateli seznam. Smazat **až po jeho výslovném souhlasu**. Větev bez PR nebo se změnami, které nejsou v `main`, uvést zvlášť a nemazat.
8. **Co nastaví uživatel na GitHubu** (připravit mu přesné texty do popisu PR):
   - About → Description: „Lightweight, self-hosted tasks, calendar and countdowns for one person. Android app and native widgets for KDE Plasma, GNOME, Cinnamon and Windows. No WebView, no telemetry.“
   - About → Topics doplnit: `gnome-shell-extension`, `cinnamon-desklet`, `winui3`, `windows`, `lightweight`, `privacy` (celkem nejvýš 20).
   - Settings → General: Social preview (`docs/images/social.png`), vypnout Wiki a Projects, zapnout Automatically delete head branches.
   - Settings → Security: zapnout Private vulnerability reporting (dnes vypnuté, `SECURITY.md` na něj odkazuje).
9. **Obnova stránky před každým vydáním.** Navázat na ruční workflow `prepare-release.yml`, které už zakládá větev `verze-X.Y.Z` a PR. Ne při každé změně: jedna sada obrázků na vydání stačí a historie repa zbytečně neroste.
   - **Snímky**: workflow najde úspěšný běh CI na posledním commitu `main` (tam běží všechny úlohy), stáhne z něj artefakty se snímky Androidu, Plasmy, GNOME, Cinnamonu a Windows a skriptem z bodu 3 z nich složí `docs/screenshots/`, `showcase.png`, `social.png` a snímky pro F-Droid ve `fastlane/`. Změněné obrázky přidá do PR s verzí. Když běh nebo některý snímek chybí, workflow skončí srozumitelnou chybou a PR nezaloží; nikdy nepoužije potichu starý snímek. Potřebné oprávnění jen `actions: read` navíc.
   - **Stálý výsledek**: snímky mají pevné datum, data i písma. Obrázek se nahradí jen při viditelném rozdílu, ne kvůli vyhlazování hran; malý práh určit podle dvou běhů bez změny kódu.
   - **Údaje**: krátký skript porovná README se zdroji a při neshodě workflow zastaví s výpisem: nejnižší verze Androidu, GNOME, Cinnamonu a Windows, počet jazyků, ukázka `docker-compose.yml`, odkazy a kotvy uvnitř repa. Text sám nepřepisuje. Odznak verze se obnovuje sám.
   - **Paměť**: Windows porovnat s hodnotou, kterou vypisuje CI. Plasmu, GNOME a Cinnamon připomene popis PR, když se od posledního vydání změnila jejich složka.
   - **Popis PR** vypíše, které obrázky se změnily, a připomene přečíst text stránky: nové nebo zrušené funkce skript nepozná. Pravidlo do `CLAUDE.md`: etapa, která mění funkci nebo požadavky uvedené v README, upraví text README ve stejném PR; obrázky nechá na přípravu vydání.
   - **Pojistka ve vydání**: příprava uloží vedle obrázků verzi a commit, ze kterého vznikly. `release.yml` ve stávající kontrole značky odmítne vydání, když verze nesedí nebo když se od toho commitu změnil vzhled aplikace či widgetů, a napíše, jak to napravit.
   - Sociální náhled GitHub přes API nahrát nejde: když se `social.png` změní, popis PR připomene nahrát ho ručně.
   - Popsat v `CONTRIBUTING.md` → Releases a v `architektura.md`. Vyzkoušet na větvi nanečisto, bez skutečného vydání.

Ověřit: náhled README na větvi ve světlém i tmavém motivu GitHubu a na telefonu, diagram Mermaid, odznaky, kotvy, odkazy. Po dokončení smazat `docs/design/repo/README-navrh.md` (platí skutečné README).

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
