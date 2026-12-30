# Alpenrush

Öffne **Alpenrush.html** in einem aktuellen Browser mit WebGL 2. Die Datei enthält Spiel, Grafiken, Musik, Schriften und das bereits kompilierte Blood-Modul. Sie funktioniert offline.

Das Spiel öffnet direkt die Garage mit zwölf Wagen. Klicke oder tippe auf ein Modell oder benutze die Pfeiltasten. Ziehe am großen 3D-Modell, um es zu drehen. Bestätige mit **Zur Strecke** oder **Enter**.

Wähle am Start einen Kurs per Klick oder mit **1 bis 4**. Halte **W** oder **↑** zum Losfahren. Nach drei Runden zählt deine Platzierung gegen die elf anderen Autos.

| Taste | Kurs | Länge | Szenerie |
|---|---|---:|---|
| 1 | Alpenpass | 2,15 km | Alpendorf, Eisenbahnviadukt, Seilbahn, Holzbrücke, See und Burg |
| 2 | Neonhafen | 2,44 km | Nachtmarkt, Containerterminal, Schrägseilbrücke, Riesenrad und Glastunnel |
| 3 | Kupfercanyon | 2,64 km | Sandsteinbögen, Sonnentor, Erzmine, Fossilienpass, Diner, Oase und Flugplatz |
| 4 | Eisfjord | 2,24 km | Eisbrecher, Forschungsstation, Gletscherhöhlen, Fischerdorf, Geysire, Walbucht, Bogenbrücke und Observatorium |

## Fahren

| Steuerung | Aktion |
|---|---|
| G | Vor dem Losfahren die Garage öffnen |
| Pfeiltasten · Enter · Esc | Wagen wechseln · bestätigen · Auswahl verwerfen |
| W / ↑ · S / ↓ | Gas · Bremse |
| A / D oder ← / → | Lenken |
| Umschalt | Nitro |
| Leertaste und Lenken | Driften ab etwa 62 km/h |
| E | Gesammeltes Extra einsetzen |
| C | Verfolgerkamera, erhöhte Kamera oder Motorhaube |
| P oder Esc | Pause, Lautstärke für Motor, Effekte und Musik |
| R | Neustart mit Streckenwahl |
| N · M | Nächster Musiktitel · Ton umschalten |

Am Touchscreen kannst du Gas und Lenkung gleichzeitig halten. Tippe auf dein gesammeltes Extra, um es einzusetzen.

Die Lenkhilfe folgt dem Streckenverlauf. Auf der Innenseite ist der Weg kürzer. Lenke in schnellen Kurven früh ein und achte darauf, wie weit das Heck beim Bremsen und Driften noch nach außen trägt. Auf Eis ist das besonders deutlich. Ein Auffahrunfall überträgt Geschwindigkeit auf den vorderen Wagen. Seitliche Kontakte lenken beide Fahrzeuge ab. Bei einem schrägen Treffer kann das Heck ausbrechen. Auch die elf Rivalen können sich gegenseitig den Weg versperren.

Unter **P → Nächstes Rennen** wählst du Einsteiger, Sport oder Profi. Das verändert das Renntempo der Gegner und die Häufigkeit ihrer Angriffe. Bei laufendem Rennen wird die Auswahl mit dem Neustart wirksam. Die Gesamtzeit beginnt beim ersten Gasgeben, die Rundenzeit beim Überqueren der Startlinie. Links siehst du die Distanz zum unmittelbar vor dir platzierten Wagen. Auf Platz eins zeigt die Anzeige deinen Vorsprung. Für die Schlusswertung zählt der Zeitpunkt, zu dem jeder Wagen die Ziellinie überquert.

### Extras und Gegenmaßnahmen

Fahre durch eine leuchtende Kapsel und setze sie mit **E** ein. Du kannst ein Extra aufbewahren. Die drei Spuren wechseln bei jeder Gruppe. Bei der ersten stehen links Schild, in der Mitte Impuls und rechts Rakete. Auch deine Rivalen sammeln die Extras auf.

