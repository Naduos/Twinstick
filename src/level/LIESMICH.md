# level

Hier entstehen die Maps der Basis. Dazu macht `level` für alle Biome Übergänge, Türräume, Wellen, Abfahrt und Levelnummer.

`neueBasis(z.zufall)` aus `basis.js` erzeugt eine Map für die Basis. Mit `setzeWelt(z, ...)` wird sie eingesetzt. `neueBasis(z.zufall, { gefaengnis: true })` ist das erste Level eines Runs: Es beginnt in Zellen, einen Startaufzug gibt es dann nicht. `{ level: 4 }` ist das wievielte Level des Runs: Bis Level 6 steigt die Zahl der Gegner in Räumen, Gängen und Wellen gleichmäßig auf das Doppelte. Gleicher Zufall ergibt dieselbe Map.

Alles liegt auf einem Raster aus Feldern mit 40 Pixeln. Außerhalb von Räumen und Gängen ist alles massive Wand.

## Was in z.welt steht

Zusätzlich zum Format aus `src/kern/welt.js`, alles in Pixeln, Rechtecke als `{x, y, b, h}`:

| Feld | Inhalt |
|---|---|
| `biom` | `'basis'` oder der Name des Bioms |
| `raeume` | Rechteck, `id`, `typ` (`gefaengnis`, `lager`, `computer`, `fabrik`, `kommando`, `waffenlager`, `schatzraum`, `aussicht`), `form` (`rechteck`, `l`, `rund`, `ellipse`, `trichter`), `flaeche`, `hauptweg` (true/false), `tueren` |
| `raeume[].tueren` | Rechteck der Öffnung in der Wand, `seite` (0 rechts, 1 unten, 2 links, 3 oben), dazu `gang` (id) oder `aufzug` (`'start'`, `'ausgang'`) |
| `gaenge` | `id`, `breite`, `laenge`, `stuecke` (Rechtecke), `enden` (je `{raum}` oder `{gang}`), Anzahl `kurven`, `winkel`, `kreuzungen` |
| `aufzuege` | erst Start (fehlt im ersten Level), dann Ausgang: Rechteck der Kabine, `zweck`, `raum`, `seite`, `tuer` (Rechteck) |
| `gegnerplaetze` | `x`, `y`, dazu `raum` oder `gang` (id) |
| `tuerraeume` | `raum` (id), `eingang`, `luken`, `wellen`, Genaueres oben in `tuerraeume.js` |
| `einrichtung` | Dinge nach dem Format aus `src/kern/einrichtung.js` |
| `foerderbaender` | Stücke `{x, y, viertel}`: Mitte und Laufrichtung (0 rechts, 1 unten, 2 links, 3 oben) |
| `startplaetze` | nur im ersten Level: je eine offene Zelle pro Spieler |

`x, y, b, h` eines Raums ist das Rechteck um ihn herum. Ob ein Punkt in einem Raum oder Gang liegt, sagt `imGebiet` aus `src/kern/gebiete.js`. Bei runden Räumen, L und Trichtern ist ein Teil davon Wand, also freie Stellen mit `inWand` prüfen, oder mit `imWeg`, wenn auch Einrichtung zählt.

## Ausgang

`z.level` enthält `nummer` (1 bis 9, in der Arena das Level davor), `seit` (Schritt, in dem das Level begann) und `abfahrt` (Schritt, in dem die Aufzugtür zuging, sonst `null`), dazu `aufzugAuf` für die Arena.

Die Abfahrt beginnt, wenn alle Lebenden ganz im Aufzug stehen und im Raum davor kein Gegner mehr lebt. Bis die neue Map da ist, nehmen die Spieler keinen Schaden. Die kleine Levelnummer steht unter der Minimap. Ihre Stelle ist `KLEIN` in `abfahrtbild.js`.

## Ein Biom bauen

`biom('biom1', { name, map, uebergang, tuer, auftritte, ausblick })` aus `src/kern/biome.js` meldet ein Biom an. Nur `map` muss sein, die Felder stehen oben in `biome.js`. Beispiel: `tests/probebiom.mjs`. `dist/index.html#biom1` führt direkt in sein erstes Level.

**Die Map:** `map(z, station, hilfe)` gibt eine Welt zurück, mit den Feldern aus der Tabelle oben. `station.levelImRun` ist 4 bis 9.

