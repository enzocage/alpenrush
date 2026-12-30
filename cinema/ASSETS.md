# Bloodshot-Modelle für Alpenrush

Die gebrauchsfertigen Modelle stehen in [assets/forge](../assets/forge). Der normale Web-Build benötigt nur Node.js und die mitgelieferten Dateien. Die parametrisierte Quelle [rushforge.blood.in](rushforge.blood.in) nutzt den von Bloodshot vorgegebenen Compiler. Das angehängte `.in` hält ihn vom neueren Compiler für die Fahrphysik getrennt.

## Modelle neu erzeugen

Für diese Arbeit ist ein separater Checkout des [Bloodshot-Studios](https://github.com/anomalyco/bloodshot) mit den dort dokumentierten Systembibliotheken nötig. Unter Linux wurde die CPU-Vorschau verwendet.

```sh
npm ci
git clone https://github.com/anomalyco/bloodshot.git ../bloodshot
git -C ../bloodshot checkout 703ceeb2ac3c89e744568c4c7d412f71bfa07610
(cd ../bloodshot && ./scripts/bloodshot setup)
export BLOODSHOT_TRACE_BACKEND=cpu BLOODSHOT_TRACE=cpu
bash cinema/forge.sh ../bloodshot
node qa/forge.mjs
npm run build
```

[forge.sh](forge.sh) kopiert den Generator ins Studio und prüft ihn mit `verify` und `--lint`. `--set part` wählt das Modell, `--set detail` die Stufe. Weitere Parameter bestimmen Geometrie, Kamerawinkel und Beleuchtung. Für jede Variante landen ein Kontrollbild, eine Pixelprobe und die Exporte im Ordner `target/forge` des Studios. Alle Modelle nutzen Meter als Einheit. Die Y-Achse zeigt nach oben.

| Teil | Modell | Einsatz |
|---|---|---|
| 0–2 | Schild, Impuls, Rakete | Kapseln auf der Fahrbahn |
| 3 | Turbine | Lüfter und Antriebe |
| 4 | Richtantenne | Empfangsstationen |
| 5–7 | Rochen, Wal, Qualle | Meereswelt |
| 8 | Seilrad | Erzförderung |
| 9 | Sonnenscheibe | Felsentempel |
| 10 | Yucca | Bepflanzung der Felsstadt und der Oase |
| 11 | Papageitaucher | Kolonien in der Walbucht |
| 12 | Leuchtboje | Fahrwasser im Eisfjord |
| 13 | Pistenraupe | Forschungsstation und Observatorium |
| 14 | Vertikale Windturbine | Stromversorgung von Polaris |

Sind die Modelle bereits vorhanden, erzeugt etwa `bash cinema/forge.sh ../bloodshot 8 9 10` gezielt die drei Wüstenmodelle neu. Die vier Modelle für den Eisfjord lassen sich mit `bash cinema/forge.sh ../bloodshot 11 12 13 14` einzeln nachbauen.

Der Geometrietest prüft Positionen, Normalen, UV-Koordinaten, Dreiecksindizes, Abmessungen und Leuchteinsätze. [build.js](../build.js) komprimiert die GLB-Daten und integriert sie in die eigenständige HTML-Datei. Der Renderer wechselt abhängig von Abstand und Maßstab zwischen den Modellen. Instanzen teilen Geometrie und Materialien. [marine.js](../marine.js) animiert Flossen und Tentakel auf der Grafikkarte. Die Rennzeit steuert die Bewegung auch in der Wiederholung.

## Sand und Frost

`bash cinema/maps.sh ../bloodshot` baut [rushmaps.blood.in](rushmaps.blood.in) mit Bloodshot und erzeugt periodische Materialkarten in 1024 × 1024. Für den Konvertierungsschritt ist FFmpeg mit libwebp erforderlich.

- Die Sandhöhen entstehen durch 237 Schritte der Windrippel-Simulation. Bei der Beleuchtung werden zwei räumliche Maßstäbe kombiniert.
- Das Eis nutzt 23 verteilte Kristallkeime sowie eine eigene Berechnung für Bedeckung und Rauheit. Entlang der Fahrbahnränder ist die Frostschicht stärker.
- Die Normalen liegen im Studio als RGBA16Unorm vor. [pack-maps.mjs](pack-maps.mjs) prüft ihre Länge und schreibt für den Browser zwei verlustfreie WebP-Dateien mit je 8 Bit pro Kanal. Rot und Grün speichern die X- und Y-Komponente, Blau die Höhe oder Bedeckung und Alpha bei Frost die Rauheit. Das Skript dekodiert beide Dateien und vergleicht jeden Kanal mit der gepackten Eingabe.
