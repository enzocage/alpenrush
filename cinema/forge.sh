#!/usr/bin/env bash
# Export the assembled Bloodshot models. Images and probes go into the
# studio's ignored target directory. Only verified assets enter the game.
set -euo pipefail
game="$(cd "$(dirname "$0")/.." && pwd)"
cd "${1:?Pfad zum Bloodshot-Verzeichnis angeben}"
mkdir -p target/forge "$game/assets/forge"
cmp -s "$game/cinema/rushforge.blood.in" src/examples/flagship/rushforge.blood || cp "$game/cinema/rushforge.blood.in" src/examples/flagship/rushforge.blood
./scripts/bloodshot verify rushforge
runner=./target/rushforge
"$runner" --params --json > target/forge/options.json
names=(shield pulse rocket turbine dish manta whale jelly hoist sundial yucca puffin buoy snowcat rotor)
shift
if [[ $# -eq 0 ]]; then set -- "${!names[@]}"; fi
for id in "$@"; do
  [[ $id =~ ^[0-9]+$ ]]
  name=${names[$id]}
  params=(--set "part=$id" --set detail=1)
  if [[ "$id" == 2 ]]; then params+=(--set twist=1.08); fi
  if [[ "$id" == 3 ]]; then params+=(--set twist=1.25); fi
  if [[ "$id" == 5 ]]; then params+=(--set angle=0.34 --set light=1.5); fi
  if [[ "$id" == 6 ]]; then params+=(--set angle=1.16 --set light=0.47); fi
  if [[ "$id" == 7 ]]; then params+=(--set angle=0.79 --set light=1.25); fi
  if [[ "$id" == 8 ]]; then params+=(--set angle=0.67 --set light=0.76 --set twist=0.74); fi
  if [[ "$id" == 9 ]]; then params+=(--set angle=0.19 --set light=1.93 --set twist=1.16); fi
  if [[ "$id" == 10 ]]; then params+=(--set angle=0.71 --set light=0.92); fi
  if [[ "$id" == 11 ]]; then params+=(--set angle=0.96 --set light=1.12); fi
  if [[ "$id" == 12 ]]; then params+=(--set angle=0.43 --set light=3.23); fi
  if [[ "$id" == 13 ]]; then params+=(--set angle=0.77 --set light=2.61); fi
  if [[ "$id" == 14 ]]; then params+=(--set angle=0.41 --set light=1.74 --set twist=1.31); fi
  out="target/forge/$name"
  "$runner" "${params[@]}" --lint --json > "$out-lint.json"
  BLOODSHOT_SPP=5 "$runner" "${params[@]}" --at f0 --still "$out.png" --size 384x384 --scale 1
  "$runner" "${params[@]}" --at f0 --pick 192,192 --size 384x384 --scale 1 --json > "$out-pick.json"
  "$runner" "${params[@]}" --at f0 --export-glb "$out.glb"
  cp "$out.glb" "$game/assets/forge/$name.glb"
  "$runner" "${params[@]}" --set detail=0 --at f0 --export-glb "$out-far.glb"
  cp "$out-far.glb" "$game/assets/forge/$name-far.glb"
  chmod 644 "$game/assets/forge/$name.glb" "$game/assets/forge/$name-far.glb"
done
cd "$game"
node qa/forge.mjs