| Extra | Wirkung und Taktik |
|---|---|
| Schild, blau | Ein Schild im Inventar springt beim gegnerischen Impuls automatisch an, sobald er dich treffen würde. Mit **E** kannst du ihn früher aktivieren. Dann dämpft er Kollisionen und verhindert 6,5 Sekunden lang Impulstreffer und Tempoverlust am Rand. |
| Impuls, violett | Ungeschützte Wagen bis 135 Streckenmeter vor oder hinter dir stehen 1,26 Sekunden bei 0 km/h und müssen neu beschleunigen. Die Welle schiebt sie aus deiner Spur. An ihrer Seite kommst du mit weniger Tempoverlust vorbei als bei einem direkten Treffer. Kurz nach einem Treffer sind die Betroffenen gegen weitere Impulse immun. |
| Rakete, gold | Für 3,15 Sekunden sind mit Vollgas gut 400 km/h möglich. Du bekommst mehr Kurvenhalt und eine volle Nitroladung. Nutze den Schub am Kurvenausgang, wenn du eine freie Spur vor dir hast. |

Ein gegnerischer Impuls wird 1,72 Sekunden vorher angekündigt. Auf der Karte und über dem Angreifer erscheint eine violette Markierung. Halte den Schild bereit, stoppe den Sender mit deinem Impuls oder entkomme aus dem 78-Meter-Radius. Nach einem Ausfall musst du wieder aus dem Stand anfahren. Drifts auf der Fahrbahn und der Windschatten laden zusätzlich Nitro auf.

![Startfeld am Alpenpass](Alpenrush.jpg)

## Am Spiel weiterarbeiten

- [race.blood](race.blood) berechnet die Fahrphysik, die Gegner, Kollisionen, Kapseln und Wertung mit 120 Schritten pro Sekunde.
- [simulation.js](simulation.js) stellt den gemeinsamen Speicher mit dem Blood-Modul bereit. Die Reihenfolge der Felder muss mit `Race` übereinstimmen.
- [track.js](track.js) legt die Kurse über Kontrollpunkte fest und berechnet die Krümmung. [scenery.js](scenery.js), [world.js](world.js), [districts.js](districts.js) und [car.js](car.js) erzeugen die 3D-Welt. Die Panoramen in 8K und 6K wurden für dieses Spiel gerendert.
- [field.js](field.js) bündelt bei den elf Rivalen die Geometrie nach Karosserie, Rädern und Leuchten. [items.js](items.js) und [effects.js](effects.js) animieren die Extras, Bremsspuren, Partikel und den Nitro-Schub.
- [audio.js](audio.js) mischt den gefilterten V8-Motorloop, Fahrtwind, Reifen, Ereignisse und Musik in Web Audio. Der Motorloop und die zehn Instrumentaltitel wurden mit Sound für Alpenrush erstellt.
- [main.js](main.js) verbindet Eingabe, Kamera, Ton und Anzeige. [template.html](template.html) ist die Vorlage für den Build.
- [cinema/ASSETS.md](cinema/ASSETS.md) erklärt, wie Bloodshot die 3D-Modelle in zwei Detailstufen erzeugt. [forge.js](forge.js) bindet sie lokal in die Rennwelt ein.

### Webversion bauen

Mit Node.js 22 oder neuer und npm im Projektordner ausführen. Das bereits kompilierte `race.wasm` ist enthalten.

```sh
npm ci
npm test
npm run build
```

Der Build erzeugt `Alpenrush.html`. Die Tests prüfen das WebAssembly-Modul und fahren auf jedem Kurs drei Runden.

### Blood ändern

