# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace) · příprava ke zveřejnění (kontrola osobních dat, README jen anglicky se screenshoty, Dependabot) · Android reprodukovatelně pro F-Droid · Plasma: hostitel karty v rohu nechytá myš · Windows na .NET 10. Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Pořadí: J → K. Každá etapa = jedna větev a jeden PR.

### Etapa J – Android: sdílení do CheckThatu

1. Aplikace přijímá `ACTION_SEND` s `text/plain` (Sdílet → CheckThat) a otevře obrazovku **Nová položka** předvyplněnou; uloží se až po potvrzení uživatelem.
2. **Rozdělení textu:** je-li `EXTRA_SUBJECT` (e-mail), je to název a celý text jde do poznámky. Jinak první neprázdný řádek = název, zbytek = poznámka. Příliš dlouhý název se zkrátí na hranici slova a celý původní řádek zůstane v poznámce.
3. Na názvu běží stejné rozpoznání dnes/zítra/pozítří a času jako při ručním psaní.
4. Funguje i bez spojení se serverem (běžná fronta změn). Rozdělení textu jako čistá funkce v `logic/` s testy; obrazovka v Roborazzi. Nové texty (pokud budou) do všech 34 jazyků.

### Etapa K – klávesová zkratka pro rychlé přidání

1. Globální zkratka otevře pole **Přidat úkol…** se zaměřeným kurzorem tak, aby bylo vidět i přes otevřená okna (widget jinak leží pod okny). Esc nebo uložení ho zase schová.
2. **Výchozí zkratka:** Meta+Shift+T, pokud v daném prostředí není obsazená; jinak Meta+Alt+T – na všech platformách stejná. Před volbou ověřit výchozí zkratky Plasmy 6, GNOME, Cinnamonu a Windows 11 (podezřelé: ve Windows Win+Shift+T prochází hlavní panel pozpátku a Win+Alt+T může patřit Herní liště). Jsou-li ve Windows obsazené obě, navrhnout uživateli jinou a počkat na odpověď.
3. Zkratka jde změnit v nastavení každého widgetu; když ji systém odmítne (je obsazená), nastavení to ukáže.
4. Plasma: globální zkratka plasmoidu; GNOME: klávesová vazba rozšíření (otevře menu v horní liště s polem); Cinnamon: vazba deskletu; Windows: `RegisterHotKey`, okno do popředí. Testy v harnessu každé platformy tam, kde jdou; nové texty do všech 34 jazyků.

## Menší věci

- [ ] F-Droid: po přijetí receptu (`docs/fdroid/cz.checkthat.yml`) do fdroiddata doplnit odkaz na F-Droid do README a `android/README.md` vedle Obtainia; v receptu případně `commit:` na celý hash.
- [ ] Windows: ikona v oznamovací oblasti s počtem (zatím jen ⋯ → Ukončit).
- [ ] GNOME: případně zveřejnit na extensions.gnome.org; vyzkoušet na GNOME 47+.
- [ ] Okamžité změny (SSE) místo synchronizace každou minutu, jen pokud by minuta vadila.

### Z kontroly celého repa (prosinec 2026), zatím neopravené

Ověřené, ale větší nebo čekají na rozhodnutí:

- [ ] **Rozhodnout:** server stahuje podkladové kalendáře z libovolné adresy, i z `127.0.0.1`, sítě LAN a sítě Dockeru (SSRF; zneužít jde jen s platným tokenem). Zakázat soukromé adresy (a povolit je proměnnou pro kalendáře v LAN, např. Nextcloud doma)?
- [ ] **Rozhodnout:** „poslední zápis vyhrává“ věří hodinám klienta; zařízení s hodinami v budoucnu (rok 2099) vyhraje každý konflikt navždy. Odmítnout `updated_at` víc než den před časem serveru?
- [ ] Desktop počítá opakování v časovém pásmu počítače, Android v pásmu položky (`item.tz`): u položky z jiného pásma se odškrtnutí posune jinam. Sjednotit (`logic.js` přes `Intl`) a přidat do `logic-cases.json` případ s cizím pásmem.
- [ ] Odmítnutá úprava existující položky zůstane v místní kopii (všichni klienti), dokud ji nezmění jiné zařízení. Vrátit serverovou verzi (stáhnout ji znovu).
- [ ] Změna adresy serveru během synchronizace (Plasma, GNOME) může smíchat data dvou serverů: odpovědi starého kola ignorovat (číslo kola).
- [ ] Změna adresy serveru (Android `connect`, Windows `Configure`) zahodí neodeslané změny bez varování; adresy porovnávat normalizované a s neprázdnou frontou se zeptat.
- [ ] Windows: když nová verze po aktualizaci spadne hned po startu, nic nespustí tu starou (přepnout spouštění až po úspěšném startu nové).
- [ ] Android: připomínka, která měla zazvonit, když byl telefon vypnutý, se ztratí (po startu ukázat zmeškané za posledních pár hodin).
- [ ] F-Droid staví APK s JDK z Debianu, CI kontroluje reprodukovatelnost s Temurinem: kontrolu spustit v kontejneru jako F-Droid.
- [ ] Akce třetích stran ve workflow připnout na SHA (Dependabot je udržuje).
- [ ] Drobnosti: Cinnamon neodebírá `idle_add` při odebrání deskletu; Windows `async void ShowNotice`; server `calendars.Update` čte mimo zámek, chyba kalendáře s měnícím se textem zvedá `rev` každou hodinu, `/health` bez přihlášení ukazuje text chyby zrcadla (cesty).

## Mosty ke smazání

Kód, který převádí starší instalace a data, a kdy ho jde smazat (viz [rozhodnuti.md](rozhodnuti.md)):

- (nic)

Dočasná obejití:

- `android/build.gradle.kts`: R8 připnuté na 9.6.1. Odebrat, až AGP přinese R8 9.6 nebo novější (dokud je připnuté, nové AGP s ním dostane starší R8, než by mělo).
