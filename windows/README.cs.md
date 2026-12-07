# CheckThat · widget pro Windows

[English](README.md)

Widget pro Windows 11 a 10, který ukazuje otevřené úkoly a odpočty z CheckThat serveru, stejně jako [widget pro Plasmu](../desktop/README.cs.md): úkoly jde odškrtnout, přidat (s datem, časem a připomínkou), upravit a smazat; odpočty (narozeniny a jiná každoroční data – jejich připomínky zvoní jen na telefonu) přidat, upravit a smazat. Události podkladových kalendářů jsou vidět na dnes a příštích 7 dní s proužkem v barvě kalendáře; kliknutím se ukáže detail s odkazem, který celý kalendář skryje.

Je to nativní program ve WinUI 3: na Windows 11 rozmazaná plocha za ním (akryl), datum a čas vybírané ovládacími prvky Windows, jejich menu a dialogy, akcentová barva, světlý nebo tmavý vzhled podle Windows, písmo Segoe UI Variable. Sedí v pravém horním rohu hlavní obrazovky, pod okny, není na hlavním panelu ani v Alt+Tab a při zobrazení plochy (Win+D) se ukáže nad ní. Po změně monitoru, rozlišení nebo měřítka se vrátí do rohu. Funguje i bez spojení: změny počkají a odešlou se, až bude server zase dostupný.

## Požadavky

- Windows 11 nebo Windows 10 verze 1809 a novější, 64bitové (na Windows 10 má karta místo rozmazání plnou barvu)
- běžící [CheckThat server](../deploy/README.cs.md), na který počítač dosáhne, z vydání, které už widget pro Windows obsahuje
- nic dalšího: widget si nese vlastní .NET i Windows App SDK; nepotřebuje práva správce

## Instalace

**1. Na serveru** vytvoř token pro počítač:

```bash
docker exec checkthat checkthat token create notebook
```

**2. Na počítači** otevři PowerShell (Start → napiš *PowerShell*) a spusť příkaz, který server vypsal:

```powershell
& ([scriptblock]::Create((irm http://<server>:<port>/windows/install))) <token>
```

nebo krátký, který se na token zeptá:

```powershell
irm http://<server>:<port>/windows/install | iex
```

Instalátor stáhne widget z tvého serveru do `%LOCALAPPDATA%\CheckThat` (stahuje se 65 MB, rozbalené 160 MB), uloží adresu serveru a token, zapne spouštění po přihlášení, přidá ho do nabídky Start a do *Nastavení → Aplikace* a spustí ho. Instalátor mluví anglicky; při první instalaci upozorní, že to pár minut potrvá. Widget se řídí jazykem Windows (34 evropských jazyků, pro ostatní angličtina); jiný jde zvolit v nastavení.

## Aktualizace

Automaticky. Jednou za hodinu se widget zeptá tvého serveru, jestli nemá jinou verzi; pokud ano, stáhne ji a sám se na ni přepne (widget na vteřinu zmizí). Když se stažení nepovede, zůstane stará verze. Přístup ke GitHubu není potřeba: nové verze přicházejí s aktualizací serveru.

## Ovládání

| | |
|---|---|
| **Úkoly** / **Odpočty** | přepne zobrazení (pamatuje si ho) |
| **Přidat úkol…** a Enter | nový úkol; Esc ho zahodí |
| ikona kalendáře v poli | Dnes / Zítra / Příští pondělí / Bez data, kalendář, čas a připomínka (Zrušit / OK); výběr se ukáže v poli akcentovou barvou |
| zaškrtávací políčko | úkol je hotový (i na telefonu); opakovaný se posune na další termín |
| řádek | úprava: název, datum, čas, připomínka, popisek; Smazat |
| nadpis skupiny | sbalí / rozbalí skupinu |
| řádek s barevným proužkem | detail události podkladového kalendáře |
| **Přidat odpočet…** a Enter | název, datum, narozeniny, známý rok, připomínky |
| ⋯ | obnovit hned (jinak každou minutu), nastavení, ukončit |

V nastavení: adresa serveru, token, jazyk, podkladové kalendáře zapnout/vypnout, spouštění po přihlášení. Znovu spustit widget jde z nabídky Start (*CheckThat*).

## Odinstalace

*Nastavení → Aplikace → Nainstalované aplikace → CheckThat → Odinstalovat.* Odstraní program, jeho nastavení i místní kopii (data zůstanou na serveru).

## Paměť a velikost

Program si nese vlastní .NET a Windows App SDK, takže zabere víc než widget pro Plasmu, který běží uvnitř Plasmy. Naměřeno v CI (Windows Server bez grafické karty) chvíli po spuštění: asi 40 MB vlastní paměti – zhruba tolik ukazuje Správce úloh – a pracovní sada kolem 120 MB, z čehož většina jsou knihovny Windows a .NET sdílené s ostatními programy. CI to měří při každé změně (krok *Start the widget* v úloze *Windows widget*). Stahuje se 65 MB (rozbalené 160 MB). V obrazu serveru není: server si ho jednou stáhne z GitHub releasu a uloží si ho.

## Jak je postavený

- `CheckThat.Core/` – pravidla (popisky dat a skupiny, nový úkol z pole Přidat, odškrtnutí opakovaných položek, úpravy, odpočty, podkladové kalendáře), místní kopie s frontou změn a synchronizace, nastavení a aktualizace; bez UI. Pravidla jsou přepsaná z `logic.js` widgetu pro Plasmu funkci po funkci a `CheckThat.Core.Tests` je kontroluje proti odpovědím, které dává `logic.js` (`shared/logic-cases.json`, vytváří `desktop/tests/logic-cases.mjs`), takže se nemůžou rozejít. Texty v obou jazycích se z `logic.js` generují také (`tools/texts.mjs`).
- `CheckThat/` – program ve WinUI 3, nebalený (bez MSIX a certifikátu) a samostatný. UI je napsané v C# bez XAML souborů.
- `packaging/` – `pack.ps1` sestaví `checkthat-windows.zip`; `install.ps1` rozdává server na `/windows/install`.

Testy (běží i na Linuxu): `CHECKTHAT_SERVER_BIN=<sestavený server> dotnet test windows/CheckThat.Core.Tests` – bez serveru se testy synchronizace přeskočí. Samotný program se sestavuje na Windows: `pwsh windows/packaging/pack.ps1 dev dist`. Na Linuxu `dotnet build windows/CheckThat -t:Compile` aspoň přeloží jeho C#.
