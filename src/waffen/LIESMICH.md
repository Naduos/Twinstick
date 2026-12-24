# waffen: Standardwaffe und Erweiterungen

- `standardwaffe.js` meldet die Waffe an. Sie steckt als Gegenstand in `s.slots.standardwaffe` und hat 3 Plätze (`plaetze`). Was sie gerade tut, steht in `s.feuer`.
- Alle Werte kommen aus `werteVon(...)`. Ein neuer Wert muss auch bei der Waffe stehen, sonst wirkt eine Erweiterung nicht darauf.
- Jede Erweiterung hat eine eigene Datei in `erweiterungen/`, dazu eine Zeile in `erweiterungen/index.js`. `platine([...])` macht das Bild.
- `schussbild.js`: Aussehen der Schüsse, je nach eingebauten Erweiterungen.

| Erweiterung | Keyword | häufig | selten | meisterlich | legendär |
|---|---|---|---|---|---|
| Mehr Schaden | Schaden | +40 % | +50 % | +60 % | +70 % |
| Schnellfeuer | Cooldown | +40 % | +50 % | +60 % | +70 % |
| Weitschuss | Reichweite | +40 % | +50 % | +60 % | +70 % |
| Doppelschuss, zusammen mehr Schaden | Projektil | +50 % | +63 % | +75 % | +88 % |
| Durchschlag, Gegner | Projektil | 1 | 2 | 3 | 4 |
| Brennen, pro Sekunde, 3 Sekunden lang | Projektil | 5 | 6,25 | 7,5 | 8,75 |
| Zielsucher, `verfolgen` | Projektil | 2 | 2,5 | 3 | 3,5 |

Ausprobieren: `dist/index.html#waffen`. L1 (Q) wählt die Erweiterung, A (F) die Seltenheit, R1 (E) baut ein. Ist die Waffe voll, leert R1 sie wieder.
