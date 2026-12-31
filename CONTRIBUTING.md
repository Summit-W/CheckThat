# Contributing to CheckThat

Thanks for your interest! Bug reports, ideas and pull requests are all welcome. For anything bigger than a small fix, please open an issue first, so we can agree on the approach before you spend time on it.

CheckThat is deliberately small: one user, a few devices, few settings with sensible defaults. Features that make it noticeably more complex (accounts, sharing, tags, priorities…) are unlikely to be accepted – but do ask.

## The repository

| Folder | What | Language |
|---|---|---|
| [`server/`](server/) | sync server and the `checkthat` admin command | Go, SQLite (pure Go) |
| [`desktop/`](desktop/) | KDE Plasma 6 widget, GNOME Shell extension (`desktop/gnome`), Cinnamon desklet (`desktop/cinnamon`), their installer and updater | QML, JavaScript (GJS), shell |
| [`android/`](android/) | Android app and widgets | Kotlin, Jetpack Compose, Glance, Room |
| [`windows/`](windows/) | Windows widget | C#, .NET 10, WinUI 3 |
| [`shared/`](shared/) | the sync protocol and the cases every client's rules are checked against | |
| [`deploy/`](deploy/) | compose file and server guide | |
| [`docs/`](docs/) | architecture, decisions and plans, screen mock-ups (Czech) | |

All clients share the sync rules, written once per language: `logic.js` (Plasma, GNOME, Cinnamon), `windows/CheckThat.Core/Rules.cs` and `android/…/logic/`. [`shared/sync.md`](shared/sync.md) describes them; the Windows and Android tests check their rules against the answers `logic.js` gives (`shared/logic-cases.json`). The API only ever grows (new optional fields, new endpoints), so devices on different versions keep working together. How it all fits together: [`docs/architektura.md`](docs/architektura.md) (Czech).

## Building and testing

**Server** (Go 1.26):

```bash
cd server
go test ./...
CHECKTHAT_DB=dev.db go run . serve          # http://localhost:16384
CHECKTHAT_DB=dev.db go run . token create dev
```

**Desktop widget** (Node 20+, Python 3 with PySide6 for the widget tests; gjs with Soup 3 for the GNOME extension's, GNOME Shell 46+ to run it headless):

```bash
node --test desktop/tests/*.test.mjs
(cd server && go build -o /tmp/checkthat .)
pip install pyside6-essentials
cd desktop && CHECKTHAT_SERVER_BIN=/tmp/checkthat python3 -m unittest discover -s tests
```

The GNOME tests (`desktop/tests/test_gnome.py`) skip what they can't run here: the store needs `gjs` and `gir1.2-soup-3.0`; the run inside a headless GNOME Shell needs `gnome-shell`, `gnome-shell-extension-prefs`, `adwaita-icon-theme`, `librsvg2-common` and a system D-Bus (Ubuntu 24.04 has all of them; CI's "GNOME extension" job installs them). Set `CHECKTHAT_SHOTS=<folder>` to keep its screenshots of the menu.

The Plasma test (`desktop/tests/test_plasma.py`) loads the widget in real Plasma (`plasmawindowed` off screen) and needs `plasmawindowed` (Fedora: `plasma-workspace`) and `dbus-run-session`; CI's "Plasma widget in real Plasma" job runs it in a Fedora container.

