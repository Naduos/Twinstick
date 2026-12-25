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
  4 Sekunden lang 6 Schaden pro Sekunde. Unzerstörbar. Werte oben in `sporen.js`.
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

## Gegner

Elf Arten in `gegner/`, jede in einer eigenen Datei. Alle Werte stehen in `gegner/werte.js`.
Das Biom kommt immer in Level 7 bis 9, die Leben sind darauf abgestimmt. Startet man mit `#biom2` direkt
darin, hat man noch die Waffe vom Anfang, dann wirken die Gegner viel zäher als im echten Run.

| Art | Was sie tut |
| --- | --- |
| Pilzkrieger | schlägt mit der Keule im großen Halbkreis |
| Sporenwerfer | wirft Giftkugeln, die Wolke trifft nur Spieler |
| Pilzschamane | heilt andere, greift nicht an |
| Pilzmutter | setzt alle 4 Sekunden 2 bis 3 Pilzlinge auf einmal ab, höchstens 4 leben gleichzeitig. Sie wartet, bis Platz für 2 ist. Pilzlinge sind sehr schnell, aber schwach, und lassen nichts fallen |
| Teilpilz | zerfällt in zwei Kleine |
| Dornenschleuder | verschießt Dornen im Kreis |
| Rankenpeitscher | zieht Getroffene heran |
| Wurzler | gräbt sich ein, ist dann unverwundbar, und kommt unter dem Spieler hoch |
| Blütenauge | steht still, schwenkt nach einer Warnung einen Strahl fast über den ganzen Bildschirm |
| Leuchtmotte | fliegt über Einrichtung hinweg und schießt |
| Giftschlange | hinterlässt Gift, auch ihr Körper ist verwundbar |

- **Wo:** Pilzwesen kommen überall vor, im `dorf` leben nur sie (`IM_DORF`, `UEBERALL` in `verteilen.js`).
  Mutter und Schamane sind etwa halb so häufig.
- **Lichtungen:** Die meisten sieht man, ein Viertel ist als Pilz oder Pflanze getarnt und erwacht,
  wenn jemand nah kommt oder sie trifft (`art.js`).
- **Ranken-Räume:** Pilze und Pflanzen wachsen aus dem Boden, Tiere springen aus dem Dickicht (`auftritt.js`).
- **Dorf:** Ein Teil steht draußen, der Rest kommt nach und nach aus den Häusern (`haeuser.js`).
- `bild.js` sind Helfer zum Malen, `gift.js` rechnet Wolken und Kugeln.
