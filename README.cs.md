# CheckThat

**Malý úkolníček a kalendář pro jednoho člověka na vlastním serveru: server, Android aplikace s widgety na plochu a widgety pro KDE Plasma, GNOME, Cinnamon a Windows.**

[English](README.md)

CheckThat drží úkoly, události a narozeninové odpočty na serveru, který si provozuješ sám, a synchronizuje je do telefonu a počítače. Vznikl jako náhrada TickTicku a pokrývá to, co běžný osobní seznam potřebuje – bez účtu, bez cloudu a bez předplatného.

## Co umí

- **Úkoly a události s datem:** celodenní, s časem i přes více dní („so 8:00 → ne 16:00“), s poznámkou, připomínkami a opakováním.
- **Odpočty:** narozeniny (i s věkem) a další každoroční data, s připomínkami.
- **Podkladové kalendáře:** odběr cizích kalendářů .ics – rozvrh, směny, svátky – vedle tvých položek ve vlastní barvě, jen pro čtení.
- **Android aplikace:** agenda, kalendář posouvaný po týdnech a odpočty; napíšeš „Zubař zítra 9:00“ a datum se pozná z textu; připomínky fungují i offline; tři widgety na plochu (Agenda, Odpočty, Týden).
- **Widget pro KDE Plasma 6:** otevřené úkoly na ploše nebo v panelu; přidávání, odškrtávání a úpravy úkolů i odpočtů.
- **Rozšíření pro GNOME:** totéž v GNOME Shellu 46+, ikona s počtem v horní liště, která otevře seznam.
- **Desklet pro Cinnamon:** totéž na kartě na ploše Cinnamonu 6+ (Linux Mint).
- **Widget pro Windows:** totéž na Windows 11 a 10, nativní karta WinUI 3 v rohu plochy.
- **Všude funguje i offline:** změny počkají v zařízení a odešlou se, jakmile je server dostupný.
- **Malý server:** jeden kontejner (~18 MB, stahuje se 5 MB), kolem 10–20 MB RAM, uvnitř SQLite.
- **Živé kopie dat:** po každé změně server uloží celou databázi a čitelný JSON export do libovolných připojených složek (NAS, druhý disk), včetně historie za 14 dní. Obnova jedním příkazem.
- **34 evropských jazyků** podle jazyka systému (pro ostatní angličtina).

## Jak to do sebe zapadá

```
 Android aplikace     ─┐
 widget pro Plasmu      │
 rozšíření pro GNOME    ├──  http(s)  ──►  CheckThat server (Docker)  ──►  živé kopie
 desklet pro Cinnamon   │
 widget pro Windows    ─┘                         │
                                                  └── rozdává i widgety pro počítač a jejich aktualizace
```

Server ve výchozím stavu mluví obyčejným HTTP na portu 16384. Dostaneš se k němu, jak ti vyhovuje: v domácí síti, přes VPN jako Tailscale nebo WireGuard, nebo přes reverse proxy s HTTPS. Každé zařízení má vlastní token.

## Začínáme

1. **Server:** spusť kontejner přes Docker Compose – viz [`deploy/README.cs.md`](deploy/README.cs.md).
2. **Telefon:** nainstaluj aplikaci z [releasů](https://github.com/Summit-W/CheckThat/releases) (nebo přes Obtainium kvůli automatickým aktualizacím) – viz [`android/README.cs.md`](android/README.cs.md).
3. **Počítač:** widget nainstaluje jeden příkaz z tvého serveru – pro Plasmu viz [`desktop/README.cs.md`](desktop/README.cs.md), pro GNOME [`desktop/gnome/README.cs.md`](desktop/gnome/README.cs.md), pro Cinnamon [`desktop/cinnamon/README.cs.md`](desktop/cinnamon/README.cs.md), pro Windows [`windows/README.cs.md`](windows/README.cs.md).

## Stav

CheckThat je mladý projekt vzniklý pro každodenní používání jedním člověkem. Funguje, ale počítej s drobnostmi. Chyby a nápady pište do [issues](https://github.com/Summit-W/CheckThat/issues).

## Přispívání

Pull requesty jsou vítané – jak sestavit a otestovat jednotlivé části, popisuje [`CONTRIBUTING.md`](CONTRIBUTING.md) (anglicky). Jak to celé funguje, rozhodnutí a plány jsou v [`docs/`](docs/), začni [`docs/architektura.md`](docs/architektura.md).

## Poděkování

Desktop widget začínal na základech projektu [TickTick Linux Widget](https://github.com/abdullah-a8) od abdullah-a8 (licence MIT). Dnešní widget pro Plasmu je napsaný znovu, ale projekt z té práce vyrostl – díky.

## Licence

[MIT](LICENSE) © Summit-W
