# gegner

## Gegner aufstellen (für `level`)

- Jeder Eintrag in `z.welt.gegnerplaetze` bekommt beim Start der Map einen Gegner. `{ x, y }` reicht, dann entscheidet der Zufall. `art` und `staerke` sind freiwillig.
- Später im Spiel, zum Beispiel wenn sich Türen schließen: `melde(z, 'stelleGegnerAuf', { x, y, art, staerke })`.

`art`: `schlaeger`, `springer`, `einzelschuetze`, `salvenschuetze`, `faecherschuetze`, `scharfschuetze`, `explodierer`. `staerke`: `schwach`, `mittel`, `zaeh`.

Gegner stehen still, bis sie auf dem Bildschirm sind. Danach jagen sie den nächsten lebenden Spieler, auch um Wände herum.

## Neue Gegnerart

1. Eigene Datei anlegen und dort `gegnerArt({ name, neu, handle, malePixel })` aufrufen. Vorlage: `schlaeger.js`
2. In `index.js` importieren.

Fernkämpfer rufen stattdessen `fernkaempfer({...})` aus `fernkampf.js` auf. Vorlage: `einzelschuetze.js`

Die Explosionen des Explodierers stehen in `z.explosionen` und werden in `explosionen.js` gerechnet.

Aufwachen, Zielsuche, Wege und Abstand zueinander erledigt `verhalten.js`.

## Testen

`dist/index.html#gegner` stellt alle Arten in Wellen auf, nach dem Sieg kommt die nächste. `#gegner-scharfschuetze` stellt nur eine Art auf, das geht mit jedem Namen.
