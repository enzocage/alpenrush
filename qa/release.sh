#!/usr/bin/env bash
# Only sources and assets used by the game and its tests belong in the download.
set -euo pipefail
cd "$(dirname "$0")/.."
version=${1:?Version angeben}
[[ "$version" =~ ^[0-9]+\.[0-9]+(\.[0-9]+)?$ ]]
file=builds/Alpenrush-$version
mkdir -p builds
node --input-type=module - "$version" <<'JS'
import {readFileSync, readdirSync, existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const label=process.argv[2]
const version=label.split('.').length===2?label+'.0':label
for(const name of ['package.json','package-lock.json']) {
  assert.equal(JSON.parse(readFileSync(name,'utf8')).version,version)
}
assert.ok(readFileSync('package.blood','utf8').includes('version: "'+version+'"'))
const html=readFileSync('Alpenrush.html','utf8')
assert.ok(html.includes('<title>Alpenrush '+label+' '))
assert.ok(WebAssembly.validate(readFileSync('race.wasm')))
assert.doesNotMatch(html,/<video\b|data:video\/|id="(?:cinema|podium|movie)"|Siegerehrung/i)
assert.doesNotMatch(html,/<script[^>]+src=|window\.driver\b|window\.harness\b/i)
assert.match(html,/id="garage"/)
assert.match(html,/id="lineup"/)
assert.match(html,/id="cup"/)
for(const [,link] of readFileSync('README.md','utf8').matchAll(/\]\(([^)]+)\)/g)){
  if(!link.includes('://')) assert.ok(existsSync(link),link)
}
assert.equal(readdirSync('assets/forge').filter(s=>s.endsWith('.glb')).length,30)
assert.equal(readdirSync('assets/cars').filter(s=>s.endsWith('.webp')).length,12)
assert.equal(readdirSync('assets').filter(s=>s.endsWith('.mp3')).length,17)
JS
work=$(mktemp -d)
trap 'rm -f -- "$work/Alpenrush.zip" && rmdir "$work"' EXIT
zip -q -r "$work/Alpenrush.zip" README.md Alpenrush.html Alpenrush.jpg .gitattributes .gitignore *.blood *.wasm *.js *.css package.json package-lock.json template.html assets galerie cinema/ASSETS.md cinema/forge.sh cinema/rushforge.blood.in cinema/rushmaps.blood.in cinema/maps.sh cinema/pack-maps.mjs qa
unzip -tq "$work/Alpenrush.zip"
if unzip -Z1 "$work/Alpenrush.zip" | grep -Ei '\.(mp4|mov|webm|dat|wav)$|(^|/)(\.git/|\.env|node_modules/|\.blood/)'; then exit 1; fi
cp "$work/Alpenrush.zip" Alpenrush.zip
cp Alpenrush.html "$file.html"
cp Alpenrush.zip "$file.zip"
chmod 644 Alpenrush.html Alpenrush.zip "$file.html" "$file.zip"
sha256sum "$file.html" "$file.zip"
