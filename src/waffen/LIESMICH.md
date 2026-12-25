# waffen: Standardwaffe, Tools und Erweiterungen

- `standardwaffe.js` meldet die Waffe an. Sie steckt als Gegenstand in `s.slots.standardwaffe` und hat in Abschnitt 1 3 Plätze (`plaetze`), mit jedem neuen Abschnitt einen mehr. Was sie gerade tut, steht in `s.feuer`.
- Alle Werte kommen aus `werteVon(...)`. Ein neuer Wert muss auch bei der Waffe stehen, sonst wirkt eine Erweiterung nicht darauf.
- Die Waffe schießt automatisch weiter, solange `feuern` in der Eingabe an ist: rechter Stick ausgelenkt oder linke Maustaste gehalten. Sonst schießt sie nicht.
- Alle Waffen schießen bis zum Bildschirmrand, eine Reichweite als Wert gibt es nicht.
- Die Waffe zielt von sich aus leicht mit (`verfolgen: 2`), so stark wie ein häufiger Zielsucher. Eingebaute Zielsucher werden dazu addiert. Für Tools gilt das nicht.
- Jede Erweiterung hat eine eigene Datei in `erweiterungen/`, dazu eine Zeile in `erweiterungen/index.js`. `platine([...])` macht das Bild.
- `schussbild.js`: Aussehen der Schüsse, je nach eingebauten Erweiterungen.

| Erweiterung | Keyword | häufig | selten | meisterlich | legendär |
|---|---|---|---|---|---|
| Mehr Schaden | Schaden | +40 % | +50 % | +60 % | +70 % |
| Schnellfeuer | Cooldown | +40 % | +50 % | +60 % | +70 % |
| Doppelschuss, zusammen mehr Schaden | Projektil | +50 % | +63 % | +75 % | +88 % |
| Durchschlag, Gegner | Projektil | 1 | 2 | 3 | 4 |
| Brennen, pro Sekunde, 3 Sekunden lang | Schaden | 5 | 10 | 15 | 20 |
| Zielsucher, `verfolgen` | Projektil | 2 | 2,5 | 3 | 3,5 |
| Streuschuss, Schüsse als Fächer (Breite in Grad) | Projektil | 3 (32) | 5 (40) | 7 (48) | 9 (56) |
| Sniper, Schaden (immer 70 % weniger Schüsse) | Projektil | 4-fach | 5-fach | 6-fach | 7-fach |
| Sniper, `verfolgen` | Projektil | 2 | 2,1 | 2,2 | 2,3 |
| Splitter, beim Treffer, je 30 % Schaden | Projektil | 2 | 3 | 4 | 5 |
| Kettenblitz, Sprünge, je 40 % Schaden | Schaden | 1 | 2 | 3 | 4 |
| Frost, 2 Sekunden lang langsamer | Schaden | 20 % | 25 % | 30 % | 35 % |
| Strahl, Schaden und Fläche | Projektil | -30 % | -22 % | -13 % | -5 % |
| Größe: Kreis von Explosionen, Breite des Strahls | Fläche | +30 % | +38 % | +45 % | +53 % |
| Langzeit: Dauer des Schilds | Dauer | +40 % | +50 % | +60 % | +70 % |
| Verstärkung: Panzerung, Reparatur, Schild | Leben | +40 % | +50 % | +60 % | +70 % |

- **Streuschuss** (`faecher.js`): Trifft ein Fächer denselben Gegner mehrmals, macht der erste Treffer vollen Schaden, jeder weitere 25 %, auch bei Explosionen. Mit Doppelschuss kommt der ganze Fächer zweimal, jeder zählt für sich. Von selbst zielt nur der mittlere Schuss leicht mit, mit eingebautem Zielsucher oder Sniper lenken alle.
- **Brennen** stapelt: Jeder Treffer legt einen eigenen Stapel auf, der einzeln abläuft, auch Splitter und Blitz. Trifft ein Fächer denselben Gegner mehrmals, ist der erste Stapel voll, jeder weitere 25 %. Mehrere in einer Waffe zählen zusammen. Was den Schaden erhöht, erhöht auch das Feuer: Mehr Schaden, Sniper und mehrere Strahlen. Ein einzelner Strahl macht es nicht schwächer. Eine neue Erweiterung mit mehr `schaden` braucht denselben Anteil bei `feuerkraft`.
- **Sniper**: höchstens einer pro Waffe oder Tool (`einzeln`). Die Bremse gilt zuletzt (`mal`): Schnellfeuer wirkt nur auf die schon gebremste Schussrate. Bei Tools verlängert sie die Ladezeit, Rakete 4 auf 13,3 s. Pro Sekunde macht er allein 20, 50, 80 oder 110 % mehr Schaden. Er zielt wie ein Zielsucher mit und wird mit Zielsuchern zusammengezählt.
- **Splitter und Kettenblitz** (`treffer.js`): Bei Raketen und Granaten fliegen die Splitter rundum, und der Blitz springt auf Gegner, die die Explosion nicht getroffen hat.
- **Strahl** (`faecher.js`, `strahlbild.js`): Aus jedem Schuss wird ein Strahl, der sofort alle Gegner bis zur Wand trifft. Einrichtung stoppt ihn, Durchschlag lässt ihn durch 1 bis 4 Dinge gehen.
  - Raketen- und Granatwerfer: Jeder getroffene Gegner löst eine Explosion aus, dazu eine am Ende. Die erste trifft einen Gegner voll, jede weitere mit 25 %. Der Granatwerfer schießt sofort beim Drücken, ohne Zielkreis.
  - Doppelschuss macht zwei Strahlen kurz nacheinander auf derselben Linie, Streuschuss einen Fächer. Zielsucher biegt ihn. Splitter, Kettenblitz, Brennen und Frost wirken an jedem Getroffenen.
  - Mehrere Strahlen: Es zählt der Abzug des seltensten, jeder weitere gibt 30 % mehr Schaden und Breite. Die Explosionen werden davon nicht größer.
  - Er gibt der Waffe das Keyword Fläche dazu. Wird er ausgebaut, bleibt Größe in der Standardwaffe stecken, wirkt aber erst mit einem neuen Strahl.
