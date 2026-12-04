# CheckThat · widget pro KDE Plasma

[English](README.md)

Pro GNOME Shell je rozšíření a pro Cinnamon desklet se stejnými funkcemi, instalují se stejným příkazem: [`gnome/README.cs.md`](gnome/README.cs.md), [`cinnamon/README.cs.md`](cinnamon/README.cs.md).

Widget pro Plasmu 6 (plasmoid), který ukazuje otevřené úkoly a odpočty z CheckThat serveru. Úkoly umí odškrtnout, přidat, upravit (klik na řádek: název, datum, čas, připomínka, popisek) a smazat; odpočty (narozeniny a jiná každoroční data) přidat, upravit a smazat – připomínky odpočtů ale zvoní jen na telefonu.

Nahoře je tučný nadpis s přepínačem Úkoly / Odpočty a menu ⋯, pole „Přidat úkol…“ s kalendářem, pod ním řádky se čtverečkem vlevo a datem vpravo, ve skupinách Prošlé / Dnes / Zítra / Příštích 7 dní / Později / Bez data (kliknutím se sbalí). Na ploše leží na vlastní zaoblené průhledné kartě (průhlednost jde nastavit), barvy a písmo bere z tvého motivu Plasmy. V panelu je to ikona s počtem prošlých a dnešních úkolů a dnešních odpočtů, která seznam otevře.

Podkladové kalendáře (odběry a soubory .ics, přidávají se v aplikaci v telefonu nebo přes CLI serveru) ukazují své události na dnes a příštích 7 dní mezi úkoly, se svislým proužkem v barvě kalendáře místo čtverečku. Jsou jen pro čtení: kliknutí ukáže detail (čas, místo, opakování, popis) s odkazem, který celý kalendář skryje na všech zařízeních. Proběhlá událost zmizí, do počtu v ikoně v panelu se nikdy nepočítají. V nastavení widgetu jdou vypnout.

Běží uvnitř Plasmy, takže nemá vlastní proces a přidá zhruba 10–15 MB paměti.

## Co je potřeba

- KDE Plasma 6 (Wayland nebo X11), `curl`
- volitelně `layer-shell-qt` pro připnutí do rohu obrazovky na Waylandu – instalátor ho zkusí doinstalovat sám (dnf, apt, zypper, pacman)
- spuštěný [CheckThat server](../deploy/README.cs.md), na který počítač dosáhne

## Instalace

**1. Na serveru** vytvoř token pro počítač:

```bash
docker exec checkthat checkthat token create notebook
```

**2. Na počítači** spusť příkaz, který token vypíše (adresu serveru uprav podle toho, jak se k němu počítač dostane):

```bash
curl -fsSL http://<server>:<port>/desktop/install | sh -s <token>
```

Instalátor nainstaluje widget do Plasmy, dá ho na plochu i s adresou serveru a tokenem a zapne automatické aktualizace. Jazyk se řídí jazykem systému; jinak ho připiš za token: `sh -s <token> cs` nebo `sh -s <token> en`.

Na Waylandu drží widget v pravém horním rohu obrazovky a po změně obrazovky (jiný monitor, jiné rozlišení) se tam přesune sám: je to vrstva jako panely Plasmy, nad plochou a pod okny. Widget, který Plasma na ploše eviduje, je pak jen malý neviditelný bod (v režimu úprav plochy ho uvidíš). V nastavení (⋯ → Nastavit…) jde roh vypnout – pak je to obyčejný widget, který se posouvá a zvětšuje v režimu úprav plochy – a nastavit velikost, jazyk, průhlednost, podkladové kalendáře, adresu serveru a token. Do panelu ho přidáš přes „Přidat widgety…“ (hledej CheckThat).

Jazyk jde změnit i stejným příkazem, jen místo tokenu napíšeš jazyk (token zůstane):

```bash
curl -fsSL http://<server>:<port>/desktop/install | sh -s en     # nebo cs
```

## Aktualizace

Samy. Jednou za hodinu se počítač zeptá tvého serveru, jestli nemá novější verzi. Když ji má, nainstaluje ji a Plasmu na okamžik restartuje (plocha a panely se překreslí, okna zůstanou). Kdyby se nová verze nenainstalovala, zůstane předchozí. GitHub k tomu není potřeba: nová verze widgetu přijde s aktualizací serveru.

## Ovládání

| | |
|---|---|
| **Úkoly** / **Odpočty** | přepne pohled (zapamatuje si ho) |
| **Přidat úkol…** a Enter | nová položka |
| ikona kalendáře | den, čas a připomínka pro novou položku (Zrušit / OK); vybrané se ukáže v poli modře |
| Esc | zahodí rozepsanou položku |
| čtvereček | položka je hotová (i na telefonu) |
| řádek | úprava: název, datum, čas, připomínka, popisek; Smazat |
| **Přidat odpočet…** | název, pak ikona kalendáře: datum, narozeniny, známý rok, připomínky |
| nadpis skupiny | sbalí / rozbalí skupinu |
| řádek s barevným proužkem | detail události z podkladového kalendáře |
| ⋯ | obnovit hned (jinak každou minutu), nastavení |

Bez spojení se serverem widget dál ukazuje uložené úkoly. Přidat, odškrtnout, upravit i smazat jde i tak: změny počkají a odešlou se, jakmile bude spojení.

## Kde co je

| | |
|---|---|
| `~/.local/share/plasma/plasmoids/cz.checkthat.tasks/` | widget v Plasmě |
| `~/.local/share/checkthat/` | instalační balíček (aktuální a předchozí verze) a skripty |
| `~/.config/checkthat/desktop.env` | adresa serveru, token a jazyk pro instalaci a aktualizace |
| `~/.local/share/plasmashell/QML/OfflineStorage/` | místní kopie úkolů a změny, které čekají na odeslání |

Ručně zkontrolovat aktualizaci: `systemctl --user start checkthat-update` · záznam: `journalctl --user -u checkthat-update`

## Odinstalace

```bash
~/.local/share/checkthat/current/checkthat-uninstall
```

Token zařízení pak zruš na serveru: `docker exec checkthat checkthat token revoke notebook`.

## Vývoj

Sestavení a testy popisuje [`CONTRIBUTING.md`](../CONTRIBUTING.md), mapa kódu je v [anglické verzi](README.md#development).
