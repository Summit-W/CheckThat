#!/bin/sh
# Puts together the Cinnamon desklet in <folder> (checkthat@summit-w):
#
#   sh desktop/packaging/cinnamon-desklet.sh <folder>
#
# Its own files are in desktop/cinnamon; the list and its pages are the GNOME
# extension's (store.js, widget.js, pages.js, calendar.js, calendars.js, parts.js, logo.js, ticks.js, sheet.js), turned from ES
# modules into what Cinnamon loads (its require(), like CommonJS):
#
#   import X from 'gi://X?version=V';            →  imports.gi.versions.X = 'V'; const X = imports.gi.X;
#   import * as X from 'resource:///…/ui/x.js';  →  const X = imports.ui.x;
#   import Cairo from 'cairo';                    →  const Cairo = imports.cairo;
#   import {a, b} from './x.js';                 →  const {a, b} = require('./x.js');
#   export function / class / const              →  function / class / const
#
# logic.js comes as a plain script (logic-variant.sh script), the stylesheet is
# GNOME's with Cinnamon's own after it. Nothing but sh, sed and awk, as for
# logic-variant.sh (the server image's build runs this).
set -eu

out="$1"
desktop="$(cd "$(dirname "$0")/.." && pwd)"

mkdir -p "$out"
for file in desklet.js metadata.json settings-schema.json; do
    cp "$desktop/cinnamon/$file" "$out/$file"
done
cp -r "$desktop/gnome/icons" "$out/icons"
cat "$desktop/gnome/stylesheet.css" "$desktop/cinnamon/stylesheet.css" > "$out/stylesheet.css"
sh "$desktop/packaging/logic-variant.sh" script > "$out/logic.js"

for module in store widget pages calendar calendars parts logo ticks sheet; do
    {
        echo "// Generated from desktop/gnome/$module.js by desktop/packaging/cinnamon-desklet.sh – don't edit."
        awk -v q="'" '
            # an import, joined onto one line when its {list} spans several
            /^import / || joined != "" {
                joined = joined (joined == "" ? "" : " ") $0
                if (joined !~ /;[ \t]*$/)
                    next
                line = joined; joined = ""
                gsub(/[ \t]+/, " ", line)
                source = line; sub("^.* from " q, "", source); sub(q ".*$", "", source)
                names = line; sub(/^import /, "", names); sub(" from " q ".*$", "", names); sub(/^\* as /, "", names)
                sub(/\{ /, "{", names); sub(/,? \}/, "}", names)
                before = ""
                if (source ~ /^gi:\/\//) {
                    lib = source; sub(/^gi:\/\//, "", lib)
                    if (lib ~ /\?version=/) {
                        version = lib; sub(/^.*\?version=/, "", version); sub(/\?.*$/, "", lib)
                        before = "imports.gi.versions." lib " = " q version q "; "
                    }
                    from = "imports.gi." lib
                } else if (source ~ /^resource:\/\/\/org\/gnome\/shell\/ui\//) {
                    lib = source; sub(/^.*\//, "", lib); sub(/\.js$/, "", lib)
                    from = "imports.ui." lib
                } else if (source == "cairo") {
                    from = "imports.cairo"
                } else {
                    from = "require(" q source q ")"
                }
                print before "const " names " = " from ";"
                next
            }
            { sub(/^export (default )?/, ""); print }
        ' "$desktop/gnome/$module.js"
    } > "$out/$module.js"
done