- **Kettenblitz, Frost und Brennen** haben das Keyword Schaden und wirken immer, wenn der Gegenstand, in dem sie stecken, Schaden macht. Folgeschaden (Feuer, Blitze, Splitter) startet keine neuen Blitze.
- **Frost** bremst nur das Fahren, nicht die Geschosse der Gegner, und wirkt nicht auf Bosse. Mehrere zählen zusammen, höchstens 70 %.
- **Größe** wirkt auf alles mit dem Keyword `flaeche`. Eine neue Waffe mit Fläche braucht das Keyword, und ihr Wert muss in `groesse.js` unter `mehr` stehen.

## Neue Waffe oder neues Tool mit Schaden

Damit Kettenblitz, Frost und Brennen wirken:

1. `...SCHADEN` aus `treffer.js` in `werte` aufnehmen.
2. Mit Geschoss oder Explosion: `...trefferWerte(w)` mitgeben, den Rest macht der Kern. Ohne Geschoss: jeden Getroffenen mit `triffGegner(...)` treffen, siehe `tools/sprint.js`.

`tests/tools.test.mjs` prüft, dass alles mit dem Keyword Schaden die Werte hat.

## Neue Waffe oder neues Tool mit Projektil

Damit alle Erweiterungen wirken, auch der Strahl:

1. `...SCHADEN` und `...PROJEKTIL` aus `treffer.js` in `werte` aufnehmen, bei Bedarf mit eigener `strahlbreite` (halbe Breite in Pixeln).
2. Immer mit `schiesseFaecher(...)` schießen, nie direkt mit `schiesse(...)`. Mit eingebautem Strahl werden daraus von selbst Strahlen.
3. Fliegt das Geschoss nicht geradeaus, bei `w.strahl` mit `geradeaus(...)` schießen, siehe `tools/granatwerfer.js`.
4. Ein eigenes Aussehen für den Strahl kommt in `strahlbild.js` unter dem Namen des Geschossbilds dazu. Ohne sieht er aus wie der von der Standardwaffe.

`tests/strahl.test.mjs` prüft das für alles, was das Keyword Projektil hat.

## Tools

Jedes Tool hat eine eigene Datei in `tools/`, dazu eine Zeile in `tools/index.js`. Werte auf Stufe häufig, die Seltenheit erhöht nur die fett gedruckten.

| Tool | Keywords | Wirkung | Cooldown |
|---|---|---|---|
| Raketenwerfer | Projektil, Schaden, Cooldown, Explosion, Fläche | **60 Schaden**, Kreis 104, fliegt bis zum Bildschirmrand | 4 s |
| Granatwerfer | Projektil, Schaden, Cooldown, Explosion, Fläche | **45 Schaden**, Kreis 156, bis zum Bildschirmrand. Halten schiebt den Zielkreis vor, Loslassen wirft | 5 s |
| Schildgenerator | Cooldown, Dauer, Leben | **Schild 35** für 5 s, auch für den Mitspieler bis 320 Abstand | 12 s |
| Sprint | Schaden, Cooldown | 208 weit in Fahrtrichtung, unverwundbar, **25 Schaden** beim Rammen. Jeder Gerammte startet einen eigenen Kettenblitz | 4 s |
| Schockwelle | Schaden, Cooldown, Fläche | Ring bis 160 Abstand, läuft in 0,4 s nach außen und trifft jeden einmal, **40 Schaden**. Bleibt am Startort. Wände und Einrichtung wie bei einer Explosion, ein Kettenblitz pro Welle | 6 s |
| Panzerung | Leben | **+50 maximale Leben**, heilt beim Einbauen um so viel | |
| Reparatur | Leben | nach je 5 getöteten Gegnern **20 Leben** | |

- Schulter-Tools lösen pro Drücken einmal aus und melden sich mit `schultertool(...)` aus `tools/schulter.js` an. Schaden von Rakete und Granate steckt ganz in der Explosion.
- Der Cooldown heißt `schussrate`, also Benutzungen pro Sekunde, damit Schnellfeuer darauf wirkt.

### Für die Anzeige: was im Gegenstand steht

| Feld | Bedeutung |
|---|---|
| `g.bereitAb` | ab diesem `z.schritt` ist das Schulter-Tool wieder bereit. Fehlt es, war es noch nie benutzt und ist bereit |
| `g.benutztAm` | Schritt, in dem es zuletzt benutzt wurde |
| `g.gezaehlt` | Reparatur: getötete Gegner seit der letzten Heilung, fehlt am Anfang. Voll bei `werteVon(g).gegner` |

Restzeit in Schritten: `Math.max(0, (g.bereitAb ?? 0) - z.schritt)`. Ganze Ladezeit: `g.bereitAb - g.benutztAm`. 60 Schritte sind eine Sekunde.

## Ausprobieren

`dist/index.html#tools`: L1 (Q) und R1 (E) benutzen die Tools, A (F) wechselt die Ausrüstung, Start (Enter) steckt reihum eine Erweiterung hinein, am Ende ist alles legendär.

`dist/index.html#waffen`: L1 (Q) wählt die Erweiterung, A (F) die Seltenheit, R1 (E) baut ein. Ist die Waffe voll, leert R1 sie wieder.
