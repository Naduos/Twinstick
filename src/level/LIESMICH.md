# level

`neueBasis(z.zufall)` aus `basis.js` erzeugt eine Map für die Basis. Mit `setzeWelt(z, ...)` wird sie eingesetzt. `neueBasis(z.zufall, { gefaengnis: true })` ist das erste Level eines Runs: Es beginnt in Zellen, einen Startaufzug gibt es dann nicht. `{ level: 4 }` ist das wievielte Level des Runs: Bis Level 6 steigt die Zahl der Gegner in Räumen, Gängen und Wellen gleichmäßig auf das Doppelte. Gleicher Zufall ergibt dieselbe Map.

Alles liegt auf einem Raster aus Feldern mit 40 Pixeln. Außerhalb von Räumen und Gängen ist alles massive Wand.

## Was in z.welt steht

Zusätzlich zum Format aus `src/kern/welt.js`, alles in Pixeln, Rechtecke als `{x, y, b, h}`:

| Feld | Inhalt |
|---|---|
| `biom` | `'basis'` |
| `raeume` | Rechteck, `id`, `typ` (`gefaengnis`, `lager`, `computer`, `fabrik`, `kommando`, `waffenlager`, `schatzraum`, `aussicht`), `form` (`rechteck`, `l`, `rund`, `ellipse`, `trichter`), `flaeche`, `hauptweg` (true/false), `tueren` |
| `raeume[].tueren` | Rechteck der Öffnung in der Wand, `seite` (0 rechts, 1 unten, 2 links, 3 oben), dazu `gang` (id) oder `aufzug` (`'start'`, `'ausgang'`) |
| `gaenge` | `id`, `breite`, `laenge`, `stuecke` (Rechtecke), `enden` (je `{raum}` oder `{gang}`), Anzahl `kurven`, `winkel`, `kreuzungen` |
| `aufzuege` | erst Start (fehlt im ersten Level), dann Ausgang: Rechteck der Kabine, `zweck`, `raum`, `seite`, `tuer` (Rechteck) |
| `gegnerplaetze` | `x`, `y`, dazu `raum` oder `gang` (id) |
| `tuerraeume` | `raum` (id), `eingang`, `luken`, `wellen`, Genaueres oben in `tuerraeume.js` |
| `einrichtung` | Dinge nach dem Format aus `src/kern/einrichtung.js` |
| `foerderbaender` | Stücke `{x, y, viertel}`: Mitte und Laufrichtung (0 rechts, 1 unten, 2 links, 3 oben) |
| `startplaetze` | nur im ersten Level: je eine offene Zelle pro Spieler |

`x, y, b, h` eines Raums ist das Rechteck um ihn herum. Bei runden Räumen, L und Trichtern ist ein Teil davon Wand, also freie Stellen mit `inWand` prüfen, oder mit `imWeg`, wenn auch Einrichtung zählt.

## Ausgang

`z.level` enthält `nummer` (1 bis 6, in der Arena das Level davor), `seit` (Schritt, in dem das Level begann) und `abfahrt` (Schritt, in dem die Aufzugtür zuging, sonst `null`), dazu `aufzugAuf` für die Arena.

Die Abfahrt beginnt, wenn alle Lebenden ganz im Aufzug stehen und im Raum davor kein Gegner mehr lebt. Bis die neue Map da ist, nehmen die Spieler keinen Schaden. Die kleine Levelnummer steht unter der Minimap. Ihre Stelle ist `KLEIN` in `abfahrtbild.js`.

## Boss-Arena

Nach Level 3 und 6 kommt `neueArena(...)` aus dem Kern, `mitAufzuegen` in `arena.js` hängt zwei Aufzüge an: Unten in der Mitte kommt man an, rechts in der Mitte geht es weiter. Der rechte geht auf, wenn der Boss besiegt ist. Beim letzten Boss fehlt er.

Wer eine Arena baut, muss Folgendes beachten:

