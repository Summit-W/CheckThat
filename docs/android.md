# CheckThat pro Android – zadání

Navazuje na [navrh.md](navrh.md) (architektura, datový model, synchronizace, rozhodnutí). Vzhled je odsouhlasený v [android-design/](android-design/) – HTML návrhy z canvasu, otevřít v prohlížeči. Barvy jsou jen ukázka: aplikace bere barvy z tapety (Material You).

## Pevná pravidla

- Android 12+ (`minSdk 31`, Material You).
- Kotlin, Jetpack Compose + Material 3, Glance pro widgety, Room, WorkManager, AlarmManager. Žádné další velké knihovny.
- Server bývá v domácí síti nebo za VPN po HTTP → povolený cleartext (network security config), https funguje taky.
- Synchronizace stejná jako u desktopu: `GET/POST /api/v1/sync` (viz `server/api.go`, `desktop/plasmoid/contents/code/logic.js` – outbox, last-write-wins, restart při vráceném `rev`). Logiku převzít, ne vymýšlet znovu.
- Proběhlé položky s časem zůstávají, dokud se neodškrtnou.
- Čeština (angličtina jako druhý jazyk podle systému je bonus, ne nutnost).
- **Widgety:** výchozí velikost všech je **4×2**, roztahovat jen svisle (4×3, 4×4, …). `targetCellWidth=4`, `targetCellHeight=2`, `resizeMode=vertical`, obsah se podle výšky přizpůsobí (víc řádků). Ve výchozím stavu průhledné; nastavení widgetu podle `nastaveni-widgetu.html`.
- Lehké: žádná služba běžící pořád na pozadí.

## Etapy (každá v nové konverzaci)

