# biom1: Biom von Robert

Abschnitt 2 eines Runs, Level 4 bis 6. Direkt starten mit `dist/index.html#biom1`. Dieses Biom soll für den Bruder eine Überraschung bleiben: Einzelheiten nur in diesem Ordner und in `aufgaben/biom1.md` nennen.

## Die drei Level

1. **Umfeld der Station:** eckige und runde Höfe, die direkt aneinandergrenzen. Zuerst ist die Station die Begrenzung, weiter draußen Fels. Technik wird zu Schrott. Keine Gefahr außer roten Fässern und Tanks. Truhen liegen in einer stark bewachten Sackgasse. Der Ausgang ist ein Felsspalt.
2. **Wüste:** krumme Schluchten, mal schmal, mal breit, mit Treibsand. Zum Ende hin mehr Hügel, Kokons und Fraßspuren. Der Ausgang ist der Eingang des Baus.
3. **Insektenbau:** in der Mitte ein Kern aus verwachsenen Kammern, außen Tunnel. Kammerarten: `start`, `brut` (Eier), `schleim` (bremst alle), `kult` (Opferaltar), `beute` (Türen und Wellen aus Kokons). Nur eine Beutekammer hat Truhen, eine andere ist die letzte vor dem Boss. Dahinter versperrt Haut den Ausgang, bis sie geschafft ist.

## Gegner

- `gegner/level1/` bis `level3/`: jeder Gegner in einer eigenen Datei, angemeldet mit `eigenerGegner` aus `gegner/werte.js`. Leben und Schaden stehen dort so, wie sie in diesem Level gelten, allein gespielt. Jeder hat nur eine Stärke.
- Die Leben sind darauf abgestimmt, dass man in diesem Abschnitt schon ein gutes Loadout hat (etwa 100 Schaden pro Sekunde): kleine halten rund eine halbe Sekunde, normale gut eine, starke zwei, ein Koloss rund zwölf.
- `gegner/fernkampf.js`: alle Schützen. `kurven.js`: Schüsse im Bogen. `wuerfe.js`: Geworfenes mit Kreis am Boden. `saeure.js`: Säure und Pfützen. `magie.js`: Kreise und Ringwellen. `klinge.js`: Hieb der Fangarme. `rasse.js`: Körperteile der Insekten. `hilfen.js` und `bild.js`: Gemeinsames
- `karten/gruppen.js`: feste Gruppen. `karten/gegner.js` stellt pro Gebiet eine bis drei davon auf, zum Ausgang hin mehr. Dort steht auch, wie viele Gegner ein Level hat.
- Einzeln testen: `dist/index.html#gegner-biom1-koloss`
- `gegner/schwarm.js`: Fünf Maden oder Larven zählen wie ein Gegner. Auf der Karte steht ein Fünferpack wie `biom1-maden`, im Spiel werden fünf daraus. `anteil` am Gegner sagt, wie viel er für die Reparatur zählt.
- `ritual.js`: Kultkammern. Die Kultisten am Altar stellt `karten/gegner.js` auf, das Ritual läuft, sobald ein Spieler die Kammer betritt.

## So entsteht eine Map

1. `karten/hoefe.js`, `schluchten.js` und `kammern.js` machen einen Bauplan: eine Liste von Formen (Kasten, Oval, Weg), dazu Räume, Türen, Ankunft und Ausgang.
2. `feld.js` rechnet daraus ein Feld auf einem Gitter mit 40 Pixeln: unter 0 Boden, über 0 Wand. Daraus entstehen Wände und Gebiete.
3. `dinge/` stellt die Einrichtung auf. `steller.js` sorgt dafür, dass nichts den Weg versperrt. `karten/gegner.js` verteilt Gegner und Wellen.
4. Kommt man nicht überall hin, wird die Map verworfen und neu gebaut (`karten/index.js`).

Der Bauplan steht in `z.welt.bauplan`. `boden/` malt daraus Boden und Wände, darum passt das Bild immer zu den Wänden. Kein sin und cos in `karten/`, `feld.js` und den Regeln, sonst laufen online zwei Rechner auseinander. Beim Malen ist beides erlaubt.

Zusätzlich in `z.welt`: `treibsand` (`x`, `y`, `radius`), `schleim` (`x`, `y`, `rx`, `ry`), `ankunft` (`'loch'` oder `'tor'`), in `raeume` dazu `art`, `stufe` (0 am Anfang bis 1 am Ausgang), `schatz` und `mitte`.

## Dateien

- `index.js`: Anmeldung, `zustand.js`: was in `z.biom1` steht, `bremse.js`: langsame Spieler
- `gefahren/`: Eier, Treibsand und Schleim, alle Zahlen stehen oben in den Dateien
- `bilder/`: Einrichtung, Übergänge, Häute. `leben.js`: pulsierende Adern und das Opfer. `farben.js`: eigene Farbreihen
- `kokons.js`: Wellen, `haut.js`: Sperre vor dem Boss, `klang.js`: Geräusche