- Unten und rechts in der Mitte eine gerade Außenwand lassen, 40 dick, und davor Platz zum Fahren. Schräge Wände schneidet `arena.js` nicht auf.
- `start` ersetzt der Aufzug unten. `z.welt.breite` und `hoehe` sind mit Aufzügen 240 größer als die Arena, den Boss also mit festen Zahlen aufstellen. Die Arena selbst verschiebt sich nicht.
- Will eine Arena die Aufzüge woanders, bringt sie eigene `aufzuege` ohne `raum` mit, samt Kabinen, Öffnungen, `start` und `ausgang`.
- Mit `loch: { x, y, b, h, seite, tuer }` ist statt des rechten Aufzugs ein Loch in der Wand der Ausgang. Es liegt in der Arena, bleibt zu, bis der Boss besiegt ist, und sein Bild malt der Bereich des Bosses.
- `#boss1` und `#boss2` zeigen die Arena mit Aufzügen.

## Türräume

2 bis 3 Räume pro Level: immer der Schatzraum und der letzte Raum, dazu manchmal ein zufälliger. Der erste Raum ist nie einer. Dort steht in `gegnerplaetze` niemand.

- Der Spielstand steht in `z.tuerraeume` und `z.auftritte`, die Felder oben in `tueren.js` und `auftritte.js`.
- Solange ein Raum wartet, ist genau eine Tür offen. Kommt jemand von einer anderen Seite, wechselt sie, aber nur, wenn niemand im Raum ist.
- Eine geschlossene Tür besteht aus dünnen Wänden in `z.welt.waende` mit dem Feld `tuer`. Sie hält auch Explosionen auf.
- Neue Gegnerarten in `AUFTRITT` in `tuerraeume.js` eintragen: `teleport`, `luke` oder `decke`.

## Dateien

- `basis.js`: Ablauf. Erst eine Kette von Räumen, dann Abzweigungen, dann Rundwege, zuletzt der Ausgang am Raum mit dem weitesten Weg
- `raster.js`: Bauplan auf Feldern
- `raeume.js`: Größe, Form, Türplätze und runde Wände der Räume
- `gaenge.js`: Wegsuche, Kurven, Winkel, Kreuzungen
- `aufzug.js`, `gegnerplaetze.js`, `wege.js` (misst Entfernungen), `bild.js`
- `einrichten.js`: verteilt die Raumtypen und richtet Räume und breite Gänge ein
- `raumtypen/`: eine Datei pro Raumtyp, dort steht, was in den Raum kommt
- `einrichter.js`: stellt Gruppen auf, hält Türen und Wege frei
- `gruppen.js`: Dinge, die zusammenstehen. `dinge.js`: Größe, Haltbarkeit und Explosion jedes Dings
- `foerderband.js`: schiebt und malt Förderbänder
- `tuerraeume.js`: wählt Türräume, Luken und Wellen, `tueren.js`: Regeln, `auftritte.js`: Auftauchen, `tuerbild.js` und `auftrittbild.js`: Bilder
- `naechste.js`: welche Map als Nächstes kommt, `arena.js`: Aufzüge der Boss-Arena
- `abfahrt.js`: Regeln am Ausgang, `abfahrtbild.js`: Tür, Lampen, Abdunkeln, Levelnummer

Passt etwas nicht, zum Beispiel kein Platz für den Aufzug, verwirft `neueBasis` die Map und baut eine neue.

## Bilder

`bilder/index.js` enthält fertige Pixelbilder. `maleEinrichtung(ctx, 'fass', x, y, viertel)` malt eines mit der Mitte bei `(x, y)`, `viertel` dreht um je 90 Grad. `groesseVon('fass')` gibt die Größe in der Welt, zum Beispiel für die Kollision. Bisher benutzt das Spiel nur die Aufzüge mit Tür und Lampen.

Was explodieren kann, ist rot, alles andere nicht. `tests/pixel.test.mjs` prüft das.

- Lager, Waffenlager, Schatzraum: `kiste`, `kisteGross`, `fass`, `explosivfass`, `regal`, `waffenstaender`, `munition`, `truhe`, `truheOffen`, `heilung`
- Computerraum, Kommandozentrale: `konsole`, `serverschrank`, `kartentisch`, `sessel`
- Fabrikanlage: `generator`, `tank`, `foerderband`, `presse`
- Aussichtsplattform: `fenster`, `fernrohr`
- Gefängnis: `gitter`, `zellentuerOffen`, `pritsche`
- Überall: `tuer`, `tuerOffen`, `aufzug`, `aufzugStart`, `aufzugtuer` (eine Hälfte), `lampeAus`, `lampeAn`, `lampeRot`, `truemmer`

`gitter` und `foerderband` kann man alle 128 Pixel nahtlos aneinanderreihen.
