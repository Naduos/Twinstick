# boss2: Die Zentrale

Zweiter Boss, ein Computerhirn im Glastank in der Mitte der Sendehalle. Ausprobieren mit `dist/index.html#boss2`, dort bekommt jeder eine mittlere Ausrüstung.

- Der Kampf beginnt, wenn alle Lebenden aus dem Aufzug heraus sind. Dann geht die Tür zu, vorher ist die Zentrale unverwundbar.
- **Zahlen zum Anpassen:** Leben, Schaden, Pausen und Reihenfolge der Angriffe oben in `kampf.js`, Warnzeit und Takt der Bodenmuster in `muster.js`, Leben und Tempo des Störbots in `stoerbot.js`.
- `LEBEN` 12000 ist das Ergebnis simulierter Kämpfe mit Ausrüstung aus sechs Leveln: Ein gewonnener Kampf dauert meist 1,5 bis 2,5 Minuten. Gute Testspieler gewinnen zwei von drei Kämpfen, mittlere einen von vier.
- **Störbot:** kommt bei 50 % und 20 % Leben. Sobald seine Strahlen ankommen, tauscht `steuerung.js` vor allen anderen Bereichen die Eingaben: Fahren und Zielen in die Gegenrichtung, L1 und R1 vertauscht. Das endet, wenn kein Störbot mehr lebt.
- Der Spielstand steht in `z.zentrale`, die Felder oben in `kampf.js`. Den Lebensbalken malt der Kern, nicht dieser Bereich.

## Dateien

- `halle.js`: Größe, Wände und Platten der Halle
- `muster.js`: Bodenmuster. Neues Muster dort eintragen und in `PHASEN` in `kampf.js` aufnehmen
- `kampf.js`: Boss, Geschosse, Phasen, Anfang und Ende
- `stoerbot.js`, `steuerung.js`
- `bilder/`: `hallenbild.js` (Platten, Monitore, Tür), `zentralenbild.js`, `stoerbotbild.js`
