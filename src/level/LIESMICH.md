# level

`neueBasis(z.zufall)` aus `basis.js` erzeugt eine Map für die Basis. Mit `setzeWelt(z, ...)` wird sie eingesetzt. Gleicher Zufall ergibt dieselbe Map.

Alles liegt auf einem Raster aus Feldern mit 40 Pixeln. Außerhalb von Räumen und Gängen ist alles massive Wand.

## Was in z.welt steht

Zusätzlich zum Format aus `src/kern/welt.js`, alles in Pixeln, Rechtecke als `{x, y, b, h}`:

| Feld | Inhalt |
|---|---|
| `biom` | `'basis'` |
| `raeume` | Rechteck, `id`, `form` (`rechteck`, `l`, `rund`, `ellipse`, `trichter`), `flaeche`, `hauptweg` (true/false), `tueren` |
| `raeume[].tueren` | Rechteck der Öffnung in der Wand, `seite` (0 rechts, 1 unten, 2 links, 3 oben), dazu `gang` (id) oder `aufzug` (`'start'`, `'ausgang'`) |
| `gaenge` | `id`, `breite`, `laenge`, `stuecke` (Rechtecke), `enden` (je `{raum}` oder `{gang}`), Anzahl `kurven`, `winkel`, `kreuzungen` |
| `aufzuege` | erst Start, dann Ausgang: Rechteck der Kabine, `zweck`, `raum`, `seite`, `tuer` (Rechteck) |
| `gegnerplaetze` | `x`, `y`, dazu `raum` oder `gang` (id) |

`x, y, b, h` eines Raums ist das Rechteck um ihn herum. Bei runden Räumen, L und Trichtern ist ein Teil davon Wand, also freie Stellen mit `inWand` prüfen.

## Dateien

- `basis.js`: Ablauf. Erst eine Kette von Räumen, dann Abzweigungen, dann Rundwege, zuletzt der Ausgang am Raum mit dem weitesten Weg
- `raster.js`: Bauplan auf Feldern
- `raeume.js`: Größe, Form, Türplätze und runde Wände der Räume
- `gaenge.js`: Wegsuche, Kurven, Winkel, Kreuzungen
- `aufzug.js`, `gegnerplaetze.js`, `wege.js` (misst Entfernungen), `bild.js`

Passt etwas nicht, zum Beispiel kein Platz für den Aufzug, verwirft `neueBasis` die Map und baut eine neue.

## Bilder

`bilder/index.js` enthält fertige Pixelbilder. `maleEinrichtung(ctx, 'fass', x, y, viertel)` malt eines mit der Mitte bei `(x, y)`, `viertel` dreht um je 90 Grad. `groesseVon('fass')` gibt die Größe in der Welt, zum Beispiel für die Kollision. Bisher benutzt das Spiel nur die beiden Aufzüge.

- Lager, Waffenlager, Schatzraum: `kiste`, `kisteGross`, `fass`, `explosivfass`, `regal`, `waffenstaender`, `munition`, `truhe`, `truheOffen`, `heilung`
- Computerraum, Kommandozentrale: `konsole`, `serverschrank`, `kartentisch`, `sessel`
- Fabrikanlage: `generator`, `tank`, `foerderband`, `presse`
- Aussichtsplattform: `fenster`, `fernrohr`
- Gefängnis: `gitter`, `zellentuerOffen`, `pritsche`
- Überall: `tuer`, `tuerOffen`, `aufzug`, `aufzugStart`, `truemmer`

`gitter` und `foerderband` kann man alle 128 Pixel nahtlos aneinanderreihen.
