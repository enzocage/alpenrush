# Alpenrush 1.0.1

**[Spiel herunterladen](https://github.com/enzocage/alpenrush/raw/refs/tags/v1.0.1/Alpenrush.html)** · [Spiel und Quellcode als ZIP](https://github.com/enzocage/alpenrush/archive/refs/tags/v1.0.1.zip) · [Release](https://github.com/enzocage/alpenrush/releases/tag/v1.0.1)

Starte mit einem schwarzen 1000-PS-Challenger oder wähle einen von elf weiteren Wagen. Fahre drei Runden gegen das volle Feld oder kämpfe über alle vier Strecken um den Cup.

![Der Challenger im Alpendorf vor der ersten Gruppe von Extras](Alpenrush.jpg)

## In 30 Sekunden auf der Strecke

1. Lade das [ZIP-Paket](https://github.com/enzocage/alpenrush/archive/refs/tags/v1.0.1.zip) herunter und entpacke es. Öffne **Alpenrush.html** in einem aktuellen Browser mit WebGL 2. Die Datei enthält das gesamte Spiel einschließlich Musik und funktioniert offline.
2. Wähle in der Garage ein Auto und tippe auf **Zur Strecke** oder bestätige mit **Enter**. Ziehe am großen 3D-Modell, um es zu drehen.
3. Tippe auf die gewünschte Strecke oder drücke **1 bis 4**. Mit **K** wechselst du auf Wunsch zum Cup. Über **Pause** stellst du die Schwierigkeit ein.
4. Halte die rechte Bildschirmhälfte oder **W** zum Losfahren. Nach 94 Metern wartet rechts die erste goldene Rakete. Wische mit dem rechten Daumen nach links oder drücke **E**, um sie zu zünden.

## Strecken

| 1 · Alpenpass · 2,15 km | 2 · Neonhafen · 2,44 km |
|---|---|
| ![Express auf dem Viadukt](galerie/Alpenpass.jpg) | ![Glastunnel im Hafen](galerie/Neonhafen.jpg) |
| Dorf, Viadukt, Gondelbahn, überdachte Holzbrücke, Bergsee und Burg | Nachtmarkt, Containerterminal, Schrägseilbrücke, Riesenrad, Aquarium und Stadion |
| **3 · Kupfercanyon · 2,64 km** | **4 · Eisfjord · 2,24 km** |
| ![Kurve im Fossilienpass](galerie/Kupfercanyon.jpg) | ![Hafen unter dem Polarlicht](galerie/Eisfjord.jpg) |
| Sandsteinbögen, Sonnentor, Erzmine, Fossilienpass, Diner, Oase und Flugplatz | Eisbrecher, Forschungsstation, Gletscherhöhlen, Fischerdorf, Geysire, Walbucht und Observatorium |

## Steuerung

### Touchscreen

Im Hoch- und Querformat fährst du mit zwei Daumen. Beim Losfahren verschwindet der kurze Hinweis am Start. Jeder Daumen hat seinen eigenen Ausgangspunkt dort, wo du ihn aufsetzt.

| Bildschirmhälfte | Geste |
|---|---|
| Links | Ziehe seitlich zum Lenken. Je weiter du ziehst, desto stärker schlägt das Lenkrad ein. Ziehe beim Lenken zusätzlich nach oben, um ab etwa 62 km/h zu driften. |
| Rechts | Halte für Gas. Schiebe den Daumen nach oben für Nitro oder nach unten zum Bremsen. Zurück am Ausgangspunkt gibst du wieder Gas. |
| Rechts | Wische waagerecht nach links, um dein Extra einzusetzen. Du kannst auch direkt auf das Extra tippen. |

Hebst du einen Daumen an, bleibt der andere aktiv. Unter **Pause → Touchsteuerung** findest du die Gestenübersicht. Dort kannst du auch auf **Tasten** umstellen. Der Browser merkt sich deine Wahl, wenn lokaler Speicher verfügbar ist.

### Tastatur und Gamepad

| Tastatur | Standard-Gamepad | Aktion |
|---|---|---|
| Pfeiltasten · Enter · Esc | Steuerkreuz · A · B | In der Garage auswählen · bestätigen · zurück |
| G | B | Am Start die Garage öffnen |
| 1 bis 4 | LB / RB | Startkurs wählen |
| K | X | Am Start den Vier-Strecken-Cup ein- oder ausschalten |
| W / ↑ · S / ↓ | RT · LT | Gas · Bremse |
| A / D oder ← / → | Linker Stick | Lenken |
| Umschalt | A | Nitro |
| Leertaste und Lenken | B und Stick | Driften ab etwa 62 km/h |
| E | X | Gesammeltes Extra einsetzen |
| C | Y | Verfolgerkamera, erhöhte Kamera oder Motorhaube |
| P oder Esc | Menü | Pause, Schwierigkeitsgrad, Grafik, Ton und Radio |
| V | Ansicht | Wiederholung |
| R | Im Menü auswählen | Aktuelles Rennen neu starten |
| N · M | RB während der Fahrt · Lautstärke im Menü | Nächster Musiktitel · Ton umschalten |

Die Controller-Belegung entspricht dem Standardlayout der Gamepad-API. Im Menü wechselst du mit dem Steuerkreuz zwischen den Einträgen und passt Werte mit links oder rechts an. A bestätigt. Wenn der Browser die Tonausgabe blockiert, drücke einmal **W** oder gib per Touch Gas.

## Cup und Bestzeiten

Bei einem Einzelrennen kannst du vor dem Start frei zwischen allen Strecken und Wagen wechseln. Der Cup beginnt mit deinem gewählten Kurs und folgt dann der Reihenfolge 1 bis 4. Nach dem Eisfjord folgt bei Bedarf wieder der Alpenpass. Wagen und Schwierigkeit bleiben für die vier Läufe gleich. Mit **Weiter** gelangst du an die nächste Startlinie. **R** wiederholt einen laufenden Durchgang, die Punkte bereits abgeschlossener Läufe bleiben erhalten.

Die Plätze 1 bis 12 bringen **25, 20, 16, 13, 11, 9, 7, 5, 4, 3, 2 und 1 Punkt**. Bei Gleichstand entscheiden zuerst die meisten Siege, dann die meisten zweiten Plätze und so weiter. Bei identischen Platzierungen zählt das bessere Ergebnis im letzten Lauf. Öffne im Ziel die Tabelle unter den ersten drei Autos, um alle zwölf Plätze zu sehen.

Deine Gesamtzeit beginnt beim ersten Gasgeben, die Rundenzeit beim Überqueren der Startlinie. Bei einem Fotofinish zählt die interpolierte Durchfahrtszeit. Hinter dir liegende Wagen werden bei deiner Zieldurchfahrt nach gefahrenen Metern gewertet. Das Spiel speichert deine Gesamt- und Rundenrekorde nach einem abgeschlossenen Rennen getrennt nach Strecke, Auto und Schwierigkeit. Die Rekorde bleiben lokal im Browser. Bei gesperrtem Speicher gelten sie für den laufenden Tab. Ein offener Cup endet beim Schließen der Seite.

## Fahrtechnik

Die Lenkhilfe folgt dem Streckenverlauf. Auf der Innenseite ist der Weg kürzer. Lenke in schnellen Kurven früh ein und achte darauf, wie weit das Heck beim Bremsen und Driften noch nach außen trägt. Auf Eis ist das besonders deutlich. Ein Auffahrunfall überträgt Geschwindigkeit auf den vorderen Wagen. Seitliche Kontakte lenken beide Fahrzeuge ab. Bei einem schrägen Treffer kann das Heck ausbrechen. Auch die elf Rivalen können sich gegenseitig den Weg versperren.

Über **P → Nächstes Rennen** wählst du Einsteiger, Sport oder Profi. Auf Profi wechseln die Gegner schneller die Spur, verteidigen einen knappen Vorsprung mit Nitro und nutzen ihre Raketen länger zum Absetzen. Wähle die Stufe vor dem Cup. Im laufenden Einzelrennen gilt eine neue Einstellung ab dem Neustart.

### Extras und Gegenmaßnahmen

Fahre durch eine leuchtende Kapsel und setze sie mit **E** ein. Du kannst ein Extra aufbewahren. Die drei Spuren wechseln bei jeder Gruppe. Bei der ersten stehen links Schild, in der Mitte Impuls und rechts Rakete. Auch deine Rivalen sammeln die Extras auf.

| Extra | Wirkung und Taktik |
|---|---|
| Schild, blau | Ein Schild im Inventar springt beim gegnerischen Impuls automatisch an, sobald er dich treffen würde. Mit **E** kannst du ihn früher aktivieren. Dann dämpft er Kollisionen und verhindert 6,5 Sekunden lang Impulstreffer und Tempoverlust am Rand. |
| Impuls, violett | Ungeschützte Wagen bis 135 Streckenmeter vor oder hinter dir stehen 1,26 Sekunden bei 0 km/h und müssen neu beschleunigen. Die Welle schiebt sie aus deiner Spur. An ihrer Seite kommst du mit weniger Tempoverlust vorbei als bei einem direkten Treffer. Kurz nach einem Treffer sind die Betroffenen gegen weitere Impulse immun. |
| Rakete, gold | Für 3,15 Sekunden sind mit Vollgas gut 400 km/h möglich. Du bekommst mehr Kurvenhalt und eine volle Nitroladung. Nutze den Schub am Kurvenausgang, wenn du eine freie Spur vor dir hast. |

Ein gegnerischer Impuls wird 1,72 Sekunden vorher angekündigt. Auf der Karte und über dem Angreifer erscheint eine violette Markierung. Halte den Schild bereit, stoppe den Sender mit deinem Impuls oder entkomme aus dem 78-Meter-Radius. Nach einem Ausfall musst du wieder aus dem Stand anfahren. Drifts auf der Fahrbahn und der Windschatten laden zusätzlich Nitro auf.

## Garage

![Die zwölf Wagen und der schwarze Challenger](galerie/Garage.jpg)

Bei jedem neuen Öffnen des Spiels ist der schwarze **Challenger** ausgewählt. Karosserie und Beleuchtung sind für das Spiel eigenständig modelliert. Der V8 mit Kompressor und 1000 PS ist eine fiktive Tuningvariante. Auf der Geraden erreicht der Wagen ohne Extras 252 km/h. Beim Anfahren können die Hinterräder kurz durchdrehen. Nimm vor einer engen Kurve Gas weg und lenke früh ein.

**Antritt** und **Kurvengrip** sind Vergleichswerte. 100 entspricht dem Apex GT. Der Dune XR beschleunigt schnell, der Laguna S hat besonders viel Kurvenhalt. Der schwere Rift 4×4 lässt sich schwerer verschieben als der leichte Mantis X. Die Rivalen fahren immer die übrigen elf Modelle. Nach **R** und beim Streckenwechsel bleibt dein Auto erhalten.

## Radio und Grafik

**P → Radio** bietet zwölf eigens für Alpenrush mit Sound erstellte Instrumentaltitel. Mit „Passend zur Strecke“ beginnt das Rennen mit „Ridgeline“ in den Alpen, „Neon Afterglow“ in der Stadt, „Dust Outlaw“ in der Wüste und „Polar Echo“ am Eisfjord. **N** wechselt zum nächsten Titel. Unter „Anhören“ kannst du die Musik in der Pause testen. Die BPM-Angaben sind die angestrebten Tempi der Titel.

Motor, Effekte und Musik haben eigene Regler. Die vier Motoraufnahmen sind je nach Wagen unterschiedlich abgestimmt. Bei Überholmanövern hörst du, auf welcher Seite sich ein Gegner nähert. Wände und Tunnel reflektieren den Motorklang.

Im Pausenmenü bietet **Grafik** eine sparsame und eine hohe Stufe. Die Automatik passt die Auflösung während der Fahrt an. Auf schwachen Systemen reduziert sie Schatten und Spiegelungen. Der Neonhafen und der Eisfjord spiegeln die Umgebung über eine eigene virtuelle Kamera auf der Straße. Unter **Tempolinien** lassen sich Beschleunigungseffekte verringern.

## Wiederholung

Drücke während der Fahrt **V** oder wähle in der Pause beziehungsweise im Ziel die Wiederholung. Die letzten 16 Sekunden des Rennens werden mit 30 Zuständen pro Sekunde gespeichert. Die Wiederholung zeigt das komplette Feld, ohne den laufenden Spielstand zu verändern.

- **C** schaltet zwischen automatischer Regie, bodennaher Kamera, Frontansicht, Drohne und Verfolgung um.
- **T** wechselt zwischen einfacher, halber und Viertelgeschwindigkeit. Mit der Leertaste hältst du an. Ziehe den Zeitregler, um die Szene zu suchen.
- **Rennen aufnehmen** spielt die eigene Wiederholung ab dem Anfang ab. Danach lädt **Speichern** die Aufnahme als MP4 oder WebM herunter. Die Aufnahme enthält die 3D-Ansicht und bei aktivem Ton den Spielmix. Das Spiel braucht dafür keine Kamera und kein Mikrofon. Format und Bildrate hängen von Browser und Hardware ab.
- **V** oder **Esc** kehrt zum Rennen oder zur Pause zurück.

## Am Spiel weiterarbeiten

- [race.blood](race.blood) berechnet die Fahrphysik, die Gegner, Kollisionen, Kapseln und Wertung mit 120 Schritten pro Sekunde.
- [simulation.js](simulation.js) stellt den gemeinsamen Speicher mit dem Blood-Modul bereit. Die Reihenfolge der Felder muss mit `Race` übereinstimmen.
- [track.js](track.js) legt die Kurse über Kontrollpunkte fest und berechnet die Krümmung. [scenery.js](scenery.js), [world.js](world.js), [districts.js](districts.js) und [car.js](car.js) erzeugen die 3D-Welt. Die Panoramen in 8K und 6K wurden für dieses Spiel gerendert.
- [field.js](field.js) bündelt bei den elf Rivalen die Geometrie nach Karosserie, Rädern und Leuchten. [items.js](items.js) und [effects.js](effects.js) animieren die Extras, Bremsspuren, Partikel und den Nitro-Schub.
- [audio.js](audio.js) mischt Motoren, Fahrtwind, Reifen, Effekte und Musik in Web Audio. [acoustics.js](acoustics.js) steuert Motorprofile, Raumklang und den Dopplereffekt.
- [main.js](main.js) verbindet Eingabe, Kamera, Ton und Anzeige. [template.html](template.html) ist die Vorlage für den Build.
- [controller.js](controller.js) liest das Gamepad aus. [touch.js](touch.js) erkennt Gesten und gleichzeitige Berührungen. [competition.js](competition.js) und [scoreboard.js](scoreboard.js) berechnen und zeigen Bestzeiten und Cup-Wertung.
- [cinema/ASSETS.md](cinema/ASSETS.md) erklärt, wie Bloodshot die 3D-Modelle in zwei Detailstufen erzeugt. [forge.js](forge.js) bindet sie lokal in die Rennwelt ein.

### Webversion bauen

Mit Node.js 22 oder neuer und npm im Projektordner ausführen. Das bereits kompilierte `race.wasm` ist enthalten.

```sh
npm ci
npm test
npm run build
```

Der Build erzeugt `Alpenrush.html`. Der Web-Build integriert die Lizenzen von Three.js, Exo 2 und Barlow Condensed in die HTML-Datei.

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

### Tests und Paket

Die ersten drei Prüfungen benötigen nur Node.js und die installierten Abhängigkeiten.

```sh
npm test
npm run test:field
npm run test:assets
```

Der Feldtest fährt 144 Kombinationen aus Strecke, Auto und Schwierigkeit. Der Assettest überprüft die 30 Bloodshot-Modelldateien mit beiden Detailstufen.

Für die folgenden Tests benötigst du zusätzlich Playwright und Chromium. Lege bei einem anderen Browserpfad die Variable `CHROMIUM` fest. Mit `QA_DIR` kannst du ein vorhandenes Verzeichnis für Bildschirmfotos angeben.

```sh
npm install --no-save --package-lock=false playwright@1.62.1
npm run build
npm run test:mix
npm run test:road
npm run test:play
npm run test:finish
npm run test:input
npm run test:replay
bash qa/release.sh 1.0.1
```

- **mix** decodiert alle MP3s und prüft das Signal an den Audioausgängen.
- **road** prüft alle zwei Meter einen gut 16 Meter breiten, 4,35 Meter hohen Korridor vor und unter den modellierten Bauwerken zu vier Zeitpunkten.
- **play** öffnet die ausgelieferte HTML-Datei mit gesperrtem Netz und testet die Garage, alle vier Kurse, das Radio und die Fahrt.
- **finish** steuert die Spieluhr in einer Testfassung, fährt den Cup, öffnet die Wiederholung und prüft die Wertung und Bestzeiten.
- **input** prüft ein simuliertes Standard-Gamepad, Gesten mit zwei Fingern im Hoch- und Querformat, abgebrochene Berührungen und die optionalen Touch-Tasten im Browser.
- **replay** öffnet die Live-Wiederholung und überprüft das Abspielen einer kurzen Testaufnahme im Arbeitsspeicher, sofern der Browser das unterstützt.

Das Release-Skript legt Spiel und Quellpaket unter `builds/` ab. Die Live-Wiederholung entsteht aus den Fahrdaten. Das Paket enthält keine vorgerenderten Filme.

## Aufbau der Spielwelt

[roster.js](roster.js) enthält die Fahrzeugwerte. [coachwork.js](coachwork.js) baut die Karosseriequerschnitte, Felgen und Reifen. [vehicles.js](vehicles.js) verbindet die individuellen Modelle mit Spiel und Garage. Die Vorschaubilder stammen aus demselben 3D-Modell wie die drehbare Ansicht. Bei installiertem Playwright und Chromium erstellt `node qa/portraits.cjs` alle zwölf neu.

[architecture.js](architecture.js) erzeugt strukturierte Oberflächen und fasst statische Bauteile pro Objekt zusammen. [alpine.js](alpine.js) enthält die Gebäude, Schienenfahrzeuge, Gondeln und Segelboote. [terrain.js](terrain.js) erzeugt die Felsen und die Wasseroberfläche. [landmarks.js](landmarks.js) verbindet die Streckenabschnitte mit der 3D-Szene.

[neon.js](neon.js), [harbor.js](harbor.js), [midway.js](midway.js), [aquarium.js](aquarium.js) und [circuit.js](circuit.js) bauen diese Abschnitte. Der Geometrietest berücksichtigt auch instanzierte Objekte wie die Fischschwärme. Der Spielstart führt direkt zur Garage. Im Ziel öffnet sich die Auswertung.

- [geology.js](geology.js) legt die Gesteinsschichten über einzelne Felsen und die Unterseiten der Bögen. [sunlight.js](sunlight.js) projiziert die statischen Geometrien in Sonnenrichtung auf Boden und Asphalt.
- [pueblo.js](pueblo.js), [mine.js](mine.js), [fossils.js](fossils.js), [roadhouse.js](roadhouse.js), [oasis.js](oasis.js) und [airfield.js](airfield.js) enthalten die Abschnitte. Animierte Teile richten sich nach der Rennzeit. Dazu gehören die Schubstangen der Lok, das Gestänge der Pumpen, die Wasserfälle und die Rauchspuren der Flugzeuge.

- [icebreaker.js](icebreaker.js), [station.js](station.js) und [fishing.js](fishing.js) erzeugen Hafen, Station und Dorf. [nordic.js](nordic.js) stellt gemeinsame Bauteile bereit.
- [icefield.js](icefield.js) erzeugt einzelne Eisberge und die gekrümmten Höhlen. Die Frostkarte von Bloodshot steuert die feinen Strukturen auf den Eisflächen. [geothermal.js](geothermal.js) berechnet die Bahnen der Wassertropfen am Geysir.
- [whaleBay.js](whaleBay.js) steuert Tiere und Gischt, [aurora.js](aurora.js) die Beleuchtung der Brücken. [observatory.js](observatory.js) erzeugt die Funkantennen und den Hubschrauber. Im Replay laufen diese Bewegungen wie das Rennen mit der aufgezeichneten Zeit.
