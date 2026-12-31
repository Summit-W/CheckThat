#!/bin/sh
# Runs a command with the computer's clock set to the `now` of shared/showcase.json, so that the pictures for
# the README show the same date every time, then sets the clock right again. Only for CI (it needs sudo).
set -eu
[ "${GITHUB_ACTIONS:-}" = true ] || { echo "This sets the computer's clock: only for CI." >&2; exit 1; }
root="$(cd "$(dirname "$0")/../.." && pwd)"
now="$(python3 -c "import json, sys; print(json.load(open(sys.argv[1]))['now'])" "$root/shared/showcase.json")"
sudo timedatectl set-ntp false
started="$(date +%s)"
up() { cut -d. -f1 /proc/uptime; }
since="$(up)"
trap 'sudo date -s "@$((started + $(up) - since))" >/dev/null; sudo timedatectl set-ntp true' EXIT
sudo date -s "$now"
"$@"
