#!/bin/sh
# Packs what the server hands out to computers: install.sh and checkthat-desktop.tar.gz
# (the Plasma widget, the GNOME Shell extension, their setup, update and uninstall scripts).
#
#   sh desktop/packaging/pack.sh <version> <output folder>
#
# The server image runs this (server/Dockerfile); so can a local build.
set -eu

version="$1"
out="$2"
desktop="$(cd "$(dirname "$0")/.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

pkg="$work/checkthat-desktop"
mkdir -p "$pkg" "$out"
cp -r "$desktop/plasmoid" "$pkg/plasmoid"
sed -i "s/\"Version\": \"dev\"/\"Version\": \"$version\"/" "$pkg/plasmoid/metadata.json"
# The GNOME Shell extension, with logic.js as an ES module (logic-variant.sh)
ext="$pkg/gnome/checkthat@summit-w"
mkdir -p "$pkg/gnome"
cp -r "$desktop/gnome" "$ext"
rm -f "$ext/logic.js" "$ext/README.md" "$ext/README.cs.md" "$ext/schemas/gschemas.compiled"
sh "$desktop/packaging/logic-variant.sh" es > "$ext/logic.js"
sed -i "s/\"version-name\": \"dev\"/\"version-name\": \"$version\"/" "$ext/metadata.json"
for script in checkthat-setup checkthat-setup-gnome checkthat-update checkthat-uninstall checkthat-widget; do
    cp "$desktop/packaging/$script" "$pkg/$script"
    chmod 755 "$pkg/$script"
done
cp "$desktop/README.md" "$pkg/"
# The license sits at the repository root (in the image build, next to desktop/)
for license in "$desktop/../LICENSE" "$desktop/LICENSE"; do
    [ -f "$license" ] && cp "$license" "$pkg/LICENSE" && break
done
echo "$version" > "$pkg/VERSION"

cp "$desktop/packaging/install.sh" "$out/install.sh"
tar -C "$work" -czf "$out/checkthat-desktop.tar.gz" checkthat-desktop
