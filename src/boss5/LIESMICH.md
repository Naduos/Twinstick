# boss5: Der Verpilzte

Erster Boss im Biom von Naduos, ein alter Kampfroboter, den der Pilz übernommen hat. Ausprobieren mit `dist/index.html#boss5`, dort bekommt jeder eine Testausrüstung. **Überraschung:** Einzelheiten nur in diesem Ordner und in `aufgaben/boss5.md`, nicht in `PLAN.md` oder in Titeln von Pull Requests.

- Er liegt als Wrack auf dem Friedhof der Roboter und erwacht, wenn alle Lebenden auf der Lichtung sind. Bis der Kampf beginnt und während der Verwandlung ist er unverwundbar.
- **Phase 1, der Roboter:** Raketen (Kreise am Boden), Rammstoß (rote Bahn, walzt die Wracks nieder, die sonst Deckung geben) und Minen.
- **Phase 2, der Pilz, ab halbem Leben:** Pilzarm (zwei Hiebe im Halbkreis), Pilzfäden (Stacheln aus dem Boden, dazwischen 30 Grad Platz, auch zu zweit) und Giftwolken.
- **Giftwolken** bleiben bis zum Kampfende liegen, höchstens 8, und kosten langsam Leben. Sie liegen nie so dicht, dass kein Weg dazwischen bleibt.
- **Kaum Geschosse:** Fast alles sind Flächen, die vorher rot angezeigt werden. Zwei Schnapper stehen auf ausgelosten Plätzen: fünf gibt es, in der Mitte und in jeder Ecke (`SCHNAPPERPLAETZE` in `arena.js`). Pflanzen und Gift erschweren das Ausweichen, das hat Nadu so gewünscht.
- **Helfer:** erst verpilzte Bots, dann Pilzlinge, allein höchstens 3, zu zweit 5. Sie lassen nur manchmal Heilung fallen.
- **Zahlen zum Anpassen:** alle in `zahlen.js`. `LEBEN` 13320 ist Nadus Wunsch (erst 18500, das war zu viel, dann 11100). In simulierten Kämpfen mit der Testausrüstung dauert ein Sieg allein etwa 1,5 Minuten.
- Die Arena gehört zum Biom `biom2`. Darum laufen Schnapper, Sporenpilze und Boden von dort mit, ohne Import.
- Der Spielstand steht in `z.verpilzter`, die Felder oben in `zustand.js`.

## Dateien

- `arena.js`: Größe, Wände, Wracks und Pflanzen der Lichtung
- `kampf.js`: Boss, Phasen, Anfang und Ende
- `roboter.js`, `pilz.js`: die Angriffe der beiden Phasen. Neuen Angriff dort schreiben und in `PHASEN` in `zahlen.js` aufnehmen
- `helfer.js`, `klang.js`, `testausruestung.js`
- `bilder/`: `teile.js` und `bossbild.js` (Boss), `friedhof.js` (Wracks und Schrott), `angriffe.js`, `helferbild.js`