- `raeume` sind die Bereiche der Map, auch auf offenen Karten ohne richtige Räume. Minimap, Heilung, Werkzeugkisten, Truhen und Türräume richten sich danach. Jeder braucht `id`, `x`, `y`, `b`, `h`, und mit `tueren` liegt dort auch Heilung.
- **Bereiche in jeder Form:** Ist ein Bereich kein Rechteck, zum Beispiel eine krumme Schlucht, steht statt `x`, `y`, `b`, `h` eine Liste `stuecke: [{ x, y, b, h }, ...]`, aus der er zusammengesetzt ist. Bereiche dürfen direkt aneinandergrenzen, sollten sich aber nicht überlappen.
- **Jeder Gegner und jede Welle muss in einem Bereich oder Gang stehen.** Danach richten sich die roten Punkte auf der Minimap: Man sieht alle Gegner in dem Bereich oder Gang, in dem gerade ein Spieler ist. Stimmt es nicht, steht eine Meldung in der Konsole, und `tests/gebiete.test.mjs` schlägt fehl. Der Test prüft jedes Biom von selbst.
- `aufzuege` enthält genau einen Übergang mit `zweck: 'ausgang'`: `x`, `y`, `b`, `h` ist die Fläche, auf der alle Lebenden stehen müssen, `raum` der Bereich davor, in dem kein Gegner mehr leben darf, `seite` und `tuer` die Öffnung, die sich bei der Abfahrt schließt.
- **Ankunft:** Das Biom entscheidet selbst. `start` oder `startplaetze` sagen, wo die Spieler stehen. Für ein Bild der Ankunft kommt ein Eintrag mit `zweck: 'start'` vor den Ausgang. Kamen sie durch ein Loch in der Wand, steht beim Aufruf von `map` noch `z.welt.loch` da.
- **Türräume:** Zahl und Orte bestimmt das Biom, ohne `tuerraeume` gibt es keine. Ein Bereich ohne `tueren` geht auch, dort beginnen die Wellen, sobald alle Lebenden drin sind. Sonst ist nur die Tür mit der Nummer `eingang` offen.
- `hilfe` enthält `mehrGegner(level)`, `vermehre`, `sucheStellen` und `messeWege` aus diesem Bereich. Mit `mehrGegner` steigt die Zahl der Gegner wie in der Basis. `neueWelle(z.zufall, raum, anzahl, frei, luken)` würfelt eine Welle aus den Gegnerarten des Bioms, `frei(p)` sagt, wo jemand stehen darf.

**Bilder:** Was fehlt, sieht aus wie in der Basis.

- `uebergang.boden(ctx, z, a)` malt jeden Eintrag aus `aufzuege`, `uebergang.oben(ctx, z, a, { zu, lampen })` den Ausgang über dem Boden. `zu` geht beim Schließen von 0 bis 1. `lampen` hat pro lebendem Spieler eine Stelle mit `art`: `lampeRot` heißt noch Gegner da, `lampeAus` noch nicht drin, `lampeAn` drin. Man sollte das auch ohne Lampen erkennen können. Dasselbe gilt für die Aufzüge in den Arenen der Bosse dieses Bioms. Ein Endboss kann `uebergang` in seiner eigenen Anmeldung mitbringen.
- `tuer(ctx, t, zu, wieWeit)` malt eine Tür der Türräume, `t` ist ihr Rechteck mit `seite`.
- `ausblick(px, breite, hoehe)` malt, was man nach dem Kerkermeister durch das Loch sieht. `px(x, y, b, h, farbe)` malt ein Rechteck in Bildpunkten, etwa 68 mal 90, von oben gesehen. Unten ist die Wand der Halle.

**Wellen:** `auftritte: { ranke: { schaden, unten, oben } }` meldet eine eigene Art an, wie Gegner auftauchen, dann steht in der Welle `wie: 'ranke'`. `teleport`, `luke` und `decke` gehen überall. Eine Sekunde Warnung gibt es immer. Mit `schaden` trifft es, wer darunter steht, ohne wird man weggeschoben. `unten` und `oben` malen `(ctx, a, t)` am Boden und über den Robotern, `t` geht während der Warnung von 0 bis 1 und danach noch bis 1.4. Eigene Gegner nennen die Art in `auftritt` ihrer Anmeldung, dann benutzt `hilfe.neueWelle` sie von selbst.

## Boss-Arena

Nach Level 3, 6 und 9 und für den Endboss kommt `neueArena(...)` aus dem Kern, `mitAufzuegen` in `arena.js` hängt zwei Aufzüge an: Unten in der Mitte kommt man an, rechts in der Mitte geht es weiter. Der rechte geht auf, wenn der Boss besiegt ist. Beim letzten Boss fehlt er.

Wer eine Arena baut, muss Folgendes beachten:

- Unten und rechts in der Mitte eine gerade Außenwand lassen, 40 dick, und davor Platz zum Fahren. Schräge Wände schneidet `arena.js` nicht auf.
- `start` ersetzt der Aufzug unten. `z.welt.breite` und `hoehe` sind mit Aufzügen 240 größer als die Arena, den Boss also mit festen Zahlen aufstellen. Die Arena selbst verschiebt sich nicht.
- Will eine Arena die Aufzüge woanders, bringt sie eigene `aufzuege` ohne `raum` mit, samt Kabinen, Öffnungen, `start` und `ausgang`.
- Mit `loch: { x, y, b, h, seite, tuer }` ist statt des rechten Aufzugs ein Loch in der Wand der Ausgang. Es liegt in der Arena, bleibt zu, bis der Boss besiegt ist, und sein Bild malt der Bereich des Bosses.
- `#boss1` und `#endboss1` zeigen die Arena mit Aufzügen, auch mit jeder anderen Nummer.

## Türräume

In der Basis 2 bis 3 Räume pro Level: immer der Schatzraum und der letzte Raum, dazu manchmal ein zufälliger. Der erste Raum ist nie einer. Dort steht in `gegnerplaetze` niemand.

- Der Spielstand steht in `z.tuerraeume` und `z.auftritte`, die Felder oben in `tueren.js` und `auftritte.js`.
- Solange ein Raum wartet, ist genau eine Tür offen. Kommt jemand von einer anderen Seite, wechselt sie, aber nur, wenn niemand im Raum ist.
- Eine geschlossene Tür besteht aus dünnen Wänden in `z.welt.waende` mit dem Feld `tuer`. Sie hält auch Explosionen auf.
- Neue Gegnerarten der Basis auch in `AUFTRITT` in `tuerraeume.js` eintragen. In anderen Biomen reicht `auftritt` in ihrer Anmeldung.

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
- `biome.js`: was ein Biom mitbringen kann, prüft und ergänzt seine Map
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
