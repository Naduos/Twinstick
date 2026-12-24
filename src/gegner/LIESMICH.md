# gegner

## Gegner aufstellen (für `level`)

- Jeder Eintrag in `z.welt.gegnerplaetze` bekommt beim Start der Map einen Gegner. `{ x, y }` reicht, dann entscheidet der Zufall. `art` und `staerke` sind freiwillig.
- Später im Spiel, zum Beispiel wenn sich Türen schließen: `melde(z, 'stelleGegnerAuf', { x, y, art, staerke })`.

`art`: `schlaeger`, `springer`. `staerke`: `schwach`, `mittel`, `zaeh`.

Gegner stehen still, bis sie auf dem Bildschirm sind. Danach jagen sie den nächsten lebenden Spieler, auch um Wände herum.

## Neue Gegnerart

1. Eigene Datei anlegen und dort `gegnerArt({ name, neu, handle, male })` aufrufen. Vorlage: `schlaeger.js`
2. In `index.js` importieren.

Aufwachen, Zielsuche, Wege und Abstand zueinander erledigt `verhalten.js`.

## Testen

`dist/index.html#gegner` stellt alle Varianten auf, nach dem Sieg immer wieder neu.
