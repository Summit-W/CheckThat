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
