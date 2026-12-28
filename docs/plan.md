# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10 · Android: sdílení do CheckThatu · zkratka pro rychlé přidání (všechny desktopy) · Plasma: políčko a datum na střed řádku · Android: Material You všude · widget Týden s pruhy přes víc dní · server a desktopy: barva z palety a pořadí podkladových kalendářů · Android: barva podkladového kalendáře podle tapety · Android: výběr, mazání a řazení podkladových kalendářů · Android: jedno odsazení a zakulacení · Android: kulatá dlaždice synchronizace. Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Jen Android. Každá etapa = jedna větev a jeden PR. Podklad: snímky a video uživatele z 28. 12. 2026 (verze 0.16.0).

### Etapa V – Android: plynulé přechody v celé aplikaci

**Teď:** aplikace má animaci jen u řazení podkladových kalendářů a posunu kalendáře na týden. Všechno ostatní se objeví a zmizí ze snímku na snímek. Cíl: nic neskočí, ale nic ani nezdržuje.

**Pravidla** (jedno místo, `ui/Motion.kt`): malá změna (barva, políčko, text) 150–200 ms, objevení 250–300 ms, zmizení o něco rychlejší. Posun nejvýš 6–12 dp, žádné odskakování. Animace nikdy nebrání klepnutí a další vstup ji hned přesměruje. Žádná nová knihovna. S vypnutými animacemi v systému se vše přepne hned.

1. **Záložky** Agenda / Kalendář / Odpočty: krátké prolnutí (fade through). Zachovat pozici posunu, u + jen prolnout.
2. **Celé obrazovky** (Podkladové kalendáře, Server a token): příjezd zprava s prolnutím a zpět, i gestem Zpět. Dnes se vrací přes `return`, takže přepsat na jeden `AnimatedContent`.
3. **Panel dne v kalendáři:** vyjede zdola a zajede zpět; při zavření tažením dojede z místa, kde ho prst pustil. Při přepnutí na jiný den se prolne jen obsah a výška se změní plynule. Spodní odsazení kalendáře se mění spolu s panelem. Kroužek vybraného dne se prolne.
4. **Seznamy** (Agenda, Odpočty, panel dne): `animateItem()` – nová položka se prolne, smazaná zmizí a ostatní plynule dojedou. První načtení po otevření aplikace se neanimuje.
5. **Odškrtnutí:** fajfka se nakreslí, čtvereček se vyplní, text ztlumí. Stejně zpátky.
6. **Texty a hlášky:** chyby ve formulářích a prázdný stav („Nic naplánovaného“) se prolnou a místo pro ně se otevře plynule (`AnimatedVisibility`, `animateContentSize`). Název měsíce v kalendáři se prolne.
7. **Formuláře:** přepnutí Celý den, přidání konce, dny v týdnu u opakování a přepnutí adresa / soubor mění výšku plynule. Výběr barvy: kroužek se prolne.
8. **Výběr podkladových kalendářů:** přechod do výběru a zpět (zaškrtávátka, úchyty, spodní lišta) plynule.
9. **Widgety na ploše** plynulé přechody neumí (kreslí je launcher), zůstávají beze změny.

**Testy:** stávající testy obrazovek projdou s ručně posouvanými hodinami; Zpět uprostřed přechodu, rychlé střídání dnů a záložek, zavření panelu tažením, odškrtnutí a hned vrácení. **Na telefonu:** projít vše při 120 Hz a s vypnutými animacemi.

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
