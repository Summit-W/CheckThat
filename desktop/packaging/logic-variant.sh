#!/bin/sh
# Writes logic.js (desktop/plasmoid/contents/code/logic.js, the one source of the
# widget's rules) in the form another desktop loads:
#
#   sh desktop/packaging/logic-variant.sh es     > logic.js   GNOME Shell 45+ (an ES module)
#   sh desktop/packaging/logic-variant.sh script > logic.js   Cinnamon (imports.*: a plain script)
#
# Only the Plasma line (.pragma library) goes, and the ES module gets an export of
# every top-level function and var. Nothing but sh, sed and grep, so the server
# image's build (alpine) can run it.
set -eu

kind="${1:-}"
source="$(cd "$(dirname "$0")/.." && pwd)/plasmoid/contents/code/logic.js"

case "$kind" in
    es|script) ;;
    *) echo "usage: logic-variant.sh es|script" >&2; exit 2 ;;
esac

echo "// Generated from desktop/plasmoid/contents/code/logic.js by desktop/packaging/logic-variant.sh – don't edit."
sed '/^\.pragma library[[:space:]]*$/d' "$source"
if [ "$kind" = es ]; then
    names="$(grep -oE '^(function|var) [A-Za-z_$][A-Za-z0-9_$]*' "$source" | sed 's/^[a-z]* //' | tr '\n' ',' | sed 's/,$//; s/,/, /g')"
    printf '\nexport { %s };\n' "$names"
fi
