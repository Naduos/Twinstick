# boss2: Die Zentrale

Zweiter Boss, ein Computerhirn im Glastank in der Mitte der Sendehalle. Ausprobieren mit `dist/index.html#boss2`, dort bekommt jeder eine mittlere Ausrüstung.

- Der Kampf beginnt, wenn alle Lebenden aus dem Aufzug heraus sind. Dann geht die Tür zu, vorher ist die Zentrale unverwundbar.
- **Zahlen zum Anpassen:** Leben, Schaden, Pausen und Reihenfolge der Angriffe oben in `kampf.js`, Warnzeit und Takt der Bodenmuster in `muster.js`, Leben und Tempo des Störbots in `stoerbot.js`.
- `LEBEN` 12000 ist das Ergebnis simulierter Kämpfe mit Ausrüstung aus sechs Leveln: Ein gewonnener Kampf dauert meist 1,5 bis 2,5 Minuten. Gute Testspieler gewinnen etwa vier von fünf Kämpfen, mittlere knapp die Hälfte.
- **Geschosse:** in Phase 1 etwa 3 pro Sekunde, in Phase 2 etwa 5. Vorher waren es 7 und 11, das war Nadu viel zu viel. Phase 2 soll unter 7 bleiben.
- **Störbot:** kommt bei 50 % und 20 % Leben. Sobald seine Strahlen ankommen, kürzt `verlangsamung.js` vor allen anderen Bereichen die Eingabe zum Fahren: Alle Spieler sind 35 % langsamer (`LANGSAMER`). Das endet, wenn kein Störbot mehr lebt. `WARNUNG` in `muster.js` ist so lang, dass man auch dann noch auf eine sichere Platte kommt.
- Der Spielstand steht in `z.zentrale`, die Felder oben in `kampf.js`. Den Lebensbalken malt der Kern, nicht dieser Bereich.

## Dateien

- `halle.js`: Größe, Wände und Platten der Halle
- `muster.js`: Bodenmuster. Neues Muster dort eintragen und in `PHASEN` in `kampf.js` aufnehmen
- `kampf.js`: Boss, Geschosse, Phasen, Anfang und Ende
- `stoerbot.js`, `verlangsamung.js`
- `bilder/`: `hallenbild.js` (Platten, Monitore, Tür), `zentralenbild.js`, `stoerbotbild.js`
