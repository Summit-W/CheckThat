# CheckThat · desklet pro Cinnamon

[English](README.md)

Desklet pro Cinnamon 6 a novější (Linux Mint 21.3, 22 a další), který na kartě na ploše ukazuje otevřené úkoly a odpočty ze serveru CheckThat. Poprvé se objeví v pravém horním rohu hlavní obrazovky; přetáhnout ho jde kamkoli.

Na kartě je přepínač Úkoly / Odpočty a tlačítko ⋯ (obnovit, nastavení), pole „Přidat úkol…“ s kalendářem pro den, čas a připomínku a řádky ve skupinách Prošlé / Dnes / Zítra / Příštích 7 dní / Později / Bez data (kliknutím se skupina sbalí). Zaškrtnutím je úkol hotový. Klik na řádek ho otevře k úpravě (název, datum, čas, připomínka, popisek; Smazat). Úpravy, datum nového úkolu, odpočty a detail události z podkladového kalendáře se vysunou jako stránka uvnitř karty. Když do karty píšeš, má klávesnici ona; Esc vrací na seznam a ze seznamu klávesnici pustí, stejně jako klik mimo kartu.

Řídí se motivem Cinnamonu: světlá nebo tmavá karta a barva podle variant motivu Linux Mintu (Mint-Y-Aqua, …-Blue, …; jinak mintově zelená). Krytí karty jde nastavit.

Podkladové kalendáře (odběry .ics a soubory, přidané v aplikaci v telefonu nebo příkazem na serveru) ukazují události na dnes a příštích 7 dní mezi úkoly, s proužkem v barvě kalendáře místo zaškrtávátka. Jsou jen pro čtení: klik ukáže detail s odkazem, který celý kalendář skryje na všech zařízeních. V nastavení je jde vypnout.

Běží uvnitř Cinnamonu, bez vlastního procesu. Obsah karty je ten z rozšíření pro GNOME, takže obě mají vždy stejné funkce.

## Instalace

Stejným příkazem jako pro Plasmu (viz [`../README.cs.md`](../README.cs.md)). Instalátor Cinnamon pozná sám (`XDG_CURRENT_DESKTOP`):

```bash
curl -fsSL http://<server>:<port>/desktop/install | sh -s <token>
```

Nainstaluje desklet, předá mu adresu serveru a token, dá ho na plochu a zapne automatické aktualizace. Instalátor mluví anglicky; desklet se řídí jazykem systému, jiný jde zvolit v nastavení. Když instalátor běží mimo plochu (třeba přes ssh), přidej pro jistotu `cinnamon`; desklet se pak ukáže po dalším přihlášení.

## Nastavení

V ⋯ → Nastavit… (nebo pravým klikem na kartu → Nastavit…): adresa serveru, token, jazyk (podle systému nebo kterýkoli z 34), krytí karty a jestli se ukazují podkladové kalendáře. Změny platí hned; po změně jazyka se samotné okno nastavení přepne až po dalším přihlášení.

## Aktualizace

Automaticky, jako u widgetu pro Plasmu: jednou za hodinu se počítač zeptá serveru, jestli má novější verzi, a nainstaluje ji. Cinnamon novou verzi načte hned.

## Kde co je

| | |
|---|---|
| `~/.local/share/cinnamon/desklets/checkthat@summit-w/` | desklet |
| `~/.config/cinnamon/spices/checkthat@summit-w/` | jeho nastavení |
| `~/.local/share/checkthat/` | instalační balíček (aktuální a předchozí verze) a skripty |
| `~/.local/share/checkthat/data/` | místní kopie úkolů a změny čekající na odeslání (jeden JSON na server) |
| `~/.config/checkthat/desktop.env` | adresa serveru, token a prostředí pro instalace a aktualizace |

Ruční kontrola aktualizace: `systemctl --user start checkthat-update` · log: `journalctl --user -u checkthat-update` · zprávy samotného deskletu: `~/.xsession-errors` nebo Looking Glass Cinnamonu (Alt+F2, `lg`).

## Odinstalace

```bash
~/.local/share/checkthat/current/checkthat-uninstall
```

Pak na serveru zruš token zařízení: `docker exec checkthat checkthat token revoke laptop`.

## Vývoj

```
desklet.js                  karta na ploše: nastavení, motiv, klávesnice, první umístění
settings-schema.json        okno nastavení (anglicky; popisky v jiném jazyce zapíše desklet do settings-override.json)
stylesheet.css              přidává se za styly rozšíření pro GNOME
```

Obsah karty – `widget.js`, `pages.js`, `parts.js`, `store.js` – je z rozšíření pro GNOME ([`../gnome/`](../gnome/)) a pravidla z `logic.js` widgetu pro Plasmu. `../packaging/cinnamon-desklet.sh` desklet poskládá a ty ES moduly převede na to, co Cinnamon načítá (jeho `require()`), takže se nic nekopíruje ručně. Vyzkoušení pracovní kopie:

```bash
sh desktop/packaging/cinnamon-desklet.sh ~/.local/share/cinnamon/desklets/checkthat@summit-w
gdbus call --session --dest org.Cinnamon --object-path /org/Cinnamon --method org.Cinnamon.ReloadXlet checkthat@summit-w DESKLET
```

Testy (viz [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md)): `desktop/tests/test_cinnamon.py` nainstaluje zabalený desklet stejně jako instalátor a spustí ho ve skutečném Cinnamonu na virtuální obrazovce (Xvfb), kde do něj `tests/cinnamon/probe.py` kliká a píše jako člověk (xdotool) proti skutečnému serveru a fotí kartu (CI snímky uchová jako artefakt `cinnamon-screenshots`).
