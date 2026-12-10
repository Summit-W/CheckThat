# CheckThat – plán

Co přijde dál. Hotový stav popisuje [architektura.md](architektura.md), rozhodnutí [rozhodnuti.md](rozhodnuti.md). Každou větší etapu dělat v nové konverzaci, podle tohoto souboru; po dokončení ji odsud odebrat, zapsat do architektury a rozhodnutí a podrobnosti případně do [archiv/](archiv/).

## Hotovo

Server se živými kopiemi a obnovou · import z TickTicku · Android (agenda, kalendář, odpočty, opakování, připomínky, 3 widgety) · widget pro Plasmu · zveřejnění (MIT, EN + CS) · podkladové kalendáře a kalendář po týdnech · rozšíření pro GNOME · widget pro Windows · desklet pro Cinnamon · úklid repa (prosinec 2026: data_id, razítka změn, `shared/`, zip pro Windows mimo image, dokumentace, úspornější synchronizace). Podrobnosti etap v [archiv/](archiv/).

## Další etapy

Pořadí: H → I → J → K. Každá etapa = jedna větev a jeden PR.

### Etapa H – připravit ke zveřejnění

1. **Kontrola osobních dat:** agent `opensource-sanitizer` na celé repo (soubory i historii od nového začátku v listopadu 2026). Skutečné nálezy opravit; sporné ukázat uživateli, ne mazat naslepo.
2. **Screenshoty do README** (EN i CS) s vymyšlenými daty: Android z Roborazzi, GNOME a Cinnamon z jejich testů (`CHECKTHAT_SHOTS`), Plasma z QML harnessu, pokud jde. Do `docs/screenshots/`, malé PNG (oříznout, zmenšit). Windows jen pokud ho CI job umí vyfotit; jinak vynechat.
3. **Kontrolní seznam čisté instalace** do popisu PR: kroky podle README (server v Dockeru, Android přes Obtainium, widget pro Plasmu / GNOME / Cinnamon, Windows), které uživatel projde na čistém virtuálním počítači. Co při tom najde, se opraví ve stejném PR.
4. **Dependabot** (`.github/dependabot.yml`): `gomod` (`/server`), `gradle` (`/android`), `nuget` (`/windows`), `github-actions` (`/`), `docker` (`/server`, build image). Jednou měsíčně, v každém ekosystému menší a opravné verze v jednom PR, hlavní verze zvlášť. Ověřit, že CI na PR od Dependabotu projde bez tajných klíčů.
5. **Smazat most** v `desktop/packaging/install.sh` (argument `cs`/`en`) hned, ne až po 2027-06 – staré návody nikdo jiný nepoužíval. Odebrat ho i ze sekce Mosty ke smazání.

### Etapa I – Android na F-Droidu (reprodukovatelný build)

Cíl: F-Droid postaví aplikaci ze zdrojů, ověří, že je bajtově stejná jako APK v GitHub releasu, a vydá APK podepsané **klíčem uživatele**. Obtainium i F-Droid jsou pak zaměnitelné bez přeinstalace.

1. **Reprodukovatelnost:** v `android/app/build.gradle.kts` vypnout `dependenciesInfo` (APK i bundle) a `vcsInfo`; pevné verze Gradle, AGP, JDK a build-tools; žádné časové razítko ani absolutní cesty v APK. Ověřit dvěma buildy v různých složkách (`apksigcopier compare` nebo `diffoscope` na nepodepsaném APK) a přidat to jako job do CI.
2. **Metadata v repu** podle fastlane: `fastlane/metadata/android/{en-US,cs-CZ}/` – `title.txt`, `short_description.txt` (do 80 znaků), `full_description.txt`, `changelogs/<versionCode>.txt`, `images/icon.png`, `images/phoneScreenshots/` (z etapy H). Release workflow začne psát changelog pro novou verzi.
3. **Soubor pro fdroiddata** `cz.checkthat.yml` připravit do `docs/fdroid/` (Builds podle tagu `vX.Y.Z`, podsložka `android`, `Binaries` = URL APK z GitHub releasu, `AllowedAPKSigningKeys` = SHA-256 certifikátu, `AutoUpdateMode: Version`, `UpdateCheckMode: Tags`). Otisk certifikátu dodá uživatel příkazem `keytool -printcert -jarfile checkthat-<verze>.apk` – tajné klíče z GitHubu nejsou dostupné.
4. **Návod pro uživatele** (česky, v popisu PR): účet na GitLabu, fork `fdroid/fdroiddata`, vložení souboru, merge request a co čekat (kontrola trvá týdny). Žádná anti-feature by neměla být potřeba; kdyby recenzenti něco chtěli, řeší se v další PR.
5. Po přijetí doplnit odkaz na F-Droid do README vedle Obtainia.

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

- [ ] Windows: ikona v oznamovací oblasti s počtem (zatím jen ⋯ → Ukončit).
- [ ] GNOME: případně zveřejnit na extensions.gnome.org; vyzkoušet na GNOME 47+.
- [ ] Okamžité změny (SSE) místo synchronizace každou minutu, jen pokud by minuta vadila.

## Mosty ke smazání

Kód, který převádí starší instalace a data, a kdy ho jde smazat (viz [rozhodnuti.md](rozhodnuti.md)):

- `desktop/packaging/install.sh`: argument `cs`/`en` ze starších návodů se ignoruje (nebere se jako token). Smazat po 2027-06.