The Cinnamon test (`desktop/tests/test_cinnamon.py`) runs the desklet inside Cinnamon on a virtual screen and needs `cinnamon`, `xvfb`, `xdotool`, `dbus-x11`, `adwaita-icon-theme` and `librsvg2-common` (Ubuntu 24.04 has Cinnamon 6.0; CI's "Cinnamon desklet" job installs them). `CHECKTHAT_SHOTS` keeps its screenshots of the card too.

**Android** (JDK 21, Android SDK platform 37.2):

```bash
cd android
CHECKTHAT_SERVER_BIN=/tmp/checkthat ./gradlew testDebugUnitTest   # logic + sync against a real server
./gradlew recordRoborazziDebug         # screens as images in app/build/outputs/roborazzi/
./gradlew assembleDebug
```

**Windows widget** (.NET 10 SDK; the tests run on Linux too, the app itself builds only on Windows):

```bash
CHECKTHAT_SERVER_BIN=/tmp/checkthat dotnet test windows/CheckThat.Core.Tests
dotnet build windows/CheckThat -t:Compile     # on Linux: checks the C# of the app
```

After changing `logic.js`, regenerate the shared cases, then make `Rules.cs` and the Kotlin rules match:

```bash
node desktop/tests/logic-cases.mjs > shared/logic-cases.json
```

**Server image:**

```bash
docker build -f server/Dockerfile -t checkthat-server .
```

CI runs the parts a pull request touches (and everything on `main`).

## Translations

The apps and widgets speak 34 European languages and follow the system language (English for any other); each widget can also be set to a language in its settings. The server and the installers speak English only.

Every text is in [`shared/i18n/`](shared/i18n/), one file per language (`en.json` is the reference, `languages.json` lists them). `node shared/i18n/generate.mjs` writes them for each platform: `TEXTS` in `desktop/plasmoid/contents/code/logic.js` (Plasma, GNOME, Cinnamon), `windows/CheckThat.Core/Texts.g.cs`, `android/…/logic/TextTables.g.kt` and the Android `res/values-*/strings.xml`. The tests run it with `--check`: it fails when a language lacks a text, has the wrong `{placeholders}` or plural forms, or a generated file is out of date.

- A text with a number can have plural forms (`{"one": …, "few": …, "other": …}`, the categories CLDR gives the language); `{nth}` is the number as an ordinal.
- `locale` holds the date words and patterns, the plural and ordinal rules (`shared/i18n/rules.mjs`, checked against `Intl.PluralRules`) and the ordinal forms; `recognize` the words for today, tomorrow and the day after tomorrow that a new item's text is searched for.
- Check that longer texts still fit: `CHECKTHAT_SCREEN_LANGS=de,fi,el ./gradlew recordRoborazziDebug` draws the Android screens in those languages too.

Corrections from native speakers are very welcome.

### Writing texts

Every text a user sees is formal, neutral and precise, in every language. This is a requirement for each change, not a matter of taste. It follows the [Android settings guidelines](https://source.android.com/docs/core/settings/settings-guidelines).

- **Labels are impersonal nouns** ("Background activity", not "Runs on time"). The line below shows the current value or state, not a description of the label.
- **Address the user formally** where the language's software does (Czech *zadejte*, not *zadej*; German *Sie*), and only when needed.
- **No colloquial words, jokes or exclamation marks.** The software is not a person: no first person, no "the widget doesn't know the server".
- **Errors say what happened, then what to do**: "Server unavailable. Check the address and the network connection."
- **Buttons name the action** ("Save", "Connect"). The same thing has the same name everywhere, in the app and in every widget.
- Sentence case, numerals, short sentences, no jargon where a common word exists.

## Pull requests

- Branch from `main`, keep a pull request to one topic.
- Write the title in English and name the change in it: the release notes are generated from the titles.
- A change of a feature or a requirement described in `README.md` updates its text in the same pull request. Its pictures are left to the release.
- Add or update tests for what you change.
- Keep the existing style: plain code, short comments that say *why*.
- Never commit personal data, tokens or keys.
- Code that only moves older installs or data along (a "bridge") says in a comment when it can go, and is listed in [`docs/plan.md`](docs/plan.md) → Mosty ke smazání.

## Releases (maintainer)

One version covers the whole project. First, in a pull request, raise the app's version in `android/version.properties` (`versionName=X.Y.Z`, `versionCode` = X·10000 + Y·100 + Z) and add `fastlane/metadata/android/en-US/changelogs/<versionCode>.txt` (what's new, shown by F-Droid). **Actions → Prepare release → Run workflow** with the version (and optionally the notes, items separated by `;`) does both on a branch `verze-X.Y.Z` and opens its pull request, or leaves a link to open it if Actions may not open pull requests in the repository settings.

It also renews the pictures of the main page and F-Droid: it takes the screenshots (`showcase-*`) of the passed CI run on the last commit in `main`, composes them with `docs/images/render.mjs`, checks `README.md` against the sources with `docs/images/check-readme.mjs` and records the version and the commit in `docs/images/made-from.json`. The pull request lists the changed pictures and what is left to a person. If a screenshot is missing or the text does not match, the workflow stops and says why. When a widget or the app changes after that, run it again with the same version (delete the branch `verze-X.Y.Z` first). The option *Trial* does everything on the chosen branch without a pull request and attaches the result to the run.

The release workflow stops if the tag, the file and the pictures differ, if the app or a widget changed since the pictures were made, or if CI fails on that commit (it waits for CI still running). Then on GitHub: **Releases → Draft a new release → tag `vX.Y.Z` on `main` → Generate release notes → Publish**. The release workflow then builds and attaches everything:

- the server image `ghcr.io/summit-w/checkthat-server:<version>` and `:latest` (amd64 and arm64), carrying the desktop widget,
- `docker-compose.yml`,
- `checkthat-windows.zip`, the Windows widget (the server fetches it from the release),
- the signed `checkthat-<version>.apk` (phones, also through Obtainium); F-Droid builds the same tag, checks that its build matches this APK and then publishes it (reproducible build, CI job "Android reproducible build").

### Android signing key

Android only accepts an update signed with the same key as the first install, so the key is created once and kept in the repository's secrets. Forks that publish their own APKs need their own key:

1. Create it (any machine with Java; choose and remember a password):
   ```bash
   keytool -genkeypair -keystore checkthat.jks -alias checkthat -keyalg RSA -keysize 4096 \
     -validity 36500 -dname "CN=CheckThat"
   base64 -w0 checkthat.jks > checkthat.jks.b64
   ```
2. On GitHub: **Settings → Secrets and variables → Actions → New repository secret**
   - `ANDROID_KEYSTORE_B64` = the contents of `checkthat.jks.b64`
   - `ANDROID_KEYSTORE_PASSWORD` = the password
3. Back up `checkthat.jks` and the password outside GitHub, delete the `.b64` file, never commit the key.

Without these secrets the release stops before publishing anything. CI never signs: an APK that phones accept as an update comes only from a release. Secrets are never visible to anyone, and pull requests from forks don't get them.
