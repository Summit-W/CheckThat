# CheckThat – rozhodnutí

Co bylo rozhodnuto a proč, aby se to znovu neotevíralo bez důvodu. Nejnovější nahoře v každé oblasti. Jak je co udělané, popisuje [architektura.md](architektura.md); podrobnosti etap jsou v [archiv/](archiv/).

## Celý projekt

| Kdy | Rozhodnutí | Proč |
| --- | --- | --- |
| 2026-12 | Vzhled je jednotný v celém projektu: změna vzhledu, ikony, barvy, odsazení, pohybu nebo názvu na jednom místě se v téže etapě promítne do všech souvisejících částí. Jeden význam má všude stejnou ikonu i název; widgety na desktopu si nechávají vzhled svého prostředí. | Přání uživatele, klíčový požadavek. |
| 2026-12 | Všechny texty pro uživatele jsou formální a neosobní: vykání, název a pod ním skutečná hodnota, žádné hovorové výrazy ani polidšťování. Pravidla v `CONTRIBUTING.md` → Writing texts, závazná pro každou změnu i pro návrhy obrazovek. | Přání uživatele, klíčový požadavek: seriózní aplikace má mít seriózní texty jako ostatní software. |
| 2026-12 | README (i v podsložkách) jen anglicky, české kopie zrušené; screenshoty v README anglicky s vymyšlenými daty z testů (`docs/screenshots/`), testovací data GNOME, Cinnamonu, Windows a snímku Plasmy jsou proto anglicky. Interní dokumentace (`docs/`) zůstává česky. | Přání uživatele; jedna verze se neopomene aktualizovat. |
| 2026-12 | Dependabot jednou měsíčně pro Go, Docker, Gradle, NuGet a GitHub Actions; menší a opravné verze v jednom PR na ekosystém, hlavní verze zvlášť. | Aktuální závislosti bez záplavy PR. |
| 2026-12 | Aplikace a widgety mluví 34 evropskými jazyky (nad milion mluvčích v Evropě, srbština cyrilicí, plus irština) podle jazyka systému, jinak anglicky; widgety mají i ruční volbu. Server a instalátory jen anglicky; první instalace na Windows upozorní, že chvíli potrvá. Všechny texty mají jeden zdroj `shared/i18n/<jazyk>.json`, `generate.mjs` z něj píše texty pro všechny platformy a hlídá úplnost; množná čísla a řadové číslovky podle CLDR, u dnů v týdnu i s rodem. | Přání uživatele; jeden zdroj, aby se překlady mezi platformami nerozešly. |
| 2026-12 | Rozpoznávání v textu nové položky umí jen dnes, zítra, pozítří (v jazyce aplikace a anglicky) a čas nebo rozsah časů; dny v týdnu a data ne. | Spolehlivé ve všech jazycích bez skloňování. |
| 2026-12 | Migrační kód („mosty“ ze starších verzí) dostane v komentáři verzi nebo podmínku, po které se smaže, a zapíše se do [plan.md](plan.md). | Most z verze 0.4 zůstal v repu dlouho po tom, co ho nikdo nepotřeboval. |
| 2026-12 | Žádné webové rozhraní. | Zbytečná zátěž; aplikace a widgety stačí. |
| 2026-12 | Widget na každém prostředí nativně (Plasma, GNOME, Cinnamon, Windows), žádný webview ani společný multiplatformní program (varianta se Slintem zamítnutá). | Má vypadat jako součást prostředí a být lehký. |
| 2026-11 | Veřejně pod MIT (přezdívka Summit-W), čistá historie gitu, angličtina + čeština podle jazyka systému, dál pro jednoho uživatele, libovolná síť (http i https). Poděkování abdullah-a8 (původní TickTick widget). | Zveřejnění po úklidu. |
| 2026-11 | Jedno repo pro server, Android i desktopy; jedna verze pro všechno. | Jednoduché vydávání a jeden release. |

## Synchronizace

