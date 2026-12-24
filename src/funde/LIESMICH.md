# funde: Was am Boden liegt

Andere Bereiche importieren hier nichts, sondern lösen ein Ereignis aus:

- `melde(z, 'legeFund', { gegenstand, x, y })` legt etwas auf den Boden. `gegenstand` kommt von `neuerGegenstand(...)` aus `src/kern/gegenstaende.js`. Liegt dort schon etwas, rutscht es daneben.
- Baut `roboter` ein Tool aus (`toolAusgebaut`), landet es von selbst neben dem Spieler.

## Spielstand

- `z.funde`: `{ id, x, y, radius, gegenstand }`
- `z.heilungen`: `{ id, x, y, radius }`
- `z.fundwahl`: `{ platz, fund }`, solange jemand die Schulter wählt, sonst `null`
- Im neuen Level ist beides leer, was liegen blieb, ist weg.

## Dateien

- `boden.js`: hinlegen. `heilung.js`: Zahlen für Heilung (25 Leben, 3 pro Level, jeder 18. Gegner), verteilen, einsammeln
- `aufheben.js`: Reichweite und Einbauen. **Übergangslösung bis zum Umbau-Menü (Paket 3.5):** Bei Schulter-Tools hält das Spiel an und L1 oder R1 wählt die Seite, alles andere kommt in den ersten freien passenden Platz, sonst wird der erste passende getauscht. `hebeAuf` und `waehleSchulter` sind die Stellen, die das Menü ersetzt.
- `bild.js`: Schein in der Farbe der Seltenheit, Name und Taste, Fenster für die Schulterwahl

Ausprobieren: `dist/index.html#funde`. Die Tools dort sind nur Beispiele ohne Wirkung.
