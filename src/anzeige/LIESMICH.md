# anzeige: Minimap, Schulterfelder, Umbau-Menü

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

Ausprobieren: `dist/index.html#funde`.
