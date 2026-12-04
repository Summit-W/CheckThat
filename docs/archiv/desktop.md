# Desktop widget – odpočty a úpravy (etapa D) ✅ hotovo

Popis hotového widgetu je v [desktop/README.md](../../desktop/README.md); tento soubor zůstává jako zadání.

Navazuje na [navrh.md](navrh.md) a na současný plasmoid (`desktop/plasmoid`). Vzhled je odsouhlasený v [design/desktop/odpocty-a-upravy.html](../design/desktop/odpocty-a-upravy.html) – otevřít v prohlížeči, přepínač Úkoly/Odpočty v něm funguje. Barvy v návrhu jsou jen ukázka: widget dál bere barvy a písmo z motivu Plasmy (Kirigami.Theme), žádné vlastní motivy.

## Pevná pravidla

- Zůstává to plasmoid pro Plasmu 6 (QML + `contents/code/logic.js`), česky i anglicky (texty v `TEXTS` v `logic.js`).
- Logika (data, popisky, výpočty) patří do `logic.js` a testuje se v Node (`node --test desktop/tests/*.test.mjs`); chování QML se ověřuje v PySide6 harnessu (`desktop/tests/test_plasmoid.py`).
- Synchronizace stejná jako dnes: místní kopie a fronta změn v LocalStorage, `GET/POST /api/v1/sync`, vyhrává poslední zápis (`updated_at`), mazání jen přes `deleted_at`. Odpočty (`countdowns` ze sync API) jdou stejnou cestou jako úkoly – vlastní místní kopie a fronta, posílají se v téže dávce (`{"items": […], "countdowns": […]}`).
- Pravidla odpočtů převzít z Androidu (`android/app/src/main/java/cz/checkthat/logic/Countdowns.kt`), nevymýšlet znovu: další výskyt data (29. 2. → 28. 2.), „bude N“ u narozenin se známým rokem, „každý rok“ u ostatních, datum bez známého roku se ukládá s rokem 2000, nové odpočty dostanou výchozí připomínky `[{"kind":"day","days_before":3,"at":"09:00"}, {"kind":"day","days_before":0,"at":"09:00"}]`.
- Pozor na stávající instalace: dosud se odpočty ze sync zahazovaly a místní `rev` je už vysoko. Po aktualizaci je potřeba jednou stáhnout vše od `since=0` (jako Android: značka verze dat v místní kopii), jinak se staré odpočty neobjeví.
- Desktop widget odpočty sám nepřipomíná (připomínky řeší telefon), jen je zobrazuje a upravuje.

## Co udělat (v tomto pořadí)

1. **Přepínač Úkoly / Odpočty.** Nadpis „Úkoly“ nahradí dva nadpisy vedle sebe: aktivní plnou barvou textu, druhý ztlumený; kliknutí přepne pohled. ⋯ menu zůstává vpravo. Widget si pamatuje poslední pohled (konfigurace plasmoidu), i po restartu.
2. **Pohled Odpočty.** Pole „Přidat odpočet…“ na místě pole pro úkol, pod ním seznam seřazený podle zbývajících dní: kulatá ikona (narozeniny = dort, jiné = ohňostroj, barvy jako na Androidu), název, pod ním „28. 12. · bude 21“ / „1. 1. · každý rok“ / „6. 1.“, vpravo velké číslo dní a pod ním „dní/dny/den/dnes“. Prázdný stav: „Žádné odpočty“.
3. **Přidání odpočtu.** Do pole se napíše název, ikona kalendáře v poli otevře okno: Datum (výběr data včetně roku), Narozeniny (přepínač), Známý rok (přepínač; u jiných než narozenin „Uvést rok“), Připomínky „3 dny předem a v den“ (přepínač). Enter přidá, Esc zruší. Bez vybraného data se odpočet nepřidá.
4. **Úprava a smazání odpočtu.** Klik na řádek otevře totéž okno předvyplněné, navíc tlačítka Smazat / Zrušit / Uložit.
5. **Úprava a smazání úkolu.** Klik na řádek úkolu (mimo zaškrtávátko) otevře okno: název, Datum, Čas, Připomínka (stejné volby jako dnes při přidání), Opakování jen zobrazené (např. „Týdně“, měnit jde jen na telefonu; ve formuláři se `rrule` zachová beze změny), Popisek (víceřádkové pole = `notes`), tlačítka Smazat / Zrušit / Uložit. V seznamu zůstává pod názvem jen první řádek popisku malým písmem (jako dnes). Úprava zachová ostatní pole položky (`created_at`, `rrule`, další připomínky z TickTicku, `tz`).
6. **Ikona v panelu.** Číslo v odznaku = prošlé + dnešní úkoly + dnešní odpočty.
7. Angličtina pro všechny nové texty.

## Jak ověřovat

- `logic.js`: unit testy pro řazení a popisky odpočtů, verze pro uložení (nový/upravený/smazaný odpočet a úkol – `updated_at`, `deleted_at`, zachování polí), sloučení odpočtů ze sync s frontou, jednorázové stažení všeho po aktualizaci.
- QML harness: přepnutí pohledu a zapamatování, přidání odpočtu přes okno, úprava úkolu včetně popisku, smazání; synchronizace proti skutečnému serveru (`CHECKTHAT_SERVER_BIN`).
- Na ploše jednou za etapu u uživatele (aktualizace přes `curl … /desktop/install | sh`).
