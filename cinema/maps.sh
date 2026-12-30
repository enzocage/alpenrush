#!/usr/bin/env bash
# Build the matching version of the Bloodshot material generator.
set -euo pipefail
game="$(cd "$(dirname "$0")/.." && pwd)"
cd "${1:?Pfad zum Bloodshot-Verzeichnis angeben}"
mkdir -p target/forge
cp "$game/cinema/rushmaps.blood.in" src/examples/flagship/rushmaps.blood
./scripts/bloodshot build rushmaps
./target/rushmaps
node "$game/cinema/pack-maps.mjs" target/forge "$game/assets/forge"
