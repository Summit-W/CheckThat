# CheckThat · rozšíření pro GNOME Shell

[English](README.md)

Rozšíření pro GNOME Shell 46 a novější, které ukazuje otevřené úkoly a odpočty ze serveru CheckThat. Ikona v horní liště (zaškrtnutí v rámečku) ukazuje počet prošlých a dnešních úkolů a dnešních odpočtů; když žádné nejsou, je tam jen ikona. Kliknutím se otevře seznam v nabídce horní lišty.

V nabídce je přepínač Úkoly / Odpočty a tlačítko ⋯ (obnovit, nastavení), pole „Přidat úkol…“ s kalendářem pro den, čas a připomínku a řádky po skupinách Prošlé / Dnes / Zítra / Příštích 7 dní / Později / Bez data (kliknutím na skupinu se sbalí). Zaškrtnutím je úkol hotový. Kliknutím na řádek se úkol otevře k úpravě (název, datum, čas, připomínka, popisek; Smazat). Úprava, datum nového úkolu, odpočty a detail události z podkladového kalendáře se vysunou jako podstránka uvnitř téže nabídky, ne jako samostatná okna. Esc vrátí zpátky na seznam a ze seznamu nabídku zavře.

Vypadá jako zbytek GNOME: písmo Shellu, jeho světlá nebo tmavá nabídka, tvoje barva zvýraznění (GNOME 47 a novější; na 46 je to modrá Adwaity) a přepínače samotného Shellu.

Podkladové kalendáře (odběry a soubory .ics přidané v telefonu nebo přes CLI serveru) ukazují události na dnes a příštích 7 dní mezi úkoly, s proužkem v barvě kalendáře místo zaškrtávátka. Jsou jen pro čtení: kliknutím se ukáže detail s odkazem, který celý kalendář skryje na všech zařízeních. Do čísla v horní liště se nepočítají a v nastavení jdou vypnout.

Běží uvnitř GNOME Shellu, bez vlastního procesu.

## Instalace

Stejným příkazem jako pro Plasmu (viz [`../README.cs.md`](../README.cs.md)). Instalátor GNOME pozná sám (`XDG_CURRENT_DESKTOP`):

```bash
curl -fsSL http://<server>:<port>/desktop/install | sh -s <token>
```

Nainstaluje rozšíření přes `gnome-extensions install`, uloží adresu serveru a token do jeho nastavení (GSettings), zapne ho a zapne automatické aktualizace. **Nové rozšíření GNOME Shell načte až při dalším přihlášení**, takže se jednou odhlas a znovu přihlas. Instalátor mluví anglicky; rozšíření se řídí jazykem systému, jiný jde zvolit v nastavení. Když instalátor spouštíš mimo plochu (třeba přes ssh), přidej pro jistotu `gnome`.

## Nastavení

V ⋯ → Nastavit… (nebo v aplikaci Rozšíření): adresa serveru, token, jazyk (podle systému nebo kterýkoli z 34) a zda ukazovat podkladové kalendáře. Změny platí hned.

## Aktualizace

Automatické, stejně jako u widgetu pro Plasmu: jednou za hodinu se počítač zeptá tvého serveru na novější verzi a nainstaluje ji. Za běhu GNOME Shell novou verzi rozšíření načíst neumí, takže **nová verze se ukáže po dalším přihlášení**. Do té doby funguje ta běžící.

## Kde co je

| | |
|---|---|
| `~/.local/share/gnome-shell/extensions/checkthat@summit-w/` | rozšíření |
| `~/.local/share/checkthat/` | instalační balíček (aktuální a předchozí verze) a skripty |
| `~/.local/share/checkthat/data/` | místní kopie úkolů a změny čekající na odeslání (jeden soubor JSON na server) |
| `~/.config/checkthat/desktop.env` | adresa serveru, token a prostředí pro instalaci a aktualizace |
| GSettings `org.gnome.shell.extensions.checkthat` | nastavení rozšíření |

Ruční kontrola aktualizace: `systemctl --user start checkthat-update` · záznam: `journalctl --user -u checkthat-update` · hlášky rozšíření: `journalctl --user -b /usr/bin/gnome-shell | grep -i checkthat`

## Odinstalace

```bash
~/.local/share/checkthat/current/checkthat-uninstall
```

Pak na serveru zruš token zařízení: `docker exec checkthat checkthat token revoke laptop`.

## Vývoj

```
extension.js     ikona v horní liště a její nabídka
widget.js        seznam: přepínač, pole pro přidání, řádky; podstránky se vysouvají přes něj
pages.js         podstránky: datum nového úkolu, úprava úkolu, odpočet, detail události
parts.js         drobné díly: krabice, tlačítka, měsíc, řádky s rozbalovací volbou
store.js         místní kopie a synchronizace (jen GLib, Gio a Soup, takže běží i v čistém gjs)
prefs.js         okno nastavení (Adwaita)
logic.js         vzniká z ../plasmoid/contents/code/logic.js skriptem ../packaging/logic-variant.sh – v gitu není
```

Pravidla (data, skupiny, nové položky, fronta změn, odpočty, podkladové kalendáře) jsou z `logic.js` widgetu pro Plasmu; balení z něj udělá ES modul, nic se nekopíruje ručně. Vyzkoušení pracovní kopie:

```bash
sh desktop/packaging/logic-variant.sh es > desktop/gnome/logic.js
cd desktop/gnome && gnome-extensions pack . --force --extra-source={logic,store,widget,pages,parts}.js --extra-source=icons \
  && gnome-extensions install --force checkthat@summit-w.shell-extension.zip
```

a pak se odhlas a přihlas (nebo spusť vnořený Shell: `dbus-run-session gnome-shell --devkit --wayland` na GNOME 49+, dřív `--nested`).

Testy (viz [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md)): `desktop/tests/test_gnome.py` pouští `store.js` v gjs proti skutečnému serveru a potom celé rozšíření uvnitř GNOME Shellu bez obrazovky (`desktop/tests/gnome-shell/`), nainstalované tak, jak ho instaluje instalátor, a ovládané malým testovacím rozšířením, které také fotí nabídku (CI je uchová jako artefakt `gnome-screenshots`).
