#!/bin/sh
# CheckThat · installs the widget for KDE Plasma 6
#
#   curl -fsSL http://<server>:<port>/desktop/install | sh -s <token>
#   curl -fsSL http://<server>:<port>/desktop/install | sh -s <token> cs   (widget in Czech)
#   curl -fsSL http://<server>:<port>/desktop/install | sh -s en           (only change the language)
#
# Downloads the widget from your CheckThat server, installs it into Plasma, puts
# it on the desktop with the server address and token, and turns on automatic
# updates. Running it again reinstalls and keeps the settings.
set -eu

SERVER="{{SERVER}}"
TOKEN=""
LANGUAGE=""
for arg in "$@"; do
    case "$arg" in
        cs|en) LANGUAGE="$arg" ;;
        *)     TOKEN="$arg" ;;
    esac
done
APP="$HOME/.local/share/checkthat"
CONFIG="${XDG_CONFIG_HOME:-$HOME/.config}/checkthat"
UNITS="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"

if [ -z "$LANGUAGE" ] && [ -f "$CONFIG/desktop.env" ]; then
    LANGUAGE="$(sed -n 's/^CHECKTHAT_LANG=//p' "$CONFIG/desktop.env")"
fi
if [ -z "$LANGUAGE" ]; then
    case "${LC_ALL:-${LC_MESSAGES:-${LANG:-}}}" in cs*) LANGUAGE=cs ;; *) LANGUAGE=en ;; esac
fi
[ "$LANGUAGE" = cs ] || LANGUAGE=en

# m "English" "Česky": the message in the widget's language
m() { if [ "$LANGUAGE" = cs ]; then printf '%s' "$2"; else printf '%s' "$1"; fi; }
say()  { printf '  %s\n' "$*"; }
fail() { printf '\n  ✗ %s\n\n' "$*" >&2; exit 1; }
has_tty() { ( : < /dev/tty ) 2>/dev/null; }  # piped from curl, questions go to the terminal

printf '\n  CheckThat · %s\n\n' "$(m "Plasma widget" "widget pro Plasmu")"

if ! command -v kpackagetool6 >/dev/null 2>&1 || ! command -v plasmashell >/dev/null 2>&1; then
    fail "$(m "The widget needs KDE Plasma 6 (kpackagetool6 or plasmashell is missing)." "Widget je pro KDE Plasma 6 (chybí kpackagetool6 nebo plasmashell).")"
fi

