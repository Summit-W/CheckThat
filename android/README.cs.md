# CheckThat pro Android

[English](README.md)

Agenda, kalendář a odpočty v telefonu, se třemi widgety na plochu a připomínkami, které fungují i offline. Android 12 a novější.

## Instalace

**Přes [Obtainium](https://github.com/ImranR98/Obtainium) (doporučeno – aktualizace přijdou samy):**

1. V Obtainiu: **Přidat aplikaci** → `https://github.com/Summit-W/CheckThat`
2. Do *Filter APKs by regular expression* napiš `checkthat-.*\.apk` → **Přidat** → **Instalovat**.

**Nebo ručně:** stáhni `checkthat-<verze>.apk` z [posledního releasu](https://github.com/Summit-W/CheckThat/releases/latest) a otevři ho v telefonu (když se zeptá, povol instalaci z prohlížeče nebo správce souborů).

## Připojení k serveru

1. Na serveru vytvoř token pro telefon:
   ```bash
   docker exec checkthat checkthat token create telefon
   ```
2. Otevři CheckThat a vyplň:
   - **Adresa serveru** – jak telefon na server dosáhne, např. `http://192.168.1.5:16384`, `http://muj-server:16384` přes VPN nebo `https://ukoly.example.cz` za reverse proxy. Když napíšeš jen název nebo IP, doplní se `http://` a port 16384.
   - **Token zařízení** – ten z kroku 1.
3. Povol oznámení, aby připomínky mohly zvonit.
4. Některé telefony (Samsung One UI, Xiaomi a další) zdržují alarmy aplikací na pozadí. Když připomínky chodí pozdě, zvol v **Nastavení → Aplikace → CheckThat → Baterie** možnost **Neomezeno**.

Server jde později změnit v menu aplikace.

## V aplikaci

- **Agenda** – vše, co tě čeká, po dnech; položku odškrtneš (chvíli jde vrátit), klepnutím ji upravíš nebo smažeš.
- **Kalendář** – posouvá se po týdnech; klepnutí na den ukáže jeho seznam i se ztlumenou historií.
- **Odpočty** – seřazené podle zbývajících dní; nové dostanou připomínky 3 dny předem a v den v 9:00.
- **Připomínky** – oznámení s tlačítky **Hotovo**, **Za 10 min** a **Za 1 h**; klepnutí otevře položku.

## Widgety

Dlouze podrž plochu → **Widgety** → **CheckThat**:

| Widget | Co ukazuje |
|---|---|
| **Agenda** | co tě čeká, po dnech, s odškrtáváním |
| **Odpočty** | narozeniny a další data s počtem dní |
| **Týden** | sedm dní vedle sebe; ‹ › posunou o týden, ikona kalendáře (nebo název měsíce) vrátí aktuální týden, den se otevře v kalendáři |

Všechny začínají na 4×2 a jdou roztáhnout dolů. Po přidání se otevře jejich nastavení (pozadí, tmavý text, u Agendy rozsah).

## Přidávání

Piš normálně, datum a čas se poznají z textu:

| Napíšeš | Vznikne |
|---|---|
| `Zubař zítra 9:00` | zítra v 9:00 |
| `Porada ve středu 14:00–15:30` | nejbližší středa, 14:00 až 15:30 |
| `Výlet so 8:00 – ne 16:00` | víkendová akce s časy |
| `Prázdniny 27.–31. 12.` | celodenní akce na pět dní |
| `Odevzdat do pátku` | celodenní, v pátek |

Datum, čas, připomínku i opakování jde před uložením vždycky upravit ručně.

## Podkladové kalendáře

Cizí kalendář – rozvrh, směny, svátky – se může zobrazovat vedle tvých položek, ve své barvě a jen pro čtení: **Agenda → ⋯ → Podkladové kalendáře → Přidat kalendář**. Vlož jeho adresu `.ics` (nebo `webcal://`), kterou server obnovuje každou hodinu, nebo nahraj soubor `.ics`. Ukládá je server, takže všechna zařízení vidí stejné.

Klepnutí na událost ukáže detail s tlačítkem **Vytvořit úkol k této události**, které založí položku ve stejný čas. Proběhlé události zůstávají v kalendáři ztlumené, z Agendy a widgetů zmizí.

## Vývoj

Sestavení a testy popisuje [`CONTRIBUTING.md`](../CONTRIBUTING.md). Mapa kódu je v [anglické verzi](README.md#development).
