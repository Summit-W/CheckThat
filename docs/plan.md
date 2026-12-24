# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · Android: sdílení do CheckThatu · zkratka pro rychlé přidání (všechny desktopy). Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Pořadí: N. Každá etapa = jedna větev a jeden PR.

### Etapa N – Plasma: políčko a datum na střed řádku

Malá úprava vzhledu, jen widget pro Plasmu.

**Teď:** Když má úkol popisek, drží se zaškrtávací políčko i datum vpravo u řádku s názvem, takže jsou v dvouřádkové položce nahoře. V `TaskRow.qml` je to schválně: `checkArea` i `dateText` mají `y` spočítané z `titleText`.

**Má být:** Políčko (u podkladů barevný proužek) i datum jsou vždy svisle uprostřed celého řádku, s popiskem i bez něj. Název a popisek zůstávají pod sebou jako blok, také uprostřed.

**Řešení** (`desktop/plasmoid/contents/ui/TaskRow.qml`):

1. U `checkArea` a `dateText` nahradit výpočet `y` za `anchors.verticalCenter: parent.verticalCenter` a smazat komentář „level with the title's line“. Stejně to už má `CountdownRow.qml`.
2. Název ani popisek nesmí zasahovat pod datum: dlouhý text končí před ním třemi tečkami. To už zajišťuje `right: dateText.left` u `texts` a `elide`; zachovat. Popisek zůstává na jednom řádku, výška řádků se nemění.

Řádky bez popisku mají vypadat stejně jako dosud. Klikání se nemění, políčko si svou oblast nese s sebou.

**Testy** (`test_plasmoid.py`): položka s dlouhým popiskem a vícedenním datem, položka bez popisku a podklad s popiskem. Střed políčka i data je ve středu řádku (tolerance 1 px) a pravý okraj textů je vlevo od data. `dateText` a `texts` k tomu potřebují `objectName`.

**Nakonec:** prohlédnout snímek karty, obnovit `docs/screenshots/plasma.png` (je na něm úkol s popiskem) a zapsat rozhodnutí do `rozhodnuti.md`. GNOME, Cinnamon a Windows neměnit.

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
