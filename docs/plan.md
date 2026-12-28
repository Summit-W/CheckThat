# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · Android: sdílení do CheckThatu · zkratka pro rychlé přidání (všechny desktopy) · Plasma: políčko a datum na střed řádku · Android: Material You všude · widget Týden s pruhy přes víc dní · server a desktopy: barva z palety a pořadí podkladových kalendářů · Android: barva podkladového kalendáře podle tapety · Android: výběr, mazání a řazení podkladových kalendářů · Android: jedno odsazení a zakulacení · Android: kulatá dlaždice synchronizace · Android: plynulé přechody v celé aplikaci · formální texty ve všech jazycích · stejné záhlaví hlavních stránek. Podrobnosti etap v [archiv/](archiv/).
## Další etapy

Každá etapa = jedna větev a jeden PR.

Návrh všech obrazovek Y–Z: [`design/android/nastaveni.html`](design/android/nastaveni.html). Pořadí Y → Z; vydat až po Y, do té doby otevírá ozubené kolo dnešní „Server a token“. Nové texty podle [pravidel](../CONTRIBUTING.md#writing-texts), ve všech 34 jazycích.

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
