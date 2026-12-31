#!/bin/sh
# For test_gnome.py: installs the packed GNOME extension the way checkthat-setup does
# (gnome-extensions pack/install, GSettings), then runs GNOME Shell headless with it
# and the test probe, until the probe is done. The Shell's log goes to stdout.
#
#   run.sh <unpacked checkthat-desktop folder> <scratch folder>
#
# Needs CHECKTHAT_URL and CHECKTHAT_TOKEN; CHECKTHAT_SHOTS for screenshots; CHECKTHAT_SHOWCASE
# for the picture of the README instead of the tests (showcase.py), CHECKTHAT_SCREEN its screen.
set -eu
pkg="$1"
scratch="$2"
here="$(cd "$(dirname "$0")" && pwd)"

export HOME="$scratch/home" XDG_RUNTIME_DIR="$scratch/run"
export XDG_CONFIG_HOME="$HOME/.config" XDG_DATA_HOME="$HOME/.local/share" XDG_CACHE_HOME="$HOME/.cache"
mkdir -p "$XDG_CONFIG_HOME/checkthat" "$XDG_DATA_HOME/gnome-shell/extensions"
mkdir -p -m 700 "$XDG_RUNTIME_DIR"
# The probe is the desktop portal here: the real one must not start and take its name first
mkdir -p "$XDG_DATA_HOME/dbus-1/services"
printf '[D-BUS Service]\nName=org.freedesktop.portal.Desktop\nExec=/bin/false\n' \
    > "$XDG_DATA_HOME/dbus-1/services/org.freedesktop.portal.Desktop.service"
printf 'CHECKTHAT_URL=%s\nCHECKTHAT_TOKEN=%s\nCHECKTHAT_LANG=cs\nCHECKTHAT_DESKTOP=gnome\n' \
    "$CHECKTHAT_URL" "$CHECKTHAT_TOKEN" > "$XDG_CONFIG_HOME/checkthat/desktop.env"

# Inside its own session bus (so GSettings and the Shell share one dconf)
exec dbus-run-session -- sh -c '
    set -eu
    "$0/checkthat-setup" --place >&2
    cp -r "$1/probe@checkthat-tests" "$XDG_DATA_HOME/gnome-shell/extensions/"
    gsettings set org.gnome.shell enabled-extensions "[\"checkthat@summit-w\", \"probe@checkthat-tests\"]"
    gnome-shell --headless --wayland --no-x11 --virtual-monitor "${CHECKTHAT_SCREEN:-1280x800}" > "$2/shell.log" 2>&1 &
    shell=$!
    for _ in $(seq 1 120); do
        grep -q "PROBE DONE" "$2/shell.log" && break
        kill -0 $shell 2>/dev/null || break
        sleep 1
    done
    kill $shell 2>/dev/null || true
    wait $shell 2>/dev/null || true
    cat "$2/shell.log"
' "$pkg" "$here" "$scratch"
