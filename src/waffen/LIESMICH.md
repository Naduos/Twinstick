# waffen: Standardwaffe, Tools und Erweiterungen

- `standardwaffe.js` meldet die Waffe an. Sie steckt als Gegenstand in `s.slots.standardwaffe` und hat in Abschnitt 1 3 Plätze (`plaetze`), nach jedem besiegten Boss sofort einen mehr (höchstens 5, vor dem Endboss kommt keiner mehr dazu). Was sie gerade tut, steht in `s.feuer`.
- Alle Werte kommen aus `werteVon(...)`. Ein neuer Wert muss auch bei der Waffe stehen, sonst wirkt eine Erweiterung nicht darauf.
- Die Waffe schießt automatisch weiter, solange `feuern` in der Eingabe an ist: rechter Stick ausgelenkt oder linke Maustaste gehalten. Sonst schießt sie nicht.
- Alle Waffen schießen bis zum Bildschirmrand, eine Reichweite als Wert gibt es nicht.
- Die Waffe zielt von sich aus leicht mit (`verfolgen: 2`), so stark wie ein häufiger Zielsucher. Eingebaute Zielsucher werden dazu addiert. Für Tools gilt das nicht.
- Die Drohne (Karte in `ablauf`) schießt mit derselben Waffe, aber halbem `schaden` und halber `schussrate`. Alles andere rechnet sich daraus, neue Erweiterungen wirken also von selbst auch auf sie. Die Karte schreibt `s.drohne`, `feuereDrohne` schießt, der Stand steht in `s.drohnenfeuer`.
- Jede Erweiterung hat eine eigene Datei in `erweiterungen/`, dazu eine Zeile in `erweiterungen/index.js`. `platine([...])` macht das Bild.
- `schussbild.js`: Aussehen der Schüsse, je nach eingebauten Erweiterungen.

| Erweiterung | Keyword | häufig | selten | meisterlich | legendär |
|---|---|---|---|---|---|
| Mehr Schaden | Schaden | +40 % | +50 % | +60 % | +70 % |
| Schnellfeuer | Cooldown | +40 % | +50 % | +60 % | +70 % |
| Doppelschuss, zusammen mehr Schaden | Projektil | +50 % | +63 % | +75 % | +88 % |
| Durchschlag, Gegner | Projektil | 1 | 2 | 3 | 4 |
| Brennen, Anteil vom Schaden des Treffers, auf 3 Sekunden verteilt | Schaden | 60 % | 75 % | 90 % | 105 % |
| Zielsucher, `verfolgen` | Projektil | 2 | 2,5 | 3 | 3,5 |
| Streuschuss, Schüsse als Fächer (Breite in Grad) | Projektil | 3 (32) | 5 (40) | 7 (48) | 9 (56) |
| Sniper, Schaden (immer 70 % weniger Schüsse) | Projektil | 4-fach | 5-fach | 6-fach | 7-fach |
| Sniper, `verfolgen` | Projektil | 2 | 2,1 | 2,2 | 2,3 |
| Streuschuss, jeder Schuss schwächer | Projektil | -10 % | -15 % | -20 % | -25 % |
| Splitter, beim Treffer, je 40 % Schaden | Projektil | 2 | 3 | 4 | 5 |
| Kettenblitz, Sprünge, je 40 % Schaden | Schaden | 1 | 2 | 3 | 4 |
| Frost, 2 Sekunden lang langsamer | Schaden | 20 % | 25 % | 30 % | 35 % |
| Strahl, Schaden und Fläche | Projektil | -30 % | -22 % | -13 % | -5 % |
| Größe: Kreis von Explosionen, Breite des Strahls | Fläche | +30 % | +38 % | +45 % | +53 % |
| Langzeit: Dauer von Schild und Flamme | Dauer | +40 % | +50 % | +60 % | +70 % |
| Verstärkung: Panzerung, Reparatur, Schild | Leben | +40 % | +50 % | +60 % | +70 % |
| Ladung, zusätzliche Ladungen für Schulter-Tools | Cooldown | 1 | 2 | 3 | 4 |
| Ladung, angesparte Schüsse der Standardwaffe | Cooldown | 2 | 4 | 6 | 8 |
| Gedränge, mehr Schaden pro weiterem Getroffenen | Fläche | 15 % | 19 % | 23 % | 26 % |
| Explosiv, Explosion mit Kreis 80, Schaden | Projektil | 18 % | 23 % | 28 % | 33 % |
| Nachbeben, Schaden | Explosion | 40 % | 50 % | 60 % | 70 % |
| Streubombe, kleine Bomben, je 25 % Schaden | Explosion | 3 | 4 | 5 | 6 |
| Implosion, Teil des Wegs zur Mitte | Explosion | 40 % | 50 % | 60 % | 70 % |
| Nachladen, Sekunden pro besiegtem Gegner | Dauer | 1 | 1,25 | 1,5 | 1,75 |
| Notfall: Schild und Reparatur | Leben | +80 % | +100 % | +120 % | +140 % |
| Notfall: Panzerung, weniger Schaden | Leben | 25 % | 31 % | 38 % | 44 % |
| Teilen, Anteil für den Mitspieler | Leben | 15 % | 25 % | 35 % | 45 % |

