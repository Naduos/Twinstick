# gegner

## Gegner aufstellen (für `level`)

- Jeder Eintrag in `z.welt.gegnerplaetze` bekommt beim Start der Map einen Gegner. `{ x, y }` reicht, dann entscheidet der Zufall. `art` und `staerke` sind freiwillig.
- Später im Spiel, zum Beispiel wenn sich Türen schließen: `melde(z, 'stelleGegnerAuf', { x, y, art, staerke })`.

`art`: `schlaeger`, `springer`, `einzelschuetze`, `salvenschuetze`, `faecherschuetze`, `scharfschuetze`, `explodierer`. `staerke`: `schwach`, `mittel`, `zaeh`.

Gegner stehen still, bis sie auf dem Bildschirm sind. Danach jagen sie den nächsten lebenden Spieler, auch um Wände herum.

## Stärker im Lauf des Runs

`steigerung.js` rechnet das beim Aufstellen aus, die Grundwerte in `staerken.js` gelten für Level 1.

- Bis Level 6 steigen Leben gleichmäßig auf das Doppelte und Schaden auf 120 %.
- Zu zweit haben alle 30 % mehr Leben, auch wenn ein Spieler tot ist.
- Spielt einer nach einem Online-Abbruch allein weiter, verlieren alle Gegner diese 30 % sofort.
- `g.panzer` ist die Farbreihe des Panzers: im ersten Abschnitt `gegner` (Rostrot), ab Level 4 `violett`. Neue Bilder nehmen sie über `panzerfarbe(...)` aus `bilder/panzer.js` und schreiben sie in den Namen des Bildes.

## Frost

Alle Gegner haben `friert: true`. Wer mit `fahre(...)` aus `src/kern/gegner/verhalten.js` fährt, wird durch Frost von selbst langsamer.

## Neue Gegnerart

1. Eigene Datei anlegen und dort `gegnerArt({ name, neu, handle, malePixel })` aufrufen. Vorlage: `schlaeger.js`. `gegnerArt` kommt aus `src/kern/gegner/arten.js`.
2. In `index.js` importieren.

Fernkämpfer rufen stattdessen `fernkaempfer({...})` aus `fernkampf.js` auf. Vorlage: `einzelschuetze.js`

Die Explosionen des Explodierers stehen in `z.explosionen` und werden in `explosionen.js` gerechnet.

Aufwachen, Zielsuche, Wege und Abstand zueinander erledigen `verhalten.js` und `wegsuche.js` in `src/kern/gegner/`.

Gegner anderer Biome liegen in deren Bereichen, siehe "Eigene Gegner eines Bioms" in `src/kern/LIESMICH.md`. Dieser Bereich stellt sie auf, bewegt sie und macht sie stärker.

## Testen

`dist/index.html#gegner` stellt alle Arten in Wellen auf, nach dem Sieg kommt die nächste. `#gegner-scharfschuetze` stellt nur eine Art auf, das geht mit jedem Namen.
