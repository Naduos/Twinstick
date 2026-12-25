# ablauf: nach dem Boss

Andere Bereiche importieren hier nichts. Startmenü, Pausemenü und Endscreen gehören zu `anzeige`.

- 2 Sekunden nach jedem Boss außer dem letzten haben beide volle Leben, Tote stehen wieder auf. Bis dahin nimmt kein Spieler Schaden.
- Danach steht das Spiel, und jeder wählt eine von drei zufälligen Karten. Beide können dieselbe nehmen.
- `z.nachBoss` ist der Schritt, in dem der Boss starb, sonst `null`. `z.kartenwahl` ist `null` oder der Stand der Wahl, die Felder stehen oben in `wahl.js`.
- Wer beim Boss wegen eines Online-Abbruchs fehlte, wählt nach, 1 Sekunde nachdem das nächste Level mit ihm begonnen hat. `s.nachholen` zählt, wie oft noch.

| Karte | Wirkung |
|---|---|
| Notfallkern | einmal pro Level oder Arena: Ein tödlicher Treffer lässt 25 Leben übrig, danach 2 Sekunden Schutz |
| Brandspur | Feuer hinter dem Roboter, liegt 2 Sekunden, 10 Schaden pro Sekunde, nur an Gegnern |
| Drohne | schießt wie die Hauptwaffe ihres Spielers, mit allen Erweiterungen, aber halbem Schaden und halber Schussfrequenz. Zielt selbst auf den nächsten sichtbaren Gegner bis 640. Die Karte schreibt nur `s.drohne`, geschossen wird in `waffen` |
| Speed-Boost | fährt 25 % schneller |

## Neue Karte

1. Datei in `karten/` anlegen, dazu eine Zeile in `karten/index.js`.
2. `verbesserung('sorte', {...})` aus dem Kern, zusätzlich `farbe` (Reihe aus `farben.js`) und `bild()` mit Teilen für 26 x 26 Bildpunkte.
3. `name` höchstens 11 Zeichen, `text` höchstens 4 Zeilen mit je 36 Zeichen und ohne ß.

Zusätzliche Bilder im Spiel kommen als eigene Ebene in `index.js`. Geräusche gehören zu `klang`.

## Dateien

`nachboss.js`: Heilung und Zeitpunkt. `nachholen.js`: verpasste Karten nach einem Online-Abbruch. `wahl.js`: Regeln der Wahl. `wahlbild.js`: Bild dazu. `masse.js`: wo was steht, für Bild und Maus.

Ausprobieren: `dist/index.html#karten` zeigt die Wahl gleich nach dem Start, `#boss1` nach dem ersten Boss.