- **Streuschuss** (`faecher.js`): Trifft ein Fächer denselben Gegner mehrmals, macht der erste Treffer vollen Schaden, jeder weitere 25 %, auch bei Explosionen. Jeder Schuss ist schwächer, bei mehreren Streuschüssen zählt nur der Abzug des seltensten. Mit Doppelschuss kommt der ganze Fächer zweimal, jeder zählt für sich. Von selbst zielt nur der mittlere Schuss leicht mit, mit eingebautem Zielsucher oder Sniper lenken alle.
- **Brennen** stapelt: Jeder Treffer legt einen eigenen Stapel auf, der einzeln abläuft, auch Splitter und Blitz. Trifft ein Fächer denselben Gegner mehrmals, ist der erste Stapel voll, jeder weitere 25 %. Mehrere in einer Waffe zählen zusammen. Das Feuer richtet sich immer nach dem Schaden des Treffers, der es gelegt hat. Was den Schaden ändert, ändert also von selbst auch das Feuer, und Splitter, Blitze, Nachbeben und kleine Bomben zünden nur mit ihrem eigenen kleineren Schaden an.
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
- **Ladung**: Ladungen eines Tools laden nacheinander, jede braucht den ganzen Cooldown (`kern/ladungen.js`). Die Standardwaffe spart in Feuerpausen im normalen Schusstakt an und feuert Angespartes dreimal so schnell ab. Punkte an den Schulterfeldern zeigen beides.
- **Gedränge**: ohne Grenze, erhöht auch das Feuer. Jede Explosion und jeder Strahl zählt für sich, die Schockwelle zählt beim Auslösen alle im Kreis.
- **Explosiv**: gibt die Keywords Explosion und Fläche. Es knallt bei Gegnern, Einrichtung und Wänden und zerstört Einrichtung im Kreis. Raketen und Granaten explodieren damit zweimal zugleich. Wird es ausgebaut, bleiben Nachbeben, Streubombe, Implosion und Gedränge stecken, wirken aber nicht.
- **Nachbeben**: 0,5 s nach dem Knall, mehrere kommen nacheinander im Abstand von 0,5 s, jedes mit seiner Stärke.
- **Streubombe**: Die Bomben landen gleichmäßig rundum am Rand der Explosion, ihr Kreis ist halb so groß.
- **Implosion**: Zähe Gegner werden halb so weit gezogen, Bosse gar nicht, Angriffe laufen weiter. Mehrere addieren sich, höchstens bis zur Mitte.
- Nachbeben und kleine Bomben ziehen auch, kleine Bomben beben auch nach. Beide geben Feuer und Frost weiter, lösen aber keine Splitter, Blitze oder neuen Bomben aus.
- Bei Streuschuss und Strahl gilt auch für Explosionen, Beben und Bomben: Am selben Gegner zählt die erste voll, jede weitere 25 %.
- **Nachladen**: verlängert beide Schilde ohne Grenze, den Flammenwerfer höchstens auf das Doppelte, Gegner beider Spieler zählen. Voller wird der Schild nicht. Kleine Gegner mit `anteil` zählen entsprechend weniger, Selbstsprengung zählt nicht.
- **Notfall** (`tools/leben.js`): unter 35 % Leben, jeder Empfänger für sich. In die Panzerung passt nur einer (`einzeln: ['panzerung']`), in Schild und Reparatur mehrere. Mit Teilen kommt der Anteil vom Notfall des Mitspielers dazu.
- **Teilen**: Der Träger behält alles. Bei Panzerung und Reparatur egal wie weit weg, der Schild des Mitspielers wird stärker und reicht weiter nur bis 320. Allein gespielt kommt Teilen nicht als Fund vor.

## Einzigartige Gegenstände

Es gibt sie nur in der Stufe Einzigartig, jeden höchstens einmal pro Run. Was `einzigartig`, `kurz` und die anderen Felder bedeuten, steht in `kern/gegenstaende.js`.