**A – základ** (navrh.md krok 5) ✅ hotovo, vydáno ve v0.6.0, běží na telefonu – návod v [android/README.md](../android/README.md)
1. `android/` Gradle projekt (wrapper commitnutý), balík `cz.checkthat`.
2. První spuštění: adresa serveru + token. Room cache + outbox, sync při otevření, po změně a WorkManagerem ~15 min.
3. Obrazovka Agenda (`agenda.html`): skupiny po dnech, odškrtnutí, spodní navigace (Kalendář/Odpočty zatím prázdné).
4. Nová položka (`nova-polozka.html`): rozpoznání data/času z textu, Celý den, Začátek/Konec, připomínka, poznámka. Opakování může být jen zobrazené.
5. Widget Agenda 4×2 s odškrtáváním a tlačítkem +.
6. Připomínky: přesné alarmy (`USE_EXACT_ALARM`/`SCHEDULE_EXACT_ALARM`), obnovení po restartu, notifikace s „Hotovo“.
7. CI: unit testy + sestavení podepsaného APK; release workflow přiloží APK k releasu (pro Obtainium). Podpis z GitHub Secrets `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, alias `checkthat`.

**B – zbytek** (navrh.md krok 6) ✅ hotovo včetně bonusu (bod 8), běží na telefonu. Postupně v tomto pořadí, nejdřív to, co vadí při každodenním používání:
1. **Opakování** (`rrule`, iCalendar): rozvinout výskyty v agendě, widgetu i připomínkách (ne jen uložené datum). Odškrtnutí opakované položky posune na další výskyt, neuzavře celou řadu. Nastavení v Nové položce (Nikdy / Denně / Týdně / Měsíčně / Ročně, případně vlastní). Stejně i v desktop widgetu (`logic.js`) – teď tam odškrtnutí opakované položky z TickTicku zavře celou řadu.
2. **Úprava a smazání položky:** klepnutí na řádek v agendě otevře stejný formulář jako Nová položka (předvyplněný), v něm Smazat (`deleted_at`). Změny jdou přes outbox jako ostatní.
3. **Připomínky:** v oznámení „Odložit“ (např. 10 min / 1 h), klepnutí na oznámení otevře danou položku.
4. **Kalendář** (`kalendar.html`): měsíc + seznam vybraného dne.
5. **Odpočty** (`odpocty.html`): synchronizace odpočtů (`countdowns` ze sync API, zatím se v aplikaci ignorují), obrazovka seřazená podle zbývajících dní, výchozí připomínky 3 dny předem v 9:00 a v den v 9:00.
6. **Widgety Odpočty a Týden** (`widgety.html`): 4×2, roztažitelné jen dolů, průhledné, nastavení jako u Agendy.
7. **Widgety obecně:** náhled ve výběru widgetů (`previewLayout`/`previewImage`); přepnutí dne o půlnoci i bez sítě (alarm/práce bez síťové podmínky jen na překreslení widgetu, ne sync); ve widgetu Agenda možnost odškrtnutí krátce vrátit (odškrtnutá položka chvíli zůstane přeškrtnutá).
8. Bonus: angličtina podle jazyka systému. ✅

Jak je B udělané (pro další práci):
- Opakovaná položka má v `start` svůj nejbližší nesplněný výskyt (jako TickTick). Odškrtnutí ji posune na další výskyt po odškrtnutém dni (u `COUNT` sníží počet), poslední výskyt položku uzavře. Agenda ukáže uložený výskyt (i prošlý) a další výskyty od dneška na 7 dní; kalendář a widget Týden všechny výskyty v zobrazeném období; připomínky se plánují pro jednotlivé výskyty. Podporované části RRULE: `FREQ` (DAILY/WEEKLY/MONTHLY/YEARLY), `INTERVAL`, `COUNT`, `UNTIL`, `BYDAY` (i `2MO`, `-1FR`), `BYMONTHDAY`, `BYMONTH`, `BYSETPOS`; ostatní se ignorují, neznámé `FREQ` = bez opakování.
- Úprava položky mění celou řadu. Odškrtnutí jde vrátit (v aplikaci do odchodu z obrazovky, ve widgetu Agenda 8 s) – vrátí se předchozí verze položky.
- Odpočty: synchronizace jako položky (vlastní tabulka a fronta v Room, DB verze 2). Po aktualizaci aplikace se celá kopie stáhne jednou znovu (dřív se odpočty zahazovaly). Nové odpočty dostanou výchozí připomínky; tlačítko „Výchozí připomínky“ je umí doplnit odpočtům bez připomínek. Datum bez známého roku se ukládá s rokem 2000.
- Kalendář jako v TickTicku: v každém dni názvy položek, vícedenní jako pruh přes dny. Původní stránkování po měsících nahradilo plynulé posouvání po týdnech s panelem dne ([podklady.md](podklady.md), etapa B).
- Widget Týden: ‹ › posunou o týden (posun se pamatuje u každého widgetu zvlášť, `week_offset`), ikona kalendáře i název měsíce vrátí aktuální týden, klepnutí na den otevře kalendář aplikace na tom dni.
- Widgety mají společný základ (`CheckThatWidget`): obsah se řídí podle skutečného widgetu na ploše, ne podle třídy, která o překreslení požádala – Glance drží jednu relaci na id widgetu a v zásobníku One UI se jinak widget mohl „proměnit“ v jiný. Řádek ani sloupec v Glance neukáže víc než 10 prvků (proto měl Týden jen po–pá).
- Odložení: „Za 10 min“ / „Za 1 h“ v oznámení. Widgety se překreslí 5 s po půlnoci přes AlarmManager (bez sítě, bez sync).

Známé chování serveru (není úkol pro Android): `checkthat restore` nesnižuje `rev`, ale přečísluje obnovené položky – položky, které zařízení mají a záloha ne, v zařízeních po obnově zůstanou (platí i pro desktop). Případně řešit na serveru, např. zvýšením „epochy“, po které klienti stáhnou vše znovu.

## Jak ověřovat (šetří usage)

- Logika (parsování data, seskupení, sync) unit testy na JVM.
- Vzhled obrazovek: screenshot testy na JVM (Roborazzi), obrázek prohlédnout jen při změně vzhledu, oříznutý.
- Emulátor tu není (bez KVM). Skutečná zkouška je na telefonu uživatele, jednou za etapu.