| Kdy | Rozhodnutí | Proč |
| --- | --- | --- |
| 2026-12 | Server neznámá pole v JSON (synchronizace, kalendáře) ignoruje; do verze 0.15.2 je odmítal chybou 422. | Aplikace se aktualizuje nezávisle na serveru: novější by u staršího serveru dostala odmítnuté všechny záznamy s novým polem a o změny přišla. |
| 2026-12 | Jiný server (Android, Windows): data se stáhnou znovu, neodeslané změny zůstanou a odejdou na nový server. Adresy se porovnávají bez koncového lomítka a velikosti písmen. Plasma a GNOME drží kopii a frontu pro každý server zvlášť. | Žádná změna se nesmí ztratit kvůli překlepu nebo stěhování serveru; je to stále tentýž uživatel. |
| 2026-12 | Když server odmítne změnu záznamu, který má, klient v tomtéž kole stáhne vše od nuly a jeho verze přepíše tu odmítnutou (Android, desktop, Windows). | Jinak by klient ukazoval verzi, kterou server nikdy nepřijal, a ostatní zařízení jinou. Odmítnutí je vzácné, celé stažení nevadí. |
| 2026-12 | Opakování se všude počítá v časovém pásmu zařízení, ne v pásmu položky (`tz`); Android se přizpůsobil desktopu a Windows. `logic-cases.json` má položku z New Yorku. | JavaScript v Plasmě (Qt V4) nemá `Intl`, jiné pásmo než svoje spočítat neumí; hlavní je, aby se všichni shodli. |
| 2026-12 | Při konfliktu rozhodují hodiny serveru: čas změny z budoucnosti server uloží jako svůj aktuální čas a uložený čas z budoucnosti bere při porovnání jako „teď“. | Zařízení s hodinami napřed (třeba rok 2099) by jinak vyhrálo každý další konflikt navždy. |
| 2026-12 | Místní kopie upraveného záznamu si nechá `rev` (bez něj jde jen na server, `forServer`); odmítnutý záznam se z kopie maže, jen když ho server nikdy neměl (`rev` chybí). Chyba, kterou pravidla nečekala (nečitelná odpověď, databáze), končí synchronizaci jako chyba, ne „synchronizuji“ navždy. | Desktop a Windows dřív `rev` při úpravě zahodily, takže odmítnutá úprava existujícího úkolu ho z widgetu smazala. |
| 2026-12 | Klient ukládá kopii a překresluje / přeplánovává (Android: alarmy a widgety) jen po synchronizaci, která něco přinesla. Desktopy drží v kopii jen otevřené záznamy, Android maže smazané (hotové drží pro historii kalendáře). Fronta nad 1000 záznamů jde po dávkách. | Desktop synchronizuje každou minutu a skoro vždy beze změn; zbytečné zápisy na disk a práce na baterii. |
| 2026-12 | Plasma a GNOME sdílejí i postup synchronizace (`syncWith` v `logic.js`), ne jen pravidla. | Stejný kód byl dvakrát a obě kopie měly stejnou chybu (prázdná hláška o odmítnutí). |
| 2026-12 | Data na serveru mají `data_id`; obnova ze zálohy dá nové a klienti pak kopii zahodí a stáhnou vše znovu. | Po `restore` zůstávaly v zařízeních položky, které záloha neměla. |
| 2026-12 | Časy změn zůstávají na celé vteřiny; každá nová verze záznamu má pozdější `updated_at` než předchozí (`stampAfter`). Stejný čas a stejný obsah = opakované odeslání bez nového `rev`. | Dvě změny v jedné vteřině se ztrácely; jedno pravidlo místo tří obejití. Milisekundy by změnily formát dat. |
| 2026-12 | Pravidla všech klientů se kontrolují proti `shared/logic-cases.json` (Windows všechna, Android ta, která sdílí). Popisky opakování smí mít každá obrazovka vlastní. | Pravidla ve čtyřech jazycích se jinak tiše rozejdou. |
| 2026-11 | Vyhrává poslední zápis (`updated_at`), mazání jen přes `deleted_at`, jedno společné `rev`, fronta změn v každém klientovi. API se mění jen přidáváním. | Jednoduché, funguje offline, zařízení se aktualizují v různou dobu. |
| 2026-11 | Desktop se synchronizuje každou minutu (jen změny), Android při otevření, po změně a ~15 min. Bez SSE a bez push serveru. | Levné a stačí; okamžité změny mohou přijít později. |
| 2026-11 | Opakování vlastních položek počítají klienti (položka drží nejbližší nesplněný výskyt, odškrtnutí ji posune); úprava mění celou řadu. Opakování podkladů rozbaluje server. | Jako TickTick; klienti pak nemusí umět EXDATE / RECURRENCE-ID. |

