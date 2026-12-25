# anzeige: Startmenü, Pausemenü, Endscreen, Minimap, Schulterfelder, Umbau-Menü

Andere Bereiche importieren hier nichts.

- `melde(z, 'umbauen', { spieler, gegenstand, x, y })` öffnet das Umbau-Menü mit diesem Fund. Das macht `funde` beim Aufheben. Das Spiel steht, bis beide auf Fertig sind.
- Bleibt der Fund übrig, kommt er mit `legeFund` an die Stelle `x, y` zurück. Einbauen, Ausbauen und Umstecken macht `roboter` über seine Ereignisse.
- `z.umbau` ist `null` oder der Stand des Menüs, die Felder stehen oben in `umbau/menue.js`.

## Dateien

- `schulterfelder.js`: die zwei Felder über dem Lebensbalken. Sie lesen `benutztAm` und `bereitAb` aus dem Gegenstand.
- `minimap.js` und `grossekarte.js`: beide Karten. `kartenbild.js` malt dafür das Bild, `kartenzeichen.js` die Zeichen auf der großen Karte.
- `stift.js`: malt scharf im Pixelraster. `gegenstandsbild.js`: Bild, Name und Farbe eines Gegenstands.
- `umbau/menue.js`: Regeln. `umbau/aktionen.js`: was gerade geht. `umbau/auswahl.js`: Auswahl mit Stick, Tasten und Maus.
- `umbau/masse.js`: wo was steht. Malen und Maus benutzen dieselben Zahlen.
- `umbau/werte.js`: Werte vorher und nachher. Bekommt ein Gegenstand einen neuen Wert, dort eine Zeile ergänzen.
- `umbau/text.js`: Texte im Wertefeld. Hat ein einzigartiger Fund in seiner Beschreibung `kurz`, steht das dort als letzte Zeile, höchstens 35 Zeichen und ohne scharfes S. `umbau/kleinschrift.js`: die kleine Schrift für Keywords.

## Startmenü, Pausemenü und Endscreen (`menues/`)

- `seiten.js`: alle Seiten mit ihren Punkten, was sie tun und wo sie stehen. Ein neuer Menüpunkt kommt hier dazu.
- `logik.js`: Bedienung für beide Spieler, die Felder von `z.menue` stehen oben. `bild.js` wählt das Bild zur Seite.
- `startbild.js`, `tafeln.js`, `endscreen.js` malen die Seiten, `bausteine.js` hat Rahmen, Menüpunkte und Tastenzeile.
- `szene/`: die beiden Zellen im Startmenü und der Ausbruch. Der Ablauf steht oben in `szene.js`. Dabei kommen die Ereignisse `gitterStoss` und `gitterBruch` mit `{ spieler }`, `klang` macht daraus Geräusche.

### Statistik

- `statistik.js`: die Seiten Statistik und Aufschlüsselung, dazu, welche Zeilen es gibt. `statistikbild.js` malt sie. Gezählt wird im Kern, siehe `src/kern/herkunft.js`.
- Eine neue Erweiterung mit eigenem Schaden kommt in `EIGENER_SCHADEN`, dann ist ihr Balken orange.

### Entwicklermenü (`entwickler/`)

- `seiten.js`: die drei Seiten mit allen Feldern, `bild.js` malt sie, `sets.js` sind die fertigen Ausrüstungen. Was gilt und gemerkt wird, steht in `src/kern/entwickler.js`.
- Links und rechts wechseln hier das Feld, A, L1 und R1 (Q und E) ändern den Wert.

### Online

- `onlineseiten.js`: Erstellen, Code eingeben, Suchen, Fehler und der gemeinsame Raum. `onlinebild.js` malt sie.
- `raum.js`: was nur an diesem Computer gilt, zum Beispiel der gesuchte Code. Hier stehen auch alle Fehlertexte, ein neuer Grund aus `online` bekommt dort eine Zeile.
- Vor der Verbindung folgt die Seite `raumstand()`. Danach ist `z.online` gesetzt, das Menü läuft auf beiden Computern gleich, und es gibt nur noch die Seite `bereit`.
- `../eigenerRoboter.js`: "Du" über dem eigenen Roboter am Anfang des Runs.

### Abbruch mitten im Run (`abbruch/`)

- Was los ist, sagt `abbruchStand()` aus dem Kern. Hier steht nur, wie es aussieht und bedient wird.
- `tafel.js`: Punkte und Bedienung der Tafel. Sie gilt nur an diesem Computer, darum steht nichts davon in `z`.
- `bild.js`: kleine Zettel oben im Bild, Tafel und Countdown, mit allen Texten und Zeiten.
- `letzterRun.js`: merkt sich im Browser den Raumcode für „Zurück zum Run“ im Online-Menü.
- `z.alleinGespielt`: Jemand hat allein weitergespielt, dann steht im Endscreen, dass der Run kein Rekord ist.
- „Code kopieren“ steht im Pausemenü, solange der andere fehlt. Schaut er zu, ist das Menü auf beiden Computern offen und muss gleich sein.

Ausprobieren: `dist/index.html#funde`, online mit `dist/index.html#raumtest` (Code `TEST`). Einen Abbruch gibt es dort und bei `#onlinetest` mit „Leitung trennen“.
