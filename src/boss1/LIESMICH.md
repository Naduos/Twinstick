# boss1: Der Kerkermeister

Erster Boss, ein schwerer Bot mit Laserkanone auf dem Rücken, umflogen von Wachdrohnen. Ausprobieren mit `dist/index.html#boss1`, dort bekommt jeder eine mittlere Ausrüstung.

- Der Kampf beginnt, wenn alle Lebenden aus dem Aufzug heraus sind. Dann geht die Tür zu, und er springt von oben herein.
- **Zahlen zum Anpassen:** alle in `zahlen.js`.
- `LEBEN` 6000 ist das Ergebnis simulierter Kämpfe mit der mittleren Ausrüstung aus `testausruestung.js`: allein etwa 2 Minuten, zu zweit etwa 1,5. Ganz ohne Ausrüstung dauert es allein etwa 6 Minuten.
- **Heilung:** Die Drohnen heilen einen Anteil des Schadens, den er gerade abbekommt. Damit ist sie mit jeder Ausrüstung gleich wichtig. Wer die Drohnen nur nebenbei trifft, verschenkt so etwa ein Drittel der Boss-Leben, zu zweit ein Viertel. Wer gezielt auf die heilenden schießt, etwa halb so viel. Schießt niemand eine Drohne ab, geht deutlich mehr verloren. `zusammen` begrenzt alle Drohnen gemeinsam und muss unter 1 bleiben, sonst ist er nicht mehr zu besiegen.
- **Drohnenlaser:** Die Drohnen feuern keine Geschosse, nur schmale Laser. Sie rechnen mit `folge` und `verbrenne` aus `laser.js` wie der Boss, die Zahlen stehen in `DROHNENLASER`. Trümmer zerbrechen nur am Laser des Bosses.
- **Ausweichen:** Die Laserbahn steht 0,35 Sekunden fest (`fest`), der Umriss erscheint 0,5 Sekunden vor der Landung (`luft`). Stehen bleiben und erst dann reagieren reicht beim Laser kaum, quer zur Bahn fahren schon.
- **Drehen:** Im Stehen dreht sich nur die Kanone, der Körper nie. Er richtet sich in der Luft neu aus.
- In der Luft liegen er und seine Drohnen weit weg bei `FORT`, damit nichts sie trifft und nichts auf sie zielt.
- Der letzte Treffer lässt ihm ein Leben: Erst springt er an die obere Wand, dann stirbt er mit dem großen Knall. Das Loch ist der Ausgang (`arena.loch`, siehe `src/level/LIESMICH.md`). Dahinter sieht man das nächste Biom (`ausblick`), kommt wieder die Basis, einen dunklen Gang.
- Der Spielstand steht in `z.kerkermeister`, die Felder oben in `zustand.js`. Den Lebensbalken malt der Kern.

## Dateien

- `hangar.js`: Maße, Wände, Rolltore, Loch und Bildausschnitte
- `kampf.js`: Ablauf, Anfang und Ende
- `laser.js`, `sprung.js`, `truemmer.js`, `drohnen.js`: je ein Angriff
- `testausruestung.js`: Ausrüstung für `#boss1`
- `bilder/`: `hangarbild.js`, `bossbild.js` (Körper und Kanone getrennt), `drohnenbild.js`, `laserbild.js`, `truemmerbild.js`
