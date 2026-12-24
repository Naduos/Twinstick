# kern: so baust du einen Bereich

1. `src/<bereich>/index.js` anlegen. Der Bau findet die Datei automatisch.
2. Dort mit `system({...})` aus `src/kern/systeme.js` anmelden. Alle Felder stehen oben in der Datei.
3. Nur eigene Dateien und `src/kern/` importieren, sonst bricht der Bau ab.
4. Mit anderen Bereichen über `melde(z, 'ereignis', daten)` und `bei: {...}` sprechen.

## Regeln, damit online später klappt

- Der ganze Spielstand steht in `z` und ist reines JSON. Eigene Listen anlegen, z. B. `z.gegner = []` in `start(z)`.
- `z` nur in `schritt`, `neuerSpieler`, `start` und `bei` ändern, nie beim Malen.
- Zufall nur aus `src/kern/zufall.js` mit `z.zufall`, nie `Math.random()`. Keine Uhrzeit benutzen, sondern `z.schritt`.
- In den Regeln kein `Math.sin`, `cos`, `atan2` oder `hypot`: Browser runden dort verschieden. Mit Vektoren und `Math.sqrt` rechnen.

## Nützlich

- `setzeWelt(z, welt)` setzt eine neue Map ein. Format: `src/kern/welt.js`
- `bewegeKreis(z, objekt, dx, dy)` bewegt etwas und lässt es an Wänden gleiten.
- `bild.pos(objekt)` gibt beim Malen die weiche Position. Klappt für jedes Objekt mit `x` und `y` in einer Liste direkt in `z`.
- `s.ziel` ist die Zielrichtung eines Roboters (Länge 1), `eingaben[s.platz].feuern` sagt, ob geschossen wird.

## Befehle

`npm ci`, dann `npm test` und `npm run bauen`. Das Spiel liegt danach in `dist/index.html`.