Für Änderungen an der Simulation sind [Blood von Anomaly](https://github.com/anomalyco/blood/releases/tag/v0.0.28) in Version 0.0.28, Clang mit WebAssembly-Unterstützung und wasm-ld erforderlich.

```sh
blood check
blood test
npm run physics
npm test
npm run build
```

Der Befehl `npm run physics` kompiliert `race.blood` mit dem Ziel `wasm32` und dem Ausgabeformat `cdylib`. Wer nur das Aussehen oder die Strecke anpasst, kann direkt `npm run build` verwenden.

## Wiederholung und Grafik ab 0.5

Drücke während der Fahrt **V** oder wähle in der Pause beziehungsweise im Ziel die Wiederholung. Die letzten 16 Sekunden des Rennens werden mit 30 Zuständen pro Sekunde gespeichert. Die Wiederholung zeigt das komplette Feld, ohne den laufenden Spielstand zu verändern.

- **C** schaltet zwischen automatischer Regie, bodennaher Kamera, Frontansicht, Drohne und Verfolgung um.
- **T** wechselt zwischen einfacher, halber und Viertelgeschwindigkeit. Mit der Leertaste hältst du an. Ziehe den Zeitregler, um die Szene zu suchen.
- **Rennen aufnehmen** spielt die eigene Wiederholung ab dem Anfang ab. Danach lädt **Speichern** die Aufnahme als MP4 oder WebM herunter. Die Aufnahme enthält die 3D-Ansicht und bei aktivem Ton den Spielmix. Das Spiel braucht dafür keine Kamera und kein Mikrofon. Format und Bildrate hängen von Browser und Hardware ab.
- **V** oder **Esc** kehrt zum Rennen oder zur Pause zurück.

Im Pausenmenü bietet **Grafik** eine sparsame und eine hohe Stufe. Die Automatik passt die Auflösung während der Fahrt an. Auf schwachen Systemen reduziert sie Schatten und Spiegelungen. Der Neonhafen und der Eisfjord spiegeln die Umgebung über eine eigene virtuelle Kamera auf der Straße.

## Radio und Rakete ab 0.6

**P → Radio** öffnet die direkte Auswahl mit zehn Instrumentaltiteln. „Passend zur Strecke“ beginnt mit „Ridgeline“ in den Alpen, „Neon Afterglow“ in der Stadt, „Dust Outlaw“ in der Wüste und „Polar Echo“ am Eisfjord. Mit „Anhören“ kannst du die Musik in der Pause testen. **N** wechselt während der Fahrt zum nächsten Titel. Alle zehn Stücke und der Druckstoß der Rakete wurden mit Sound eigens für das Spiel erstellt. Die Tempoangaben beschreiben das angestrebte Tempo der Stücke.

Die erste goldene Kapsel befindet sich nach 94 Metern rechts. Aktiviere sie mit **E**. [speed.js](speed.js) zeichnet die radialen Lichtspuren und die Bewegungsunschärfe im Randbereich. Unter **P → Tempolinien** lässt sich die Intensität bis auf null reduzieren.

## Alpenpass ab 0.8

Auf **Kurs 1** erreichst du das Dorf schon in der ersten Kurve. Nach etwa 450 Metern überquert die Bahn auf einem Viadukt die Straße. Danach folgen die Gondelbahn, die überdachte Holzbrücke am Bergsee, die Burg und das untere Dorf. In der erhöhten Kamera (**C**) siehst du die Landschaft besonders gut.

[architecture.js](architecture.js) erzeugt strukturierte Oberflächen und fasst statische Bauteile pro Objekt zusammen. [alpine.js](alpine.js) enthält die Gebäude, Schienenfahrzeuge, Gondeln und Segelboote. [terrain.js](terrain.js) erzeugt die Felsen und die Wasseroberfläche. [landmarks.js](landmarks.js) verbindet die Streckenabschnitte mit der 3D-Szene.

### Freie Durchfahrt prüfen

Optional lässt sich nach einer Änderung der Umgebung mit installiertem Playwright und Chromium die Fahrbahn prüfen. Der Test tastet alle zwei Meter einen gut 16 Meter breiten und 4,35 Meter hohen Korridor ab. Er testet die Dreiecke der neu modellierten Abschnitte an vier Zeitpunkten. Bei abweichendem Chromium-Pfad die Variable `CHROMIUM` setzen.

```sh
npm install --no-save --package-lock=false playwright@1.62.1
node qa/clearance.cjs
```

## Garage ab 0.9

Bei jedem neuen Öffnen des Spiels ist der schwarze **Challenger** ausgewählt. Karosserie und Beleuchtung sind für das Spiel eigenständig modelliert. Der V8 mit Kompressor und 1000 PS ist eine fiktive Tuningvariante. Auf der Geraden erreicht der Wagen ohne Extras 252 km/h. Beim Anfahren können die Hinterräder kurz durchdrehen. Nimm vor einer engen Kurve Gas weg und lenke früh ein.

**Antritt** und **Kurvengrip** sind Vergleichswerte. 100 entspricht dem Apex GT. Der Dune XR beschleunigt schnell, der Laguna S hat besonders viel Kurvenhalt. Der schwere Rift 4×4 lässt sich schwerer verschieben als der leichte Mantis X. Die Rivalen fahren immer die übrigen elf Modelle. Nach **R** und beim Streckenwechsel bleibt dein Auto erhalten.

[roster.js](roster.js) enthält die Fahrzeugwerte. [coachwork.js](coachwork.js) baut die Karosseriequerschnitte, Felgen und Reifen. [vehicles.js](vehicles.js) verbindet die individuellen Modelle mit Spiel und Garage. Die Vorschaubilder stammen aus demselben 3D-Modell wie die drehbare Ansicht. Bei installiertem Playwright und Chromium erstellt `node qa/portraits.cjs` alle zwölf neu.

## Neonhafen ab 0.10

Wähle **Kurs 2**. Die Hochbahn kreuzt den Markt mit Leuchtreklamen, Garküchen und Laternen. Nach dem Terminal mit beweglichen Containerkränen und Frachter folgen die Schrägseilbrücke und die Uferpromenade mit Riesenrad. Zwischen 1,65 und 1,89 Kilometern fährst du durch das Aquarium unter Rochen, Quallen und einem Wal. In der anschließenden Tribünenkurve weisen die leuchtenden Pfeile zur letzten engen Schikane.

[neon.js](neon.js), [harbor.js](harbor.js), [midway.js](midway.js), [aquarium.js](aquarium.js) und [circuit.js](circuit.js) bauen diese Abschnitte. Der Geometrietest berücksichtigt auch instanzierte Objekte wie die Fischschwärme. Der Spielstart führt direkt zur Garage. Im Ziel öffnet sich die Auswertung.

### Offline-Funktionstest

Nach `npm run build` startet `node qa/play.cjs` die ausgelieferte Datei mit deaktiviertem Netz. Der Test wechselt alle vier Strecken, prüft die zwölf Fahrzeugoptionen und den Standardwagen, testet Radio und Fahrt und wechselt danach das Auto. Die Installation von Playwright und Chromium ist oben beschrieben. Mit `QA_DIR` kann ein existierender Ordner für Bildschirmfotos angegeben werden.

## Kupfercanyon ab 0.11

Wähle **Kurs 3**. Nach den Sandsteinbögen führt die Straße durch die Terrassenstadt und das Sonnentor. Die Förderkörbe der Erzmine queren die Fahrbahn. Dahinter fährt die Dampflok mit sieben Loren über die Holzbrücke. Der Kiefer und die Rippen des Fossils markieren die engen Gegenkurven. An den Ölpumpen und der Tankstelle geht es vorbei zum Diner, zur Oase und zum Flugplatz mit den drei Doppeldeckern.

- [geology.js](geology.js) legt die Gesteinsschichten über einzelne Felsen und die Unterseiten der Bögen. [sunlight.js](sunlight.js) projiziert die statischen Geometrien in Sonnenrichtung auf Boden und Asphalt.
- [pueblo.js](pueblo.js), [mine.js](mine.js), [fossils.js](fossils.js), [roadhouse.js](roadhouse.js), [oasis.js](oasis.js) und [airfield.js](airfield.js) enthalten die Abschnitte. Animierte Teile richten sich nach der Rennzeit. Dazu gehören die Schubstangen der Lok, das Gestänge der Pumpen, die Wasserfälle und die Rauchspuren der Flugzeuge.
- Mit `npm run test:field` fährt ein Testfahrer jede Kombination aus Wagen, Strecke und Schwierigkeit. Der Test prüft Platzierung, Zeitmessung, Fahrbahngrenzen und die Nullgeschwindigkeit nach einem Impulstreffer. Er benötigt keinen Browser.

## Eisfjord ab 0.12

Auf **Kurs 4** geht es am Eisbrecher entlang zum Leuchtturm und weiter unter der gläsernen Verbindung der Forschungsstation Polaris hindurch. Am Ausgang der beiden blauen Gletscherhöhlen erreichst du das Fischerdorf. Bremse dort vor der engen Linkskurve am zweiten Leuchtturm. Hinter dem Kraftwerk springen Buckelwale zwischen den Eisschollen. Die drei Brückenbögen führen zum Observatorium. Auf der glatten Fahrbahn ist die letzte Linkskehre besonders anspruchsvoll.

- [icebreaker.js](icebreaker.js), [station.js](station.js) und [fishing.js](fishing.js) erzeugen Hafen, Station und Dorf. [nordic.js](nordic.js) stellt gemeinsame Bauteile bereit.
- [icefield.js](icefield.js) erzeugt einzelne Eisberge und die gekrümmten Höhlen. Die Frostkarte von Bloodshot steuert die feinen Strukturen auf den Eisflächen. [geothermal.js](geothermal.js) berechnet die Bahnen der Wassertropfen am Geysir.
- [whaleBay.js](whaleBay.js) steuert Tiere und Gischt, [aurora.js](aurora.js) die Beleuchtung der Brücken. [observatory.js](observatory.js) erzeugt die Funkantennen und den Hubschrauber. Im Replay laufen diese Bewegungen wie das Rennen mit der aufgezeichneten Zeit.
