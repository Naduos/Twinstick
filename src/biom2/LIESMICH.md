# biom2: Das Biom von Naduos

Achtung, Überraschung: Einzelheiten stehen nur hier und in `aufgaben/biom2.md`.
Direkt hinein: `dist/index.html#biom2`.

## Aufbau einer Map

10 bis 11 Lichtungen, verbunden durch geschwungene Wege. Start und Ausgang sind hohle Riesenbäume.
Eine oder zwei Lichtungen sind riesig, mit Dickichtinseln als Deckung. 2 bis 3 Lichtungen
schließen sich mit Ranken, dort kommen die Gegner in Wellen.

| Raumtyp (`raum.typ`) | Besonderheit |
| --- | --- |
| `lichtung`, `riesig` | Pilze, Pflanzen, ein paar Gefahren |
| `pilzkreis` | Schatzraum, einmal pro Level, möglichst in einer Sackgasse |
| `dorf` | düsteres Aliendorf, 1 bis 2 pro Level, mehr als doppelt so viele Gegner: Pflanzenwall ringsum, Platz mit Schrein, überwucherte Wege, Pilz-, Waben- und Schneckenhäuser |
| `garten` | viele Schnapper |
| `teich` | nicht befahrbar, Schüsse fliegen darüber |
| `ruine`, `absturz` | Mauern und Säulen, Raumschiffwrack |
| `sporenfeld` | viele Sporenpilze, die versetzt ausstoßen |

## Gefahren

- **Sporenpilz** (gelb, nur er ist gelb): alle 8 Sekunden eine Giftwolke, 1 Sekunde Warnung,
  4 Sekunden lang 6 Schaden pro Sekunde. Zerschossen kommt keine mehr. Werte oben in `sporen.js`.
- **Schnapper**: warnt gut eine halbe Sekunde, 15 Schaden, 2 Sekunden Pause, unzerstörbar.
  Werte oben in `schnapper.js`.
- Die Giftwolke trifft Spieler und Gegner, der Schnapper greift nur Spieler an und zeigt vorher eine rote Fläche. Explodierende Pilze gibt es auf Wunsch von Nadu nicht.

## Dateien

- `map.js` baut die Map aus `plan.js` (Grundriss), `gelaende.js` (Dickicht) und `einrichten.js` (Raumtypen).
- `dorf.js` baut das Dorf, `dorfbilder.js` malt es.
- `dinge.js` Größe und Haltbarkeit, `bilder.js` und `pflanzen.js` Bilder der Einrichtung, `formteile.js` Helfer dafür.
- Was wo wächst, steht in `PFLANZEN` in `einrichten.js`. Dazu gehört jeweils ein eigener Boden, `FLECKEN` in `boden.js`.
- `boden.js` Boden, Dickicht, Wasser und der Blick durch das Loch.
- `uebergang.js` Baum und Ranken, `luft.js` Sporen und Glühwürmchen (nur Deko), `klang.js` Geräusche.

## Für die nächsten Pakete

Eigene Gegner (6.6) mit `biom: 'biom2'` anmelden, siehe "Eigene Gegner eines Bioms" in
`src/kern/LIESMICH.md`. Bis dahin kämpfen hier die Gegner der Basis. Im `dorf` sollen Pilzgegner
leben: `welt.gegnerplaetze[].raum` nennt die Nummer des Raums. Wie Gegner erscheinen und welche
Arten es gibt, vorher Nadu fragen.