# Pinned to the corner of the screen, the widget is a Wayland layer surface (layer-shell-qt).
# Without it the widget still works, as an ordinary desktop widget.
if ! ls /usr/lib*/qt6/qml/org/kde/layershell/qmldir /usr/lib/*/qt6/qml/org/kde/layershell/qmldir >/dev/null 2>&1; then
    if command -v dnf >/dev/null 2>&1; then package="dnf install -y layer-shell-qt"
    elif command -v apt-get >/dev/null 2>&1; then package="apt-get install -y layer-shell-qt"
    elif command -v zypper >/dev/null 2>&1; then package="zypper --non-interactive install layer-shell-qt6"
    elif command -v pacman >/dev/null 2>&1; then package="pacman -S --needed --noconfirm layer-shell-qt"
    else package=""
    fi
    skipped="$(m "! layer-shell-qt is not installed, the widget will sit on the desktop like any other" "! layer-shell-qt se nenainstaloval, widget bude na ploše jako ostatní")"
    if [ -n "$package" ] && has_tty; then
        say "$(m "Installing layer-shell-qt (asks for your password)" "Doinstaluji layer-shell-qt (zeptá se na heslo)")"
        sudo $package < /dev/tty || say "$skipped"
    else
        say "$skipped"
    fi
fi

# ── token ────────────────────────────────────────────────────
if [ -z "$TOKEN" ] && [ -f "$CONFIG/desktop.env" ]; then
    TOKEN="$(sed -n 's/^CHECKTHAT_TOKEN=//p' "$CONFIG/desktop.env")"
fi
if [ -z "$TOKEN" ]; then
    has_tty || fail "$(m "No token. Run: curl -fsSL $SERVER/desktop/install | sh -s <token>" "Chybí token. Spusť: curl -fsSL $SERVER/desktop/install | sh -s <token>")"
    printf '  %s: ' "$(m "Device token" "Token zařízení")"
    read -r TOKEN < /dev/tty
fi
code="$(curl -s -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $TOKEN" "$SERVER/api/v1/sync?since=999999999" || true)"
case "$code" in
    200) say "✓ $(m "server $SERVER answers, the token is valid" "server $SERVER odpovídá, token platí")" ;;
    401) fail "$(m "The server did not accept the token. Create a new one on the server: checkthat token create <device name>" "Server token nepřijal. Nový vytvoříš na serveru: checkthat token create <název zařízení>")" ;;
    *)   fail "$(m "Cannot reach the server at $SERVER (HTTP $code)." "Server $SERVER nejde zastihnout (HTTP $code).")" ;;
esac
if [ "$LANGUAGE" = cs ]; then say "✓ jazyk: čeština"; else say "✓ language: English"; fi

# ── widget ───────────────────────────────────────────────────
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
curl -fsS -o "$tmp/widget.tar.gz" "$SERVER/desktop/checkthat-desktop.tar.gz" || fail "$(m "Downloading the widget failed." "Stažení widgetu se nepovedlo.")"
tar -xzf "$tmp/widget.tar.gz" -C "$tmp"
version="$(cat "$tmp/checkthat-desktop/VERSION")"
mkdir -p "$APP/versions"
rm -rf "$APP/versions/$version"
mv "$tmp/checkthat-desktop" "$APP/versions/$version"
ln -sfn "versions/$version" "$APP/current"
say "✓ widget $version"

# ── settings ────────────────────────────────────────────────
mkdir -p "$CONFIG"
umask 077
printf 'CHECKTHAT_URL=%s\nCHECKTHAT_TOKEN=%s\nCHECKTHAT_LANG=%s\n' "$SERVER" "$TOKEN" "$LANGUAGE" > "$CONFIG/desktop.env"
umask 022

# ── CheckThat 0.4 and older ran the widget as a separate service ─
if [ -f "$UNITS/checkthat-widget.service" ]; then
    systemctl --user disable --now checkthat-widget.service >/dev/null 2>&1 || true
    rm -f "$UNITS/checkthat-widget.service"
fi

# ── into Plasma ────────────────────────────────────────────────
"$APP/current/checkthat-setup" --place || fail "$(m "Adding the widget to Plasma failed." "Widget se do Plasmy nepodařilo přidat.")"
say "✓ $(m "the widget is on the desktop (move and resize it in Plasma's edit mode)" "widget je na ploše (posunout a zvětšit ho jde v režimu úprav plochy)")"

# ── updates (systemd) ────────────────────────────────────
mkdir -p "$UNITS"
cat > "$UNITS/checkthat-update.service" <<'UNIT'
[Unit]
Description=CheckThat widget update

[Service]
Type=oneshot
ExecStart=%h/.local/share/checkthat/current/checkthat-update
UNIT
cat > "$UNITS/checkthat-update.timer" <<'UNIT'
[Unit]
Description=Hourly check for a new CheckThat widget

[Timer]
OnStartupSec=2min
OnUnitActiveSec=1h

[Install]
WantedBy=timers.target
UNIT
systemctl --user daemon-reload
systemctl --user enable --now checkthat-update.timer >/dev/null 2>&1
say "✓ $(m "updates itself" "aktualizuje se samo")"

printf '\n  %s ~/.local/share/checkthat/current/checkthat-uninstall\n\n' "$(m "Done. To uninstall:" "Hotovo. Odinstalace:")"
