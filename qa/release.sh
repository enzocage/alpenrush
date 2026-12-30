#!/usr/bin/env bash
# Only sources and assets used by the game and its tests belong in the download.
set -euo pipefail
cd "$(dirname "$0")/.."
version=${1:?Version angeben}
[[ "$version" =~ ^[0-9]+\.[0-9]+(\.[0-9]+)?$ ]]
file=builds/Alpenrush-$version
mkdir -p builds
node --input-type=module <<'JS'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const html=readFileSync('Alpenrush.html','utf8')
assert.doesNotMatch(html,/<video\b|data:video\/|id="(?:cinema|podium|movie)"|Siegerehrung/i)
assert.match(html,/id="garage"/)
assert.match(html,/id="lineup"/)
JS
work=$(mktemp -d)
trap 'rm -f -- "$work/Alpenrush.zip" && rmdir "$work"' EXIT
zip -q -r "$work/Alpenrush.zip" README.md Alpenrush.html Alpenrush.jpg .gitignore *.blood *.wasm *.js *.css *.json template.html assets cinema/ASSETS.md cinema/forge.sh cinema/rushforge.blood.in cinema/rushmaps.blood.in cinema/maps.sh cinema/pack-maps.mjs qa
unzip -tq "$work/Alpenrush.zip"
if unzip -Z1 "$work/Alpenrush.zip" | grep -Ei '\.(mp4|mov|webm)$'; then exit 1; fi
cp "$work/Alpenrush.zip" Alpenrush.zip
cp Alpenrush.html "$file.html"
cp Alpenrush.zip "$file.zip"
chmod 644 Alpenrush.html Alpenrush.zip "$file.html" "$file.zip"
sha256sum "$file.html" "$file.zip"