## Server a distribuce

| Kdy | Rozhodnutí | Proč |
| --- | --- | --- |
| 2026-12 | Podkladové kalendáře jde stahovat i ze soukromých adres (LAN, `localhost`); server je neblokuje. | Kalendáře z domácí sítě (Nextcloud, NAS) mají fungovat; adresu může zadat jen zařízení s platným tokenem. |
| 2026-12 | CI APK nepodepisuje (podpis jen ve vydání); vydání odmítne commit, na kterém CI neprošlo; workflow mají jen nutná oprávnění (zápis jen úloha, která vydává). Úlohy CI říkají, které testy musí opravdu běžet (`CHECKTHAT_REQUIRE`, `CI=true` u testů proti serveru): chybějící nástroj tam test shodí, místo aby se přeskočil. | APK podepsané vydávacím klíčem z kteréhokoli commitu do main by si telefon vzal jako aktualizaci; zelená úloha, která nic neotestovala, by klamala. |
| 2026-12 | Zip pro Windows není v image; server si ho stáhne z GitHub releasu své verze a ověří SHA-256 zabudovaný v binárce. Bez internetu jde zip vložit ručně. | Image ~18 MB místo ~80 MB pro všechny, i bez Windows. Instalace i verze zůstávají vázané na vlastní server. |
| 2026-11 | Desktopové widgety (Linux i Windows) se instalují a aktualizují z vlastního serveru, ne z GitHubu; Android přes Obtainium z GitHub releasů. | Žádný GitHub token na počítači; verze widgetu odpovídá serveru. |
| 2026-11 | Obyčejné HTTP na portu 16384; šifrování řeší VPN nebo reverse proxy. Android povoluje cleartext. | Server bývá v domácí síti nebo za VPN. |
| 2026-11 | Go + SQLite bez C, image `FROM scratch`, co nejméně RAM a CPU. | Lehkost (Python verze brala ~52 MB RAM). |
| 2026-11 | Živé kopie do libovolných složek z compose (`/mirrors/*`), denní historie 14 dní, obnova jedním příkazem. | Data na víc místech bez další služby. |
| 2026-11 | Každé zařízení má vlastní token (čtení i zápis), jde zneplatnit samostatně. | Ztracené zařízení se odpojí bez dopadu na ostatní. |

## Položky, odpočty a podklady

