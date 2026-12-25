# funde: Was am Boden liegt

Andere Bereiche importieren hier nichts, sondern lösen ein Ereignis aus:

- `melde(z, 'legeFund', { gegenstand, x, y })` legt etwas auf den Boden. `gegenstand` kommt von `neuerGegenstand(...)` aus `src/kern/gegenstaende.js`. Liegt dort schon etwas, rutscht es daneben.
- Loot und Heilung liegen immer dort, wo ein Roboter vom nächsten Spieler aus hinkommt (`platz.js`), nie in der Wand oder hinter Einrichtung. Geht eine Tür zu oder fällt etwas darauf, rutschen sie an die nächste freie Stelle.
- Baut `roboter` ein Tool aus (`toolAusgebaut`), landet es von selbst neben dem Spieler.

## Spielstand

- `z.funde`: `{ id, x, y, radius, gegenstand }`
- `z.heilungen`: `{ id, x, y, radius }`
- Im neuen Level ist beides leer, was liegen blieb, ist weg.

## Woher Funde kommen

- **Gegner:** etwa 15 Funde pro Level, wenn man alle besiegt. Zähe lassen öfter etwas fallen als schwache. Hat ein Level mehr Gegner, sinkt die Chance pro Gegner, bei doppelt so vielen (Level 6) sind es etwa 20 Funde, in Level 9 etwa 23.
- **Bosse:** zwei Erweiterungen, die mit jedem Abschnitt besser werden, Legendäres erst ab dem zweiten Boss. Der letzte Boss des Runs lässt nichts fallen. Normale Gegner in der Arena lassen nur Heilung fallen.
- **Truhen** (`truhe` aus `level`): immer ein Fund. Verriegelt, bis alle Wellen im Schatzraum besiegt sind, dann mit der Aufheben-Taste. Aus `truhe` wird `truheOffen`. Liegt etwas zum Aufheben in Reichweite, geht das vor.
- **Einzigartige** (`einzigartig.js`): 4 bis 5 pro Run, jeder nur einmal. In Abschnitt 1 und 2 liegt einer in einer zufälligen Truhe, spätestens in der ersten im dritten Level, und einer beim Boss zusätzlich zu seinen zwei Erweiterungen. In Abschnitt 3 liegt mit 50 % Chance noch einer in einer Truhe. In der Truhe ersetzt er den normalen Fund.
- **Werkzeugkisten:** 2 pro Level, rot und leuchtend, nach 2 Schüssen liegt Heilung (ein Schraubenschlüssel) da. Normale Kisten sind leer.
- **Seltenheit:** Im ersten Level ist fast alles häufig, bis Level 9 steigen die Chancen gleichmäßig. In Truhen gibt es ab Level 8 nichts Häufiges mehr. Legendäres gibt es erst ab Level 4, also im zweiten Abschnitt. Ein Fünftel der Funde sind Tools.
- Alle Chancen stehen oben in `beute.js`. Neue Tools und Erweiterungen fallen von selbst mit, sobald sie angemeldet sind.

## Dateien

- `beute.js`: Chancen und Seltenheit. `truhen.js`: öffnen und Beschriftung. `werkzeugkiste.js`: verteilen und Bild
- `boden.js`: hinlegen. `heilung.js`: Zahlen für Heilung (25 Leben, 3 pro Level, jeder 18. Gegner), verteilen, einsammeln
- `aufheben.js`: Reichweite und Aufheben. Der Fund verschwindet vom Boden und geht mit `umbauen` (`spieler, gegenstand, x, y`) an das Umbau-Menü in `anzeige`
- `bild.js`: Schein in der Farbe der Seltenheit, Name und Taste

Ausprobieren: `dist/index.html#funde`.
