# Contributing to CheckThat

Thanks for your interest! Bug reports, ideas and pull requests are all welcome. For anything bigger than a small fix, please open an issue first, so we can agree on the approach before you spend time on it.

CheckThat is deliberately small: one user, a few devices, few settings with sensible defaults. Features that make it noticeably more complex (accounts, sharing, tags, priorities…) are unlikely to be accepted – but do ask.

## The repository

| Folder | What | Language |
|---|---|---|
| [`server/`](server/) | sync server and the `checkthat` admin command | Go, SQLite (pure Go) |
| [`desktop/`](desktop/) | KDE Plasma 6 widget, GNOME Shell extension (`desktop/gnome`), their installer and updater | QML, JavaScript (GJS), shell |
| [`android/`](android/) | Android app and widgets | Kotlin, Jetpack Compose, Glance, Room |
| [`deploy/`](deploy/) | compose file and server guide | |
| [`docs/`](docs/) | design notes and screen mock-ups (Czech) | |

The Android app and the desktop widget share the sync rules: `android/…/logic/Outbox.kt` + `data/Repo.kt` and `desktop/plasmoid/contents/code/logic.js` must behave the same. The API only ever grows (new optional fields, new endpoints), so devices on different versions keep working together.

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

**Android** (JDK 21, Android SDK 35):

```bash
cd android
CHECKTHAT_SERVER_BIN=/tmp/checkthat ./gradlew testDebugUnitTest   # logic + sync against a real server
./gradlew recordRoborazziDebug         # screens as images in app/build/outputs/roborazzi/
./gradlew assembleDebug
```

**Server image:**

```bash
docker build -f server/Dockerfile -t checkthat-server .
```

CI runs all of this on every pull request.

## Translations

The apps are in English and Czech and follow the system language.

- **Android:** `android/app/src/main/res/values/strings.xml` (English) and `values-cs/strings.xml` (Czech).
- **Desktop widget:** the `TEXTS` table at the top of `desktop/plasmoid/contents/code/logic.js` (the GNOME extension uses it too; its settings window's few own texts are in `desktop/gnome/prefs.js`).
- **Installer:** the `m "English" "Česky"` calls in `desktop/packaging/install.sh`.
- **Windows widget:** the shared texts come from `TEXTS` in `logic.js` (regenerate with `node windows/tools/texts.mjs > windows/CheckThat.Core/Texts.g.cs`); its own few are in `windows/CheckThat.Core/Texts.cs`, the installer's in the `M 'English' 'Česky'` calls in `windows/packaging/install.ps1`.

When you add a text, add it in both languages. Check that longer translations still fit (the screenshot tests render the Android screens in both languages). A new language is welcome too – open an issue first.

## Pull requests

- Branch from `main`, keep a pull request to one topic.
- Add or update tests for what you change.
- Keep the existing style: plain code, short comments that say *why*.
- Never commit personal data, tokens or keys.

## Releases (maintainer)

One version covers the whole project. On GitHub: **Releases → Draft a new release → tag `vX.Y.Z` on `main` → Generate release notes → Publish**. The release workflow then builds and attaches everything:

- the server image `ghcr.io/summit-w/checkthat-server:<version>` and `:latest` (amd64 and arm64), carrying the desktop widget,
- `docker-compose.yml`,
- the signed `checkthat-<version>.apk` for Obtainium.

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

Without these secrets the release stops before publishing anything, and CI signs APKs with a debug key only. Secrets are never visible to anyone, and pull requests from forks don't get them.
