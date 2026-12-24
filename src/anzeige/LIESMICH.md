# anzeige: Startmenü, Pausemenü, Endscreen, Minimap, Schulterfelder, Umbau-Menü

Andere Bereiche importieren hier nichts.

- `melde(z, 'umbauen', { spieler, gegenstand, x, y })` öffnet das Umbau-Menü mit diesem Fund. Das macht `funde` beim Aufheben. Das Spiel steht, bis beide auf Fertig sind.
- Bleibt der Fund übrig, kommt er mit `legeFund` an die Stelle `x, y` zurück. Einbauen, Ausbauen und Umstecken macht `roboter` über seine Ereignisse.
- `z.umbau` ist `null` oder der Stand des Menüs, die Felder stehen oben in `umbau/menue.js`.

## Dateien

- `schulterfelder.js`: die zwei Felder über dem Lebensbalken. Sie lesen `benutztAm` und `bereitAb` aus dem Gegenstand.
- `stift.js`: malt scharf im Pixelraster. `gegenstandsbild.js`: Bild, Name und Farbe eines Gegenstands.
- `umbau/menue.js`: Regeln. `umbau/aktionen.js`: was gerade geht. `umbau/auswahl.js`: Auswahl mit Stick, Tasten und Maus.
- `umbau/masse.js`: wo was steht. Malen und Maus benutzen dieselben Zahlen.
- `umbau/werte.js`: Werte vorher und nachher. Bekommt ein Gegenstand einen neuen Wert, dort eine Zeile ergänzen.
- `umbau/text.js`: Texte im Wertefeld. `umbau/kleinschrift.js`: die kleine Schrift für Keywords.

## Startmenü, Pausemenü und Endscreen (`menues/`)

- `seiten.js`: alle Seiten mit ihren Punkten, was sie tun und wo sie stehen. Ein neuer Menüpunkt kommt hier dazu.
- `logik.js`: Bedienung für beide Spieler, die Felder von `z.menue` stehen oben. `bild.js` wählt das Bild zur Seite.
- `startbild.js`, `tafeln.js`, `endscreen.js` malen die Seiten, `bausteine.js` hat Rahmen, Menüpunkte und Tastenzeile.
- `szene/`: die beiden Zellen im Startmenü und der Ausbruch. Der Ablauf steht oben in `szene.js`. Dabei kommen die Ereignisse `gitterStoss` und `gitterBruch` mit `{ spieler }`, `klang` macht daraus Geräusche.

### Online

- `onlineseiten.js`: Erstellen, Code eingeben, Suchen, Fehler und der gemeinsame Raum. `onlinebild.js` malt sie.
- `raum.js`: was nur an diesem Computer gilt, zum Beispiel der gesuchte Code. Hier stehen auch alle Fehlertexte, ein neuer Grund aus `online` bekommt dort eine Zeile.
- Vor der Verbindung folgt die Seite `raumstand()`. Danach ist `z.online` gesetzt, das Menü läuft auf beiden Computern gleich, und es gibt nur noch die Seite `bereit`.
- `../eigenerRoboter.js`: "Du" über dem eigenen Roboter am Anfang des Runs.
- Bricht die Verbindung mitten im Run ab, steht das Spiel still. Die Anzeige dafür kommt mit Paket 5.4.

Ausprobieren: `dist/index.html#funde`, online mit `dist/index.html#raumtest` (Code `TEST`).
