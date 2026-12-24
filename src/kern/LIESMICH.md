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

- `bewegeKreis(z, objekt, dx, dy)` bewegt etwas und lässt es an Wänden gleiten.
- `bild.pos(objekt)` gibt beim Malen die weiche Position. Klappt für jedes Objekt mit `x` und `y` in einer Liste direkt in `z`.
- `s.ziel` ist die Zielrichtung eines Roboters (Länge 1), `eingaben[s.platz].feuern` sagt, ob geschossen wird.

## Schaden und Geschosse

- `neuerGegner(z, { art, x, y, radius, leben })` aus `schaden.js` stellt einen Gegner in `z.gegner`. Jeder Bereich steuert und malt nur seine eigenen `art`-Namen. Tote Gegner verschwinden von selbst.
- `schiesse(z, {...})` aus `geschosse.js` feuert ein Geschoss ab. Wände und der Bildschirmrand stoppen es. `reichweite` ist freiwillig, `durchWaende: true` ist für Modifier. Schüsse von außerhalb des Bildschirms verschwinden sofort.
- `verletze(z, ziel, menge, von)` aus `schaden.js` zieht Leben ab, auch bei Nahkampf und Explosionen. Spieler sind danach 0,5 Sekunden geschützt.
- `von` ist immer eine `id`, nie das Objekt selbst, sonst ist der Spielstand kein sauberes JSON.
- Ein toter Spieler bleibt mit `tot: true` in `z.spieler`. Die Kamera folgt dann dem Lebenden.
- Laufen alle Lebenden in eine ähnliche Richtung, schwenkt `z.kamera` dorthin voraus. Die Werte dafür stehen in `kamera.js`.

| Ereignis | Daten | Wann |
|---|---|---|
| `neueWelt` | keine | neue Map steht, auch beim Spielstart. Hier Gegner aufstellen |
| `spielerDabei` | `spieler` | jemand spielt neu mit |
| `getroffen` | `ziel, menge, von` | ein Treffer hat gezählt |
| `gestorben` | `ziel, von` | Leben ist auf 0 |
| `geschossAnWand` | `geschoss` | eine Wand oder Einrichtung hat ein Geschoss gestoppt |
| `einrichtungZerstoert` | `ding, von` | Einrichtung ist kaputt, Explosives erst beim Knall |

## Einrichtung

`welt.einrichtung` ist eine Liste fester Dinge. Alle Felder stehen oben in `src/kern/einrichtung.js`. Beispiel: `{ art: 'fass', x, y, radius: 21, hoch: true, haelt: 'leicht', explosiv: EXPLOSIVFASS }`.

- Einrichtung zählt Schüsse, nicht Schaden: `leicht` hält 2 aus, `mittel` 5, `schwer` 10, ohne `haelt` ist sie unzerstörbar. Starke Waffen zählen mit `schiesse(z, { zaehltAls: 5, ... })` als mehrere Schüsse.
- Nur Schüsse der Spieler und Explosionen beschädigen sie. Über Dinge ohne `hoch` fliegen Schüsse hinweg, sie gehen nur durch Explosionen kaputt.
- Explosives blinkt eine halbe Sekunde und zündet dann auch die Nachbarn.
- `explosionsschaden(z, { x, y, radius, schaden, von })` ist der Schaden jeder Explosion, auch an Einrichtung. Gemalt wird sie mit `maleExplosion`.
- `inWand(z, ...)` prüft nur Wände, `imWeg(z, ...)` auch Einrichtung, `haeltSchuss(z, ...)` nur hohe Einrichtung. `bewegeKreis` beachtet alles von selbst.
- `z.einrichtung` ist nach jeder Zerstörung ein neues Array. Wer sich Wege merkt, kann daran sehen, dass sich etwas geändert hat.
- `einrichtungsbild(art, { b, h, teile, licht })` aus `einrichtungsbild.js` meldet das Bild an. Risse, Aufblitzen, Blinken und Trümmer entstehen daraus von selbst.

