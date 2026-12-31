# CheckThat

Self-hosted TickTick replacement for one user, public under MIT. The apps and widgets speak 34 European languages (shared/i18n); the server and installers English only. Monorepo; how it all fits together is in `docs/architektura.md` (Czech) – read it first.
- `server/` Go + SQLite, Docker image `ghcr.io/summit-w/checkthat-server`, port 16384; also hands out the desktop widgets (`/desktop/…`, `/windows/…`).
- `android/` Kotlin/Compose/Glance app (`cz.checkthat`), overview in `android/README.md`.
- `desktop/` Plasma 6 plasmoid (`plasmoid/`, rules in `contents/code/logic.js`), GNOME Shell extension (`gnome/`, `logic.js` as an ES module via `packaging/logic-variant.sh`), Cinnamon desklet (`cinnamon/`, GNOME's modules converted by `packaging/cinnamon-desklet.sh`), shared installer/updater (`packaging/`).
- `windows/` WinUI 3 widget (C#, .NET 10): `CheckThat.Core` (rules from `logic.js`, sync, updates), `CheckThat` (UI in C# without XAML). Overview in `windows/README.md`.
- `shared/` – `sync.md` (the sync protocol), `logic-cases.json` (answers of the shared rules; the Windows and Android tests check against them) and `i18n/` (every text in every language; `generate.mjs` writes them for each platform).
- `docs/` (Czech): `architektura.md` (current state), `rozhodnuti.md` (decisions – read before changing behaviour), `plan.md` (next work), `design/` (screen mock-ups), `archiv/` (finished stage specs).

## Tests
- Server: `cd server && go test ./...`
- Desktop logic: `node --test desktop/tests/*.test.mjs`
- Android: `cd android && CHECKTHAT_SERVER_BIN=<built server> ./gradlew -q testDebugUnitTest` (logic + sync against the real server); screens as PNGs with `./gradlew -q recordRoborazziDebug` → `app/build/outputs/roborazzi/`.
- Desktop QML (PySide6 harness): `cd desktop && CHECKTHAT_SERVER_BIN=<built server> python -m unittest discover -s tests` (`pip install pyside6-essentials`)
- Plasma widget in real Plasma: `python3 -m unittest desktop.tests.test_plasma` (needs `plasmawindowed`, Fedora: `plasma-workspace`).
- Cinnamon desklet: `CHECKTHAT_SERVER_BIN=<built server> python3 -m unittest desktop.tests.test_cinnamon` (apt: `cinnamon xvfb xdotool dbus-x11 adwaita-icon-theme librsvg2-common`); `CHECKTHAT_SHOTS=<dir>` keeps screenshots of the card.
- GNOME extension: `CHECKTHAT_SERVER_BIN=<built server> python3 -m unittest desktop.tests.test_gnome` (apt: `gjs gir1.2-soup-3.0`; for the headless-Shell run also `gnome-shell gnome-shell-extension-prefs adwaita-icon-theme librsvg2-common` and a system bus: `mkdir -p /run/dbus && dbus-daemon --system --fork`). `CHECKTHAT_SHOTS=<dir>` keeps screenshots of the menu.
- Windows: `CHECKTHAT_SERVER_BIN=<built server> dotnet test windows/CheckThat.Core.Tests` (runs on Linux; .NET 10 SDK via `dotnet-install.sh --channel 10.0`). The app only builds on Windows (CI job "Windows widget" also starts it against a server and prints its memory); on Linux `dotnet build windows/CheckThat -t:Compile` checks the C#. After changing `logic.js`: `node desktop/tests/logic-cases.mjs > shared/logic-cases.json`, then make the C# match.

## Texts (key requirement)
Every user-facing text, in the product and in mock-ups, is strictly formal and professional: impersonal labels, real values below them, formal address (Czech vykání), no colloquialisms, no personified software. Read `CONTRIBUTING.md` → Writing texts before writing or changing any text, and check every new text against it before opening a PR.

## One consistent UI (key requirement)
The UI matters most to the user and has to be uniform. When a look, icon, colour, spacing, motion or label changes in one place, find every related place first (app screens, Android widgets, Plasma, GNOME, Cinnamon, Windows, mock-ups, screenshots in the docs) and change them in the same stage; use shared constants and components instead of copies. One meaning has one icon and one name everywhere. Each desktop widget still keeps its environment's native look. List the checked places in the PR.

## Workflow
- Work on a feature branch; never commit to main. Open PRs with `gh api repos/Summit-W/checkthat/pulls -f title=… -f head=… -f base=main -F body=@file` (`gh pr create` is blocked). Wait for CI (`gh api repos/Summit-W/checkthat/commits/<branch>/check-runs`).
- Tag pushes and GitHub secrets are not reachable from the sandbox. The user merges PRs and publishes releases on github.com (tag `vX.Y.Z` from main); the release workflow builds everything.
- Never commit personal data (TickTick exports, imports, tokens); sample data in tests and mock-ups stays made-up.
- Every user-facing text is in `shared/i18n/<language>.json` for all 34 languages (see CONTRIBUTING.md → Translations); after a change run `node shared/i18n/generate.mjs` (`--check` is in the tests). Screens in other languages: `CHECKTHAT_SCREEN_LANGS=de,fi,el ./gradlew recordRoborazziDebug`. The server and installers speak English only.
- Write to the user in Czech.
- A stage that changes a feature or a requirement described in `README.md` updates its text in the same PR (`node docs/images/check-readme.mjs` compares it with the sources, also in CI). Leave the pictures to Prepare release; new made-up data for them go to `shared/showcase.json`.
- When a stage is done: update `docs/architektura.md`, add its decisions to `docs/rozhodnuti.md`, remove it from `docs/plan.md`. Code that only moves older installs along goes to `docs/plan.md` → Mosty ke smazání.

## Keeping usage low
- Keep command output short (`tail`, `grep`, `--quiet`); don't print whole build logs or re-read big files.
- Look at rendered screenshots only when the look changed, cropped to the part that matters.
- Google Maven, Gradle and the Android SDK are reachable from the sandbox; there is no emulator (no KVM).
- Sandbox Android setup: unzip `commandlinetools-linux-*_latest.zip` from dl.google.com into `/opt/android-sdk/cmdline-tools/latest`, `sdkmanager "platforms;android-37.2" "build-tools;37.0.0"` (pipe through `tail -1`), `android/local.properties` with `sdk.dir=/opt/android-sdk`. repo1.maven.org answers 429 for Robolectric's `android-all-instrumented` jar: fetch it from `https://maven-central.storage-download.googleapis.com/maven2/…` into a folder and set `ROBOLECTRIC_DEPS_DIR` to it.