| Kdy | Rozhodnutí | Proč |
| --- | --- | --- |
| 2026-12 | Odpočet, který není narozeninami, ukazuje se známým rokem „{n}. výročí“ místo „každý rok“ (v seznamu na všech platformách i v připomínce). V roce samotné události a bez roku zůstává „každý rok“; ve widgetu na telefonu je jen název. Jazyky bez jednoduché řadové číslovky mají počet let. | Uvedený rok se dřív u ostatních odpočtů nikde neukázal. |
| 2026-12 | Formální oslovení mají jazyky, kde je v softwaru běžné (de, es, fr, sk, hu, …). Místní zvyk zůstává v severských jazycích, italštině, nizozemštině a galicijštině; texty tam ale nemluví o „tvém“ serveru. | Vykání by tam působilo cize. |
| 2026-12 | Barva podkladového kalendáře může být i odvozená z tapety telefonu: server uloží skutečnou `color` (libovolné `#RRGGBB`) a k ní `palette` (místo 1–16). Bez `palette` platí dál jen osm pevných barev; samotná `color` z ní udělá zase pevnou. | Kalendář má všude stejnou barvu a widgety na počítači nic nepřepočítávají; starší aplikace fungují beze změny. |
| 2026-12 | Pořadí podkladových kalendářů (`position`) drží server a mění se najednou (`PUT /api/v1/calendars/order`). Při stejném čase jsou první vlastní položky, pak kalendáře podle pořadí, pak název. | Uživatel si řekne, co je důležitější; dvě zařízení se nemůžou rozejít. |
| 2026-12 | Obnova kopíruje jen sloupce, které záloha má; ostatní zůstanou výchozí a pořadí kalendářů se doplní podle stáří. | Záloha ze starší verze by jinak po každém novém sloupci nešla obnovit. |
| 2026-11 | Podkladové kalendáře (.ics z adresy nebo souboru) ukládá server, jsou jen pro čtení, neodškrtávají se, nemají připomínky. Pevná sada 8 barev, modrá zůstává vlastním položkám. | Rozvrh, směny a svátky vedle vlastních položek. |
| 2026-11 | Vlastní položky jsou vždy vidět, nikdy schované za podkladem. Podklad v agendě jen v denních oddílech (dnes + 7 dní), nikdy mezi Prošlými ani v Později, nepočítá se do čísel. | Rozvrh by agendu zaplavil. |
| 2026-12 | Widget Agenda na Androidu má vedle viditelnosti úkolů vlastní viditelnost podkladů (skryté / dnes a zítra / dnes, zítra a 7 dní / vše); „vše“ řadí pozdější podklady po měsících jako úkoly. Rozsah úkolů podklady neovlivňuje. Aplikace a desktopy dál ukazují podklady na týden. | Při „Vše“ widget dřív podklady za týden potichu vynechal; uživatel si rozsah volí sám. |
| 2026-11 | V kalendáři aplikace zůstává historie (proběhlý podklad i odškrtnuté ztlumené, nepřeškrtnuté); widgety proběhlé a odškrtnuté skrývají. | Kalendář slouží i jako přehled, widget jako seznam toho, co zbývá. |
| 2026-11 | Proběhlé časované položky se samy neodškrtávají, zůstávají mezi Prošlými. | Jako v TickTicku. |
| 2026-11 | Časovaná položka má začátek i konec s datem a časem, i přes více dní (so 8:00 → ne 16:00). | Akce přes víkend. |
| 2026-11 | Výchozí připomínky odpočtů 3 dny předem a v den v 9:00; datum bez známého roku se ukládá s rokem 2000. | Narozeniny. |
| 2026-11 | Bez seznamů, tagů, priorit, podúkolů, příloh; kdyby byly potřeba, přidají se migrací. | Nepoužívají se. |

## Android

