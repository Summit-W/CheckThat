#!/bin/sh
# For test_cinnamon.py: installs the packed desklet the way checkthat-setup does, then
# runs Cinnamon on a virtual X screen (Xvfb) with it and drives it with probe.py, which
# clicks and types like a person (xdotool) and looks inside over Cinnamon's D-Bus Eval.
# Cinnamon's log and the probe's lines go to stdout.
#
#   run.sh <unpacked checkthat-desktop folder> <scratch folder>
#
# Needs CHECKTHAT_URL and CHECKTHAT_TOKEN; CHECKTHAT_SHOTS for screenshots.
set -eu
pkg="$1"
scratch="$2"
here="$(cd "$(dirname "$0")" && pwd)"

export HOME="$scratch/home" XDG_RUNTIME_DIR="$scratch/run"
export XDG_CONFIG_HOME="$HOME/.config" XDG_DATA_HOME="$HOME/.local/share" XDG_CACHE_HOME="$HOME/.cache"
export XDG_SESSION_TYPE=x11 XDG_CURRENT_DESKTOP=X-Cinnamon
mkdir -p "$XDG_CONFIG_HOME/checkthat"
mkdir -p -m 700 "$XDG_RUNTIME_DIR"
printf 'CHECKTHAT_URL=%s\nCHECKTHAT_TOKEN=%s\nCHECKTHAT_LANG=cs\nCHECKTHAT_DESKTOP=cinnamon\n' \
    "$CHECKTHAT_URL" "$CHECKTHAT_TOKEN" > "$XDG_CONFIG_HOME/checkthat/desktop.env"

# A free display: Xvfb writes its number once it is ready
Xvfb -displayfd 3 -screen 0 1440x900x24 +extension GLX 3> "$scratch/display" >/dev/null 2>&1 &
xvfb=$!
for _ in $(seq 1 50); do
    [ -s "$scratch/display" ] && break
    sleep 0.1
done
export DISPLAY=":$(cat "$scratch/display")"

# Inside its own session bus (so GSettings, Cinnamon and the probe share it)
dbus-run-session -- sh -c '
    "$0/checkthat-setup" --place >&2
    # No pop-ups over the card (here: about panel applets that miss parts of a full desktop)
    gsettings set org.cinnamon.desktop.notifications display-notifications false
    cinnamon --replace > "$2/cinnamon.log" 2>&1 &
    cinnamon=$!
    python3 "$1/probe.py" > "$2/probe.log" 2>&1 || true
    kill $cinnamon 2>/dev/null || true
    wait $cinnamon 2>/dev/null || true
    cat "$2/cinnamon.log" "$2/probe.log"
' "$pkg" "$here" "$scratch"
kill $xvfb 2>/dev/null || true
