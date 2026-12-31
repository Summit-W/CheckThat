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
# The probe is the desktop portal here: the real one must not start and take its name first
mkdir -p "$XDG_DATA_HOME/dbus-1/services"
printf '[D-BUS Service]\nName=org.freedesktop.portal.Desktop\nExec=/bin/false\n' \
    > "$XDG_DATA_HOME/dbus-1/services/org.freedesktop.portal.Desktop.service"
printf 'CHECKTHAT_URL=%s\nCHECKTHAT_TOKEN=%s\nCHECKTHAT_DESKTOP=cinnamon\n' \
    "$CHECKTHAT_URL" "$CHECKTHAT_TOKEN" > "$XDG_CONFIG_HOME/checkthat/desktop.env"

# A free display: Xvfb writes its number once it is ready. On a busy CI runner it can
# take a while or die on start, so wait up to 30 s, try once more, and stop with its
# log instead of running Cinnamon on an empty DISPLAY.
start_xvfb() {
    : > "$scratch/display"
    Xvfb -displayfd 3 -screen 0 "${CHECKTHAT_SCREEN:-1440x900}x24" +extension GLX 3> "$scratch/display" >"$scratch/xvfb.log" 2>&1 &
    xvfb=$!
    for _ in $(seq 1 300); do
        [ -s "$scratch/display" ] && return 0
        kill -0 $xvfb 2>/dev/null || return 1
        sleep 0.1
    done
    kill $xvfb 2>/dev/null || true
    return 1
}
if ! start_xvfb && ! start_xvfb; then
    echo "PROBE ERROR Xvfb did not start:"
    cat "$scratch/xvfb.log"
    exit 1
fi
export DISPLAY=":$(cat "$scratch/display")"

# Inside its own session bus (so GSettings, Cinnamon and the probe share it)
dbus-run-session -- sh -c '
    "$0/checkthat-setup" --place >&2
    # Czech picked in the desklet'"'"'s settings (the installer leaves the system'"'"'s language)
    python3 -c "import json, sys; p = sys.argv[1]; d = json.load(open(p)); d[\"language\"][\"value\"] = \"cs\"; json.dump(d, open(p, \"w\"))" \
        "$XDG_CONFIG_HOME/cinnamon/spices/checkthat@summit-w/checkthat@summit-w.json"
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