| Gegenstand | Keywords | Wirkung |
|---|---|---|
| Zeitstopp, Schulter | Cooldown, Dauer | Alles steht 3 s, auch Bosse, nur die Spieler nicht. Alle 25 s, lädt erst danach |
| Tankmode, Schulter | Cooldown | Umbau zum Panzer in 0,4 s, zurück genauso schnell, danach 5 s Cooldown. Als Panzer halb so schnell, dafür 50 % mehr Feuerrate und 25 % mehr Schaden, auch für das andere Schulter-Tool |
| Infuser, Rücken | keine, auch keine Plätze | Je weniger Leben, desto schneller und stärker, ab 20 % Leben 30 % mehr Tempo und 75 % mehr Schaden |
| Spiegeln, Erweiterung | Projektil | Alles fliegt auch nach hinten, mit 60 % Schaden |
| Standardisierung, Erweiterung | Cooldown und Schaden, nur Schulter | Ladezeit ein Drittel kürzer, löst beim Zielen von selbst aus, die Taste macht nichts |
| Kernschmelze, Erweiterung | Explosion, gibt Dauer | Statt der Explosion eine Fläche: 3 s, zusammen doppelter Schaden |

- **Zeitstopp** (`tools/zeitstopp.js`, `tools/imzeitstopp.js`): Schüsse hängen in der Luft. Treffer ohne Geschoss (Sprint, Flamme) stehen in `s.nachher` und zählen danach auf einmal, die Ringe von Schockwelle und Störimpuls laufen erst dann los. Ein neues Tool ohne Geschoss trifft darum mit `triff(...)` aus `imzeitstopp.js`, und seine Zeitpunkte gehören in `rueckeAllesVor(...)`. Nachladen: Wer in den 3 s danach besiegt wird, verkürzt die Ladezeit, höchstens auf die Hälfte. Mit Ladung geht der nächste erst nach 3 s normaler Zeit.
- **Tankmode** (`tools/tankmode.js`): Die Standardwaffe läuft bei jedem Zielen 0,6 s an. Sprint geht im Tankmode nicht, und der Speed-Boost zählt nur halb, die Drohne wird nicht stärker. Werte eines Schulter-Tools immer mit `mitTank(s, werteVon(g))` holen. Beim Umbau lösen nur Tools ohne Schaden aus.
- **Infuser** (`tools/infuser.js`, `tools/dampf.js`): Der Bonus steigt gleichmäßig von vollem Leben bis 20 %. Er zählt im Moment des Treffers für alles, was der Spieler macht, auch für Drohne, Feuer und Explosionen (`s.mehrSchaden`, rechnet `kern/schaden.js`). `s.mehrTempo` gilt nur beim Fahren, nicht beim Sprint. Den Dampf gibt es nur im Bild, er steht nicht im Spielstand.
- **Spiegeln** (`faecher.js`): Vorn und hinten sind getauscht, die Seite bleibt. Es kommt also hinten aus demselben Rohr. `schiesseFaecher` braucht dafür `um`. Die Granate fliegt genauso weit nach hinten, mit zweitem Zielkreis.
- **Standardisierung** (`tools/schulter.js`): Die Schockwelle löst immer aus, der Sprint fährt in Zielrichtung. Die Granate fliegt auf den nächsten Gegner auf der Ziellinie, sonst 300 weit.
- **Kernschmelze** (`explosionVon` in `treffer.js`, sonst `kern/flaechen.js`): Überlappende Flächen zählen voll. Langzeit und Nachladen passen dann auch, Nachladen höchstens bis zum Doppelten. Nachbeben legt danach am selben Ort weitere Flächen.

## Neue Waffe oder neues Tool mit Cooldown, Fläche, Explosion, Dauer oder Leben

- Cooldown: `ladungen: 0` in `werte`. Den Rest macht `schulter.js`.
- Fläche: `...FLAECHE` aus `treffer.js`, bei Geschossen macht der Kern den Rest. Sonst `gedraenge` selbst rechnen, siehe `tools/schockwelle.js`.
- Explosion: `...EXPLOSION` aus `treffer.js` und die Explosion mit `explosionVon(...)` bauen. In `...PROJEKTIL` ist beides schon dabei.
- Dauer: `nachladen: 0` und in `verlaengereSchilde(...)` mit verlängern, siehe `tools/schildgenerator.js` und `tools/flammenwerfer.js`.
- Leben: `...LEBEN` aus `tools/leben.js` und jede Wirkung mit `anteilFuer(...)` malnehmen.

`tests/erweiterungen.test.mjs` prüft, dass die Werte für Cooldown, Fläche und Explosion da sind.

## Neue Waffe oder neues Tool mit Schaden

Damit Kettenblitz, Frost und Brennen wirken:

1. `...SCHADEN` aus `treffer.js` in `werte` aufnehmen.
2. Mit Geschoss oder Explosion: `...trefferWerte(w)` mitgeben, den Rest macht der Kern. Ohne Geschoss: jeden Getroffenen mit `triffGegner(...)` treffen, siehe `tools/sprint.js`.

`tests/tools.test.mjs` prüft, dass alles mit dem Keyword Schaden die Werte hat.

3. Damit der Schaden in der Statistik steht: Mit Geschoss `...knallWerte(w)` oder `woher: w.woher` mitgeben, sonst `w.woher` als letzten Wert von `triffGegner(...)`. `w.woher` steht nach `verbrauche(z, g, w)` bereit.

Eine neue Erweiterung, die `schaden`, `salvenschaden` oder `schussrate` ändert, zählt von selbst mit. Bringt sie zusätzliche Treffer, gehört dort `durch(woher, 'name')` hin, siehe `herkunft.js` hier und in `src/kern/`.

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
| Störimpuls | Cooldown, Fläche | Ring bis **240 Abstand**, läuft in 0,4 s nach außen und löscht gegnerische Geschosse. Kein Schaden. Bleibt am Startort, Wände halten ihn auf | 10 s |
| Flammenwerfer | Schaden, Cooldown, Fläche, Dauer | 2 s Feuer nach vorn, 300 weit und 50 Grad breit, folgt dem Zielen. **70 Schaden** an jedem, der die ganze Zeit darin steht, dazu Brennen mit 60 % schon eingebaut. Wände halten es auf, zerstörbare Einrichtung geht kaputt | 6 s |
| Panzerung | Leben | **+50 maximale Leben**, heilt beim Einbauen um so viel | |
| Reparatur | Leben | nach je 5 getöteten Gegnern **20 Leben**, höchstens bis 66 % des maximalen Lebens, auch beim Mitspieler über Teilen | |

- Schulter-Tools lösen pro Drücken einmal aus und melden sich mit `schultertool(...)` aus `tools/schulter.js` an. Schaden von Rakete und Granate steckt ganz in der Explosion.
- **Störimpuls** löscht alles, was mit `team: 'gegner'` in `z.geschosse` steht. Was Gegner im Bogen werfen, steht in eigenen Listen und bleibt. Gedränge verkürzt hier die Ladezeit: 3 bis 5 % pro gelöschtem Schuss, zusammen höchstens die Hälfte.
- **Flammenwerfer** trifft alle 10 Schritte, jeder Treffer ist ein kleiner Stapel Feuer. Langzeit macht ihn länger und damit auch stärker. Nachladen verlängert ihn, höchstens auf das Doppelte. Der Kettenblitz springt pro Gegner nur einmal je Einsatz, mit 40 % von 70 Schaden. Über längere Zeit macht er 19 Schaden pro Sekunde, wenn der Gegner immer im Feuer steht, bei drei Vierteln der Zeit 14. Die Rakete macht 15, die Granate 9. Gedränge zählt bei jedem Treffer, wie viele gerade im Feuer stehen.
- Der Cooldown heißt `schussrate`, also Benutzungen pro Sekunde, damit Schnellfeuer darauf wirkt.

### Für die Anzeige: was im Gegenstand steht

| Feld | Bedeutung |
|---|---|
| `g.bereitAb` | ab diesem `z.schritt` ist das Schulter-Tool wieder bereit. Fehlt es, war es noch nie benutzt und ist bereit |
| `g.benutztAm` | Schritt, in dem es zuletzt benutzt wurde |
| `g.vollAb`, `g.ladezeit` | für mehrere Ladungen, am besten mit `ladestand(z, g)` aus `kern/ladungen.js` lesen |
| `s.feuer.gespart` | angesparte Schüsse der Standardwaffe, höchstens `werteVon(g).vorrat` |
| `g.gezaehlt` | Reparatur: getötete Gegner seit der letzten Heilung, fehlt am Anfang. Voll bei `werteVon(g).gegner` |

Restzeit in Schritten: `Math.max(0, (g.bereitAb ?? 0) - z.schritt)`. Ganze Ladezeit: `g.bereitAb - g.benutztAm`. 60 Schritte sind eine Sekunde.

## Ausprobieren

`dist/index.html#tools`: L1 (Q) und R1 (E) benutzen die Tools, A (F) wechselt die Ausrüstung, Start (Enter) steckt reihum eine Erweiterung hinein, am Ende ist alles legendär.

`dist/index.html#waffen`: L1 (Q) wählt die Erweiterung, A (F) die Seltenheit, R1 (E) baut ein. Ist die Waffe voll, leert R1 sie wieder.