## Start und Niederlage

`z.phase` sagt, was gerade ist, Genaueres steht in `lauf.js`:

- `'start'`: Startbildschirm, es läuft noch nichts.
- `'laeuft'`: mitten im Run. Niemand kann einsteigen.
- `'verloren'`: alle sind tot. Kein `schritt` läuft mehr, `z.schritt` bleibt stehen und `z.still` zählt weiter. A oder Leertaste baut danach alles neu auf, mit neuer Map. Alle `start` und `neuerSpieler` laufen dann noch einmal.
- `'offen'`: nur für Tests. `neuesSpiel(1)` hat keinen Startbildschirm, jeder kann jederzeit dazukommen, und es gibt keine Niederlage.

## Map

`setzeWelt(z, welt)` gilt ab dem nächsten Schritt, auch aus `start(z)` heraus. In `start(z)` ist `z.welt` noch leer.
Mit `startplaetze` bekommt jeder Spieler einen eigenen Platz, zum Beispiel in verschiedenen Zellen.
Das Format mit `ausgang`, `gegnerplaetze`, `startplaetze` und `einrichtung` steht oben in `src/kern/welt.js`.

Wände sind Rechtecke `{x, y, b, h}` oder schräg. Für schräge und runde Wände gibt es `src/kern/formen.js`:

- `eckwand([{x, y}, ...])` baut eine Wand mit beliebigen Ecken, ohne Einbuchtung. Sie kommt genauso in `welt.waende` und hat zusätzlich `ecken`.
- `ellipse(mx, my, rx, ry, proViertel)` gibt Punkte auf einem Kreis oder einer Ellipse. Für runde Räume zwei Ringe nehmen und je zwei Nachbarpunkte zu einer `eckwand` verbinden, Beispiel in `testhilfe.js`.

Roboter gleiten an allen Wänden entlang. Wird es zwischen zwei Wänden zu eng, bleiben sie stehen.

## Grafik

Alles ist Pixelgrafik in 2D. Ein Bildpunkt ist `PIXEL` groß, das sind 480 x 270 auf dem Bildschirm. Bilder entstehen im Code, es gibt keine Bilddateien.

- `pixel/farben.js`: alle erlaubten Farben. Jede Reihe hat 6 Stufen von dunkel nach hell.
- `pixel/figur.js`: Eine Figur besteht aus flachen Teilen (Kasten, Kreis, Ring, Linie, Vieleck). Licht und Umriss kommen automatisch dazu. Alle Felder stehen oben in der Datei.
- `pixel/bilder.js`: `gedreht(name, groesse, richtung, teile)` für alles, was sich dreht, `figur(name, b, h, teile)` für alles andere. Danach `maleFigur(ctx, bild, x, y, schatten)`. `maleSchein(...)` ist ein Lichtschein.
- Der `name` muss für jedes Aussehen anders sein, zum Beispiel mit Stärke und Zustand darin. Unter dem Namen wird das fertige Bild gemerkt.
- `pixel/schrift.js`: `maleText(ctx, text, x, y, reihe, gross)` für Schrift, die Mitte liegt bei (x, y).
- `LEBENSREIHE` in `farben.js`: Rot über Gelb bis Grün für Lebensbalken.
- `pixel/explosion.js`: `maleExplosion(ctx, x, y, radius, alter)` und `maleWarnkreis(ctx, x, y, radius)`.
- Boden, Wände und Wandlampen malt der Kern selbst nach `welt.waende`. Dafür muss `level` nichts tun.

## Testen

`dist/index.html#test` stellt Zielpuppen und Einrichtung auf. Die rote schießt. Die Kisten halten von links nach rechts 2, 5, 10 Schüsse und unendlich viele aus. Der Raum hat runde und schräge Wände zum Ausprobieren.

## Befehle

`npm ci`, dann `npm test` und `npm run bauen`. Das Spiel liegt danach in `dist/index.html`.
