# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace). Podrobnosti etap v [archiv/](archiv/).

## Další etapy

### 1. Automatické aktualizace serveru

Dnes se server aktualizuje ručně (`docker compose pull && docker compose up -d`).

- Volitelný systemd timer (nebo podobný mechanismus) na hostiteli, ne uvnitř kontejneru.
- Postup: nejdřív záloha (`checkthat backup`), pak nová verze, po startu kontrola `/api/v1/health`; při chybě návrat k předchozí verzi a záloze.
- Instalace jedním příkazem jako u ostatních částí, popis v `deploy/README*.md`.

### 2. Cinnamon (desklet) – etapa F

Vzhled odsouhlasený na plátně https://claude.ai/artifact/VCcU5u7fPjM2TRNXvZZ6pT (varianta D). Pravidla stejná jako u GNOME a Windows ([archiv/platformy.md](archiv/platformy.md)): nativně, lehce, stejné funkce a synchronizace jako plasmoid, EN + CS, instalace a aktualizace ze serveru.

1. `desktop/cinnamon/` – desklet `checkthat@summit-w`, Cinnamon 6 a novější. Logika z `logic.js` přes `packaging/logic-variant.sh script` (varianta je hotová a testovaná).
2. Karta na ploše, ve výchozím stavu v pravém horním rohu; vzhled z motivu Cinnamonu (akcentová barva, světlý/tmavý), průhlednost nastavitelná.
3. Stejné ovládání jako plasmoid; okna úprav jako modální dialogy Cinnamonu.
4. Nastavení přes `settings-schema.json` (adresa, token, jazyk, průhlednost, podkladové kalendáře).
5. Instalace do `~/.local/share/cinnamon/desklets/` stejným příkazem ze serveru (instalátor už Cinnamon rozpozná, zatím ho odmítne), přidání na plochu přes `gsettings` (`enabled-desklets`), aktualizace stejným timerem.
6. Ověření: tady logika a sestavení balíčku; skutečná zkouška u uživatele (Linux Mint s Cinnamonem).

## Menší věci

- [ ] Windows: testy `StoreServerTest.TwoComputersSeeEachOthersChanges` a `CountdownsSync` občas selžou při běhu všech testů naráz (i na `main`, prosinec 2026). Najít souběh a opravit.
- [ ] Popisky opakování se liší v češtině: desktop „Každý 2. týden“, Android „Každé 2 týdny“ (obojí správně). Případně sjednotit.
- [ ] Windows: ikona v oznamovací oblasti s počtem (zatím jen ⋯ → Ukončit).
- [ ] GNOME: případně zveřejnit na extensions.gnome.org; vyzkoušet na GNOME 47+.
- [ ] Okamžité změny (SSE) místo synchronizace každou minutu, jen pokud by minuta vadila.

## Mosty ke smazání

Kód, který převádí starší instalace a data, a kdy ho jde smazat (viz [rozhodnuti.md](rozhodnuti.md)):

- Zatím žádné.