| Kdy | Rozhodnutí | Proč |
| --- | --- | --- |
| 2026-12 | Android: krátké přechody bez odskakování (změna 180 ms, objevení 280 ms, zmizení 200 ms, posun nejvýš 12 dp, jen panel dne vyjíždí celý). Nikdy nebrání klepnutí, další vstup je přesměruje. Bez knihovny; s vypnutými animacemi v systému se vše přepne hned. Widgety beze změny (kreslí je launcher). | Přání uživatele: nic nemá skákat ani zdržovat. |
| 2026-12 | Hlavní stránky mají stejné záhlaví s nejvýš dvěma dlaždicemi, Nastavení je vždy poslední. Nabídka ⋮ a tlačítko Dnes se ruší; na dnešek vrací klepnutí na otevřený Kalendář ve spodní liště. Podkladové kalendáře mají vlastní dlaždici v Kalendáři s ikonou kalendáře s řetízkem. Podstránky mají menší nadpis (22 sp). Návrh `design/android/nastaveni.html`. | Přání uživatele: záhlaví byla každé jinak vysoko; Dnes jako ikona se pletlo s podkladovými kalendáři, jako plovoucí tlačítko rušilo. Delší názvy podstránek se ve velkém písmu nevejdou. |
| 2026-12 | Pod nadpisem Odpočtů je první odpočet, který teprve přijde („Další: Nový rok za 4 dny“); dnešní už stojí v čele seznamu. Seznam podkladových kalendářů je do načtení prázdný, výzva k připojení se ukáže až se skutečně prázdným seznamem. | Podle návrhu; výzva by jinak při každém otevření problikla. |
| 2026-12 | Synchronizaci ukazuje v Agendě kulatá dlaždice se šipkami (varianta E, `design/android/synchronizace.html`): po klepnutí se točí aspoň 1 s, fajfka jen po úspěchu. Tichá synchronizace do 1 s se neukáže vůbec, ani číslo čekajících změn. Změny odmítnuté serverem se berou jako chyba (vykřičník). Opuštění obrazovky synchronizaci nepřeruší. | Štítek s textem problikával a měnil šířku; krátká odpověď nebyla vidět. |
| 2026-12 | Android: jedno odsazení všech řádků a dlaždic (8 dp ven, 23,5 dp dovnitř, zakulacení 12 dp, návrh `design/android/odsazeni.html`). Měří se k viditelnému okraji, ne k oblasti pro prst. Výjimky: den v mřížce, textová pole, kolečka, tlačítka a rohy listů. V panelu dne je začátek vlevo nahoře a konec vpravo dole. | Přání uživatele; obsah dřív někde končil přímo na hraně označení. |
| 2026-12 | Podkladové kalendáře se na Androidu mažou jen ve výběru (podržení karty), ne ve formuláři. Mažou se po jednom; co server nesmazal, zůstane vybrané s důvodem, už smazaný jinde se bere jako hotový. Pořadí se ukáže hned a při chybě vrátí. V týdnu má pozice kalendáře přednost před délkou události. | Mazání na jednom místě; uživatel řazením říká, co má zůstat vidět. |
| 2026-12 | Podkladový kalendář může mít barvu z tapety (16 míst, výběr „Material You“ vedle „Pevných barev“). Telefon porovnává jen svou poslední paletu, ne barvu ze serveru; poprvé (nová instalace) si ji jen zapamatuje a nic neposílá. Server bez palet dostane nejbližší pevnou barvu. | Dva telefony s různou tapetou by se jinak přepisovaly dokola. Tóny samotných palet jsou vlastním položkám moc podobné, proto odvozené odstíny. |
| 2026-12 | Widget Týden má vícedenní položku jako jeden pruh s názvem jen na začátku, stejně jako kalendář aplikace (společné pravidlo `fitWeek`). Pruh v posledním řádku, který zasahuje do dne s „+N“, se skryje celý a počítá se do „+N“ ve všech svých dnech. | Tři štítky téže akce vypadaly jako tři akce; dřív takový pruh v kalendáři aplikace v ostatních dnech zmizel beze stopy. |
| 2026-12 | Barvy aplikace se skládají z palet systému (`system_accent*`, `system_neutral*`), ne přes `dynamicDarkColorScheme()`. Pevné barvy mají jen podkladové kalendáře; stav synchronizace, ikony odpočtů, widgety i ikona aplikace jsou z palety. Vlastní položky mají v kalendáři aplikace `primary` jako ve widgetu Týden. | Od Androidu 14 čte Material 3 hotové role a ty Samsung nechává modré bez ohledu na tapetu; aplikace pak měla jinou barvu než widgety. |
| 2026-12 | Připomínky zmeškané při vypnutém telefonu se po startu (jen `BOOT_COMPLETED`; po skoku hodin je AlarmManager doručí sám) ukážou, nejvýš 6 h zpátky: od posledního plánování (`planned_at`), které se posune s každou zazvoněnou připomínkou. | Připomínka nesmí potichu zmizet; starší by po probuzení jen obtěžovaly. |
| 2026-12 | Sdílený text otevře předvyplněnou Novou položku, neukládá se sám. Předmět (e-mail) je název, jinak první řádek; název max. 100 znaků (zkrácený s „…“), celý řádek pak zůstane v poznámce. | Uživatel vidí, co vznikne, a může upravit datum; delší název by se v agendě a widgetech nevešel, nic se neztratí. |
| 2026-12 | Gradle 9, AGP 9 (vestavěný Kotlin), `compileSdk` 37.2, targetSdk zůstává 35. R8 připnuté na 9.6.1 v `android/build.gradle.kts`. | Nové Compose chce API 37.1+, to umí až AGP 9. R8 9.5.29 z AGP 9.5.3 náhodně mění mapování (a tím otisk v `classes.dex`), build pak není reprodukovatelný. |
| 2026-12 | Zvýšení verze před vydáním dělá ručně spouštěný workflow „Prepare release“ (větev a PR); verze se dál nezapisuje při vydání ani do `main` přímo. | Vydání tak zůstává jedno PR a jeden release na webu; tag ukazuje na commit, který verzi už obsahuje, a nic nepíše do `main` mimo PR. |
| 2026-12 | Verze aplikace je ve zdrojích (`android/version.properties`, `versionCode` = X·10000 + Y·100 + Z), ne jen v tagu; zvyšuje se v PR před vydáním a release workflow kontroluje, že sedí s tagem. | F-Droid zjišťuje verzi ze zdrojů u tagu; výpočet kódu z tagu jeho dokumentace nepopisuje. |
| 2026-12 | F-Droid reprodukovatelně: postaví aplikaci z tagu a vydá naše APK podepsané klíčem uživatele (`AllowedAPKSigningKeys`), takže Obtainium a F-Droid jsou zaměnitelné. Build bez `dependenciesInfo` a `vcsInfo`, pevné Gradle (s SHA-256), AGP a build-tools; CI to ověřuje dvěma buildy v různých složkách (`apksigcopier compare`). Release APK bez klíče zůstane nepodepsané (dřív ladicí klíč). Popis pro F-Droid (fastlane) jen anglicky. | Jedna aplikace, jeden klíč, bez přeinstalace; jako F-Droid staví i nepodepsaný build. |
| 2026-11 | Kalendář se posouvá plynule po týdnech se zachycením na začátku týdne, ne po měsících; tlačítko Dnes. | Přehlednější než stránkování. |
| 2026-11 | Widgety začínají na 4×2 a jdou roztáhnout jen dolů; ve výchozím stavu průhledné. | Jako současné TickTick widgety. |
| 2026-11 | Barvy podle tapety (Material You). | Vypadá jako systém. |
| 2026-11 | Připomínky plánuje telefon (AlarmManager), žádný ntfy. | Funguje offline. |

