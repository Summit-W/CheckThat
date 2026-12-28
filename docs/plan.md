# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · Android: sdílení do CheckThatu · zkratka pro rychlé přidání (všechny desktopy) · Plasma: políčko a datum na střed řádku · Android: Material You všude · widget Týden s pruhy přes víc dní · server a desktopy: barva z palety a pořadí podkladových kalendářů · Android: barva podkladového kalendáře podle tapety · Android: výběr, mazání a řazení podkladových kalendářů · Android: jedno odsazení a zakulacení · Android: kulatá dlaždice synchronizace · Android: plynulé přechody v celé aplikaci. Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Každá etapa = jedna větev a jeden PR.

### W · Formální texty v celé aplikaci a widgetech

Cíl: všechny texty zní jako v seriózním softwaru. Pravidla jsou v [CONTRIBUTING.md](../CONTRIBUTING.md#writing-texts) a platí i pro každý další text.

1. **Čeština** (`shared/i18n/cs.json`): projít všechny texty `widget.*` i `app.*`, ne jen ty v tabulce. Klíče a `{zástupky}` zůstávají, `recognize` se nemění (rozpoznává, co píše uživatel).
2. **Angličtina** (`en.json`) podle stejných pravidel, je předlohou pro ostatní jazyky.
3. **Zbylých 32 jazyků**: formální oslovení tam, kde je v softwaru daného jazyka běžné (německy Sie, francouzsky vous); kde se v rozhraních běžně tyká (např. severské jazyky), zůstává místní zvyk. Pryč s hovorovými výrazy, první osobou a polidšťováním.
4. Texty mimo `shared/i18n`, které uživatel vidí: najít a opravit (`strings.xml`, metadata widgetů, popis pro F-Droid, server a instalátory anglicky).
5. `node shared/i18n/generate.mjs`, všechny testy. Snímky obrazovek česky a v `de,fi,el`: nic se neořezává a nepřetéká.

Směr pro češtinu (stejné texty sjednotit mezi aplikací a widgety):

| Klíč | Dnes | Nově |
| --- | --- | --- |
| `app.connectIntro` | Připoj se ke svému serveru CheckThat. | CheckThat ukládá data na vašem vlastním serveru. Pro pokračování zadejte údaje pro připojení. |
| `app.serverAddressHint` | IP adresa nebo název i s portem, případně https://… | IP adresa nebo název serveru včetně portu, případně https://… |
| `app.deviceToken`, `widget.token` | Token zařízení | Přístupový token |
| `widget.token_help` | Token vytvoříš na serveru: … | Token vytvoříte na serveru příkazem: … |
| `app.notAnAddress` | Tohle není adresa serveru | Neplatná adresa serveru |
| `app.cannotReach` | Server nejde zastihnout. Je adresa správně a je server dostupný z téhle sítě? | Server není dostupný. Zkontrolujte adresu a připojení k síti. |
| `app.tokenRejected` | Server token nepřijal | Neplatný přístupový token |
| `app.failed` | Nepovedlo se: {message} | Operace se nezdařila: {message} |
| `app.syncing` | Synchronizuji… | Probíhá synchronizace… |
| `app.pending`, `widget.waiting` | Čeká: {n} / čeká na odeslání: {n} | Neodeslané změny: {n} |
| `app.batteryHint` | Aby připomínky chodily včas: … | Pro včasné doručení připomínek povolte běh na pozadí: … |
| `app.connectFirst` | Otevři aplikaci a připoj server | Server není připojen. Otevřete aplikaci. |
| `app.needsServer` | Server není k zastižení. Zkus to znovu, až bude spojení. | Server není dostupný. Opakujte akci po obnovení připojení. |
| `app.writeTitle` | Napiš název | Zadejte název |
| `app.writeWhatAndWhen` | Napiš, co a kdy | Zadejte název a termín |
| `app.whatAndWhen` | Co a kdy | Název a termín |
| `app.turns`, `widget.will_be` | bude {n} | {n}. narozeniny |
| `app.backgroundIntro` | Události z cizích kalendářů (.ics) se zobrazují vedle tvých položek… | Události z externích kalendářů (.ics) se zobrazují společně s vašimi položkami a jsou určeny pouze ke čtení. Kalendáře jsou uloženy na serveru a dostupné na všech zařízeních. |
| `app.calendarError_name_taken` | Kalendář s tímhle názvem už je | Kalendář s tímto názvem již existuje |
| `app.calendarError_too_large` | Kalendář je moc velký | Kalendář překračuje povolenou velikost |
| `widget.not_configured` | Widget ještě nezná server | Server není nastaven |
| `widget.not_configured_help` | Doplň adresu serveru a token… | Zadejte adresu serveru a přístupový token v nastavení widgetu. |
| `widget.shortcut_taken` | {shortcut} už používá něco jiného, zvol jinou | Zkratka {shortcut} je již obsazena. Zvolte jinou. |
| `widget.plasma_description` | Otevřené úkoly z tvého CheckThat serveru | Otevřené úkoly ze serveru CheckThat |
| `app.widgetAgendaDescription` | Co tě čeká, s odškrtáváním | Přehled nadcházejících položek s možností dokončení |

`app.turns` a `widget.will_be` se dnes používají i pro ostatní odpočty s rokem (`kind` „other“). Ty dostanou vlastní text „{n}. výročí“; změnit společně v `Countdowns.kt`, `logic.js` a `Rules.cs` včetně `shared/logic-cases.json`.

### X · Stejné záhlaví hlavních stránek a dlaždice podkladových kalendářů

Návrh všech obrazovek X–Z: [`design/android/nastaveni.html`](design/android/nastaveni.html). Pořadí W → X → Y → Z; vydat až po Y, do té doby otevírá ozubené kolo dnešní „Server a token“. Nové texty podle [pravidel](../CONTRIBUTING.md#writing-texts), ve všech 34 jazycích.

1. **Jedna komponenta záhlaví** (`ui/Header.kt`) pro Agendu, Kalendář i Odpočty, žádné kopie rozměrů. Vzorem je Agenda: nadpis 30 sp/700 na 31,5 dp od kraje, řádek vysoký 50 dp, pod ním podtitulek 15 sp, dlaždice 44 dp s mezerou 8 dp, poslední končí 31,5 dp od pravého kraje. Dnes je nadpis v Kalendáři 28 sp a v Kalendáři a Odpočtech asi o 6 dp výš než v Agendě. Při přepnutí stránky se nesmí pohnout nadpis, podtitulek ani dlaždice Nastavení.
2. **Obsah záhlaví**

   | Stránka | Nadpis | Podtitulek | Dlaždice |
   | --- | --- | --- | --- |
   | Agenda | Agenda | Pondělí 28. prosince (nebo stav připojení jako dnes) | synchronizace, Nastavení |
   | Kalendář | měsíc | rok | podkladové kalendáře, Nastavení |
   | Odpočty | Odpočty | nejbližší odpočet; prázdný řádek téže výšky, když žádný není | Nastavení |

   Měsíc i rok se mění prolnutím jako dnes. Vedle dlaždic se musí vejít i dlouhé názvy měsíců (`el`, `fi`, `uk`): podle potřeby zmenšit písmo, neořezávat.
3. **Zrušit nabídku ⋮** v Agendě včetně položky Synchronizovat; odstranit `ic_more`, `app.moreOptions` a další texty, které tím osiří.
4. **Ikona podkladových kalendářů** `ic_calendar_link` (kalendář s řetízkem, varianta A), tah 1,8 jako ostatní:
   `M19,11V7.5A2.5,2.5 0,0 0,16.5 5H6a2.5,2.5 0,0 0,-2.5 2.5V17A2.5,2.5 0,0 0,6 19.5h2.8M3.5,9.5H19M8,2.8v4M14.5,2.8v4` a `M14.9,19.6h-1a2.6,2.6 0,0 1,0 -5.2h1M18.1,14.4h1a2.6,2.6 0,0 1,0 5.2h-1M15,17h3`.
   Jen pro podkladové kalendáře; `ic_calendar` zůstává stránce Kalendář a widgetu Týden.
5. **Tlačítko Dnes zrušit** bez náhrady na obrazovce. Klepnutí na už otevřenou stránku ve spodní liště plynule vrátí: Kalendář na dnešní týden a zavře panel dne, Agendu a Odpočty na začátek seznamu. Z velké dálky nejdřív skočit poblíž a dojet posledních pár týdnů, ať posun netrvá dlouho. Akci pojmenovat pro čtečku obrazovky.
6. **Obrazovka Podkladové kalendáře**: záhlaví podstránky (dlaždice Zpět 44 dp, nadpis 22 sp, podtitulek „Zobrazeno 3 ze 4“), karty na 8 dp od kraje se zakulacením 12 dp, tlačítko přidání stejně široké jako karty. Bez kalendářů velká ikona, vysvětlení a tlačítko. Popisek pod seznamem uvádí, že pořadí určuje prioritu zobrazení v kalendáři i ve widgetech. Výběr, mazání a řazení fungují jako dnes, záhlaví výběru drží stejnou výšku.
7. **Návody**: `deploy/README.md` a `android/README.md` popisují cestu Agenda → ⋯ → Background calendars; nahradit cestou přes dlaždici v Kalendáři. Projít i snímky obrazovek v README.

Testy: `SpacingTest` porovná polohu nadpisu, podtitulku a dlaždice Nastavení na všech třech stránkách; `AppRootTest` klepnutí na otevřenou stránku a cestu k podkladovým kalendářům; snímky česky a v `de,fi,el`.

### Y · Nastavení místo „Server a token“

1. **Stránka Nastavení** z ozubeného kola na všech hlavních stránkách. Záhlaví podstránky z etapy X, pod ním skupiny v kartách (8 dp od kraje, zakulacení 12 dp, dělicí čáry uvnitř). Řádek má ikonu, název a pod ním skutečnou hodnotu; klepnutí a zvýraznění podle `tile()`.
2. **Server**: Připojeno a čas poslední synchronizace, nebo „Server není dostupný“ s postupem a počtem neodeslaných změn, nebo odmítnutý token. Stav bere ze stejného `SyncStatus` jako dlaždice v Agendě, ať si neodporují.
3. **Widgety na ploše**: zatím jen „Přidat widget na plochu“ (`requestPinAppWidget`, výběr ze tří widgetů; skrýt, když to launcher neumí). Zbytek doplní etapa Z.
4. **Připomínky**
   - Běh na pozadí: `isIgnoringBatteryOptimizations`; při omezení vysvětlení a tlačítko Povolit. Nahrazuje `app.batteryHint`.
   - Vypnutá oznámení nebo chybějící povolení přesných budíků ukázat stejně, jinak by připomínky mlčky nechodily.
   - Výchozí připomínky odpočtů: sem se přesune karta z Odpočtů i s dialogem, který je doplní odpočtům bez připomínek.
   - Zvuk a vibrace: systémové nastavení kanálu oznámení.
   - Stavy se po návratu ze systémového nastavení obnoví (`ON_RESUME`).
5. **O aplikaci**: Jazyk (systémové nastavení jazyka aplikace, od Androidu 13; na starším řádek skrýt), Verze (aplikace z balíčku, server z `/api/v1/health`; nedostupný server neukazovat jako chybu), Zdrojový kód a licence.
6. **Podstránka Server**: adresa, přístupový token „Uložen v tomto zařízení“ s tlačítkem Změnit, „Uložit a ověřit“. Změna adresy nesmí vyžadovat nový token; nic se neuloží, dokud ověření neprojde. Token se nikdy nezobrazuje. Pod tím skupina Data s řádkem **Kopie dat** podle `mirrors` z `/api/v1/health`, bez názvů složek a cest:
   - všechny v pořádku: „Aktuální na 2 dalších umístěních“ (tvary množného čísla),
   - žádná: „Nenastaveno. Doporučuje se ukládat kopii na další disk.“, klepnutí otevře kapitolu Live copies v návodu,
   - některá selhala: „Kopii se nepodařilo uložit na 1 z 2 umístění“ a čas poslední úspěšné; stejné upozornění ukáže i řádek Server v Nastavení, ať není schované,
   - nedostupný server: naposledy známý stav se neukazuje jako aktuální.
7. **První spuštění jako průvodce**, který provede celým zprovozněním. Stejné záhlaví podstránky, ukazatel kroku a hlavní tlačítko vždy dole na stejném místě; mezi kroky plynulý přechod, Zpět nic nesmaže, rozepsané hodnoty přežijí otočení i odchod z aplikace (token se do stavu neukládá).
   - **Úvod**: aplikace potřebuje spuštěný server; přehled tří kroků. „Server je již spuštěn“ přeskočí na krok 2.
   - **Krok 1, spuštění serveru**: říká, *co* spustit, ne jediný způsob *jak*. Nahoře údaje kontejneru pro libovolné prostředí (obraz `ghcr.io/summit-w/checkthat-server` ke zkopírování, port 16384, časové pásmo `TZ=…` ke zkopírování s textem „Nastavte své časové pásmo. Hodnota je navržena podle telefonu.“ a uložení dat s textem „Umístění dat zvolte podle svého prostředí. Důrazně se doporučuje ukládat kopii také na jeden nebo více dalších disků. Možnosti popisuje soubor docker-compose.yml.“). Konkrétní cesty aplikace nenavrhuje, vysvětlují je komentáře v `deploy/docker-compose.yml`. Stejné doporučení dát i na začátek `deploy/README.md`, dnes jsou živé kopie až v druhé půlce. Obsah se posouvá, tlačítko zůstává dole. Pod nimi sbalené „První použití Dockeru · Jeden z možných postupů“ pro toho, kdo Docker nastavuje poprvé: odkaz na instalaci, příkazy ke zkopírování a Odeslat příkazy do počítače (systémové sdílení textu spolu s odkazem na návod). Dole Podrobný návod (`deploy/README.md`) s popiskem „Na GitHubu, v angličtině“. Časové pásmo všude, i ve sdíleném textu, bere aplikace z telefonu (`ZoneId.systemDefault()`), Praha je v návrhu jen ukázka:

     ```bash
     mkdir checkthat && cd checkthat
     curl -fsSLO https://raw.githubusercontent.com/Summit-W/CheckThat/main/deploy/docker-compose.yml
     echo "TZ=Europe/Prague" > .env
     docker compose up -d
     ```

     Kvůli tomu v `deploy/docker-compose.yml` nahradit pevné pásmo za `TZ: ${TZ:-UTC}` a stejný postup dát do `deploy/README.md`; úprava souboru přestane být nutná. Návod i tam uvést údaji kontejneru a Compose podat jako jednu z možností. Ověřit příkazy na čistém stroji.
   - **Krok 2, adresa a zabezpečení**: „Ověřit spojení“ zavolá `/api/v1/health` bez tokenu, takže špatná adresa se pozná hned a ne až s tokenem. Chyba řekne, co zkontrolovat (běh serveru, stejná síť nebo VPN, port).
   - **Krok 3, ověření přístupu**: příkaz `docker exec checkthat checkthat token create phone` s poznámkou, že platí pro Docker a výchozí název kontejneru, a pole pro token.
   - **Dokončení**: oznámení, běh na pozadí a přidání widgetu; nic z toho není povinné. Dotaz na oznámení se přesune sem z prvního otevření agendy (`AskForNotifications`), ať přijde s vysvětlením.
8. **Zabezpečení spojení**: pod adresou serveru, v prvním spuštění i na podstránce Server, karta se štítem a trvalým textem „Za zabezpečení spojení odpovídá provozovatel serveru. Důrazně se doporučuje používat CheckThat pouze v místní síti, prostřednictvím zabezpečeného tunelu (VPN) nebo přes HTTPS.“ (jeden klíč v `shared/i18n`).
   - První spuštění (krok 2): v kartě zaškrtávací pole „Beru na vědomí“, bez něj je Ověřit spojení neaktivní. Potvrzuje se jednou na zařízení; kdo aplikaci už má připojenou, potvrzení neuvidí.
   - Widgety (Plasma, GNOME, Cinnamon, Windows): stejný text u adresy v nastavení. Při první instalaci ho anglicky ukážou `install.sh` a `install.ps1` a počkají na potvrzení. Přeinstalace a automatické aktualizace se neptají; bez terminálu (skript, CI) se text jen vypíše a instalace pokračuje.
   - README: tři doporučené cesty (místní síť, VPN, HTTPS proxy) stejnými slovy jako aplikace. Příklad s Caddy už je v `deploy/README.md`, jen na něj odkázat; doplnit tam, že certifikát podepsaný sám sebou aplikace nepřijmou.
   - HTTPS proxy už funguje (ověřeno v prosinci 2026: synchronizace, token a kalendáře přes TLS proxy). Přidat test serveru přes `httptest.NewTLSServer` s `httputil.ReverseProxy`, včetně adresy s cestou (`https://example.com/checkthat`), a v sadě pro Android připojení na `https://`.
9. Přechody mezi stránkami plynulé jako ostatní (`screenChange`), systémové Zpět vrací o jednu úroveň.

Testy: všechny stavy řádků (připojeno, nedostupný server, omezený běh, vypnutá oznámení), změna adresy s ponechaným tokenem proti skutečnému serveru, snímky česky a v `de,fi,el`.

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
