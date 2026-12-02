# CheckThat

Self-hosted TickTick replacement for one user, public under MIT (English + Czech). Monorepo:
- `server/` Go, Docker image `ghcr.io/summit-w/checkthat-server`, HTTP on port 16384 by default (`CHECKTHAT_PORT`); users reach it over LAN, VPN or an HTTPS reverse proxy. Also serves the desktop widget (`/desktop/install`, `/desktop/version`, tarball).
- `desktop/` KDE Plasma 6 plasmoid (`desktop/plasmoid`, QML + `contents/code/logic.js`) and its installer/updater (`desktop/packaging`). Stage D (`docs/desktop.md`) is done; design in `docs/desktop-design/`.
- `android/` Kotlin/Compose/Glance app (`cz.checkthat`) – spec in `docs/android.md`, design in `docs/android-design/`, overview in `android/README.md`. Sync rules mirror `logic.js`.
- `docs/navrh.md` – agreed design and decisions (Czech). Read it before changing behaviour.
- `windows/` WinUI 3 widget for Windows (C#, .NET 8): `CheckThat.Core` (rules rewritten from `logic.js`, local copy, sync, updates; no UI), `CheckThat` (the app, UI in C# without XAML), `packaging/` (`pack.ps1` → `checkthat-windows.zip`, `install.ps1` served at `/windows/install`). Overview in `windows/README.md`.
- Background iCal calendars + the week-scrolling calendar: `docs/podklady.md` (all stages done), design in `docs/podklady-design/`.
- More desktops: `docs/platformy.md` – stage G (Windows) done; E (GNOME) and F (Cinnamon) to do.
- **Next work:** automatic server updates (`docs/navrh.md` → Postup, step 7).

## Tests
- Server: `cd server && go test ./...`
- Desktop logic: `node --test desktop/tests/*.test.mjs`
- Android: `cd android && CHECKTHAT_SERVER_BIN=<built server> ./gradlew -q testDebugUnitTest` (logic + sync against the real server); screens as PNGs with `./gradlew -q recordRoborazziDebug` → `app/build/outputs/roborazzi/`.
- Desktop QML (PySide6 harness): `cd desktop && CHECKTHAT_SERVER_BIN=<built server> python -m unittest discover -s tests` (`pip install pyside6-essentials`)
- Windows: `CHECKTHAT_SERVER_BIN=<built server> dotnet test windows/CheckThat.Core.Tests` (runs on Linux; .NET 8 SDK via `dotnet-install.sh --channel 8.0`). The app only builds on Windows (CI job "Windows widget" also starts it against a server and prints its memory); on Linux `dotnet build windows/CheckThat -t:Compile` checks the C#. After changing `logic.js`: `node desktop/tests/logic-cases.mjs > desktop/tests/fixtures/logic-cases.json` and `node windows/tools/texts.mjs > windows/CheckThat.Core/Texts.g.cs`, then make the C# match.

## Workflow
- Work on a feature branch; never commit to main. Open PRs with `gh api repos/Summit-W/checkthat/pulls -f title=… -f head=… -f base=main -F body=@file` (`gh pr create` is blocked). Wait for CI (`gh api repos/Summit-W/checkthat/commits/<branch>/check-runs`).
- Tag pushes and GitHub secrets are not reachable from the sandbox. The user merges PRs and publishes releases on github.com (tag `vX.Y.Z` from main); the release workflow builds everything.
- Never commit personal data (TickTick exports, imports, tokens); sample data in tests and mock-ups stays made-up.
- Every user-facing text exists in English and Czech (see CONTRIBUTING.md → Translations); check that layouts still fit both.
- Write to the user in Czech.

## Keeping usage low
- Keep command output short (`tail`, `grep`, `--quiet`); don't print whole build logs or re-read big files.
- Look at rendered screenshots only when the look changed, cropped to the part that matters.
- Google Maven, Gradle and the Android SDK are reachable from the sandbox; there is no emulator (no KVM).
- Sandbox Android setup: unzip `commandlinetools-linux-*_latest.zip` from dl.google.com into `/opt/android-sdk/cmdline-tools/latest`, `sdkmanager "platforms;android-35" "build-tools;35.0.0"` (pipe through `tail -1`), `android/local.properties` with `sdk.dir=/opt/android-sdk`. repo1.maven.org answers 429 for Robolectric's `android-all-instrumented` jar: fetch it from `https://maven-central.storage-download.googleapis.com/maven2/…` into a folder and set `ROBOLECTRIC_DEPS_DIR` to it.