## Desktop

| Kdy | Rozhodnutí | Proč |
| --- | --- | --- |
| 2026-12 | Plasma: zaškrtávací políčko (u podkladů proužek) i datum jsou svisle uprostřed celého řádku, i když má úkol popisek; dřív byly v úrovni názvu. GNOME, Cinnamon a Windows zůstávají. | Přání uživatele; stejně to mají řádky odpočtů. |
| 2026-12 | Plasma widget se v CI načítá i ve skutečné Plasmě (`plasmawindowed` bez obrazovky v kontejneru Fedory, test `desktop/tests/test_plasma.py`); `containmentMask` na `PlasmoidItem` se nastavuje přes `Binding`, ne zápisem v QML. | Verze 0.15.0 se v Plasmě 6 nenačetla (`PlasmoidItem.containmentMask` v QML zápisu Plasma odmítá), harness s náhradami modulů Plasmy to nepoznal. Fedora má aktuální Plasmu, Ubuntu na runnerech ne. |
| 2026-12 | Windows: nová verze po aktualizaci převezme spouštění po přihlášení, nabídku Start a Nastavení → Aplikace až po minutě bez pádu. Pád v té minutě spustí znovu verzi předtím a novou označí (`versions/.failed-<verze>`), aby se nestahovala každou hodinu. | Vadná verze nesmí nechat uživatele bez widgetu (dřív se už po přihlášení nespustil žádný). Pád v nativním kódu tím chycený není, zůstane ale aspoň spouštění staré verze po přihlášení. |
| 2026-12 | Plasma: hostitel karty v rohu si nechá velikost i místo a pouští myš na plochu přes prázdnou `containmentMask` (na sobě; na obalu `AppletContainer` jen mimo režim úprav). Karta v rohu se ukáže až se známou obrazovkou hostitele. | Plasma u widgetů na ploše ignoruje maximální velikost a `visible: false` přepisuje; v režimu úprav musí jít hostitel přesunout a odebrat, po vypnutí rohu se na jeho místě ukáže celá karta. |
| 2026-12 | Cinnamon: obsah karty je kód rozšíření pro GNOME převedený při balení (`cinnamon-desklet.sh`), ne vlastní kopie; úpravy se vysouvají uvnitř karty jako v GNOME, ne v modálních dialozích. Klávesnici si karta bere jen při psaní (`pushModal`), Esc nebo klik mimo ji vrací. | Jedna kopie kódu pro obě prostředí; desklet nemá vlastní okno. |
| 2026-12 | Cinnamon: nastavení v okně Cinnamonu (`settings-schema.json`), popisky v jiném jazyce přes `settings-override.json`, který desklet sám zapíše z `logic.js` podle jazyka; poprvé se sám přesune do pravého horního rohu; po změně motivu ho Cinnamon načte znovu. | Nativní nastavení bez překladových souborů; Cinnamon neumí přebarvit text karty za běhu. |
| 2026-12 | Zkratka pro rychlé přidání je všude Meta/Super/Win+Ctrl+T (Win+Shift+T i Win+Alt+T má Windows 11 obsazené). Otevře jen pole pro přidání nad okny; přidání nebo Esc ho vrátí. Ve Windows se zkratka píše textem. | Jedna zkratka na všech platformách; klávesa Win v poli by se dostala k Windows. |
| 2026-12 | Windows: .NET 10 (LTS do 11/2028) místo .NET 8. | Podpora .NET 8 skončila v listopadu 2026; aplikace si runtime nese s sebou, uživatelé ho dostanou běžnou aktualizací. |
| 2026-12 | Windows: WinUI 3, samostatná složka (bez MSIX), okno bez rámečku v pravém horním rohu pod ostatními okny. | Nativní vzhled bez podpisového certifikátu. |
| 2026-12 | GNOME: rozšíření Shellu (ikona v liště + nabídka), Cinnamon: desklet. Sdílejí `logic.js` přes varianty z balicího skriptu, kopie se ručně neudržují. | Nativně v každém prostředí, jedna logika. |
| 2026-11 | Plasma: plasmoid, ne samostatný program; bez vlastních motivů, barvy a písmo z Plasmy. V rohu obrazovky mírně odsazený, následuje přepnutí obrazovky. | Vypadá jako ostatní widgety Plasmy. |
| 2026-11 | Desktop umí přidat a upravit název, datum, čas, připomínku a popisek; opakování jen zobrazuje (nastavuje se na telefonu); štítky ani přílohy ne. Odpočty nepřipomíná. | Rychlé přidání je hlavní účel widgetu; připomínky řeší telefon. |
| 2026-12 | Jazyk podle systému nebo zvolený v nastavení widgetu; instalátor jazyk neurčuje (`--place` ho vrátí na systémový). | Instalátor je jen anglicky, volba patří k widgetu. |
