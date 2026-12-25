# roboter: Slots benutzen

Andere Bereiche importieren hier nichts, sondern lösen Ereignisse aus. `spieler` ist das Objekt aus `z.spieler`,
`slot` ist `standardwaffe`, `schulterL`, `schulterR` oder `ruecken`. Das klappt auch in der Pause.

| Auslösen mit `melde(z, ...)` | Daten | Wirkung |
|---|---|---|
| `einbauen` | `spieler, slot, gegenstand` | Tool kommt in den Slot. Steckt dort schon eins, wird getauscht |
| `einbauen` | `spieler, slot, gegenstand, platz` | Erweiterung kommt in das, was im Slot steckt. `platz` (ab 0) nur zum Tauschen, die alte ist verloren |
| `ausbauen` | `spieler, slot` | Tool kommt heraus |
| `ausbauen` | `spieler, slot, platz` | nur diese Erweiterung kommt heraus und ist verloren |
| `umstecken` | `spieler` | linke und rechte Schulter tauschen |

Kommt ein Tool heraus, meldet `roboter` das Ereignis `toolAusgebaut` mit `spieler, slot, gegenstand`. Die
Erweiterungen stecken noch darin. `funde` muss es dann auf den Boden legen, sonst ist es weg.

- Vorher mit `passtInSlot`, `passtHinein` und `freiePlaetze`, bei Erweiterungen auch mit `stecktSchon`, aus `src/kern/gegenstaende.js` prüfen. Was nicht passt, gibt einen Fehler.
- Dasselbe Tool darf in beiden Schultern stecken. Beim Tod bleibt alles eingebaut.
- Die Standardwaffe lässt sich weder tauschen noch ausbauen, nur ihre Erweiterungen.
- Cooldowns am besten im Gegenstand selbst merken, dann wandern sie beim Umstecken mit.

## Bild eines Tools

`teile` aus `gegenstand(...)` wird direkt auf den Slot gemalt, Mitte bei (0, 0), nach rechts zeigend.

- Schulter: höchstens etwa 13 breit und 7 hoch. Für die linke Schulter zeichnen (außen ist oben), rechts wird gespiegelt.
- Nach vorn und hinten darf in einer Animation etwas überstehen, zum Beispiel Feuer, höchstens bis 14.
- Rücken: höchstens etwa 6 breit und 13 hoch, hinten ist links.
- Außen, am Rücken hinten, kommt von selbst eine 3 Bildpunkte breite dunkle Leiste darüber. Dort sitzen das große Licht für die Seltenheit und die Reihe kleiner Lichter für die Erweiterungen. Wichtiges also weiter innen zeichnen.

### Animation

`animation(z, s, g)` im Gegenstand gibt eine Nummer zurück, 0 ist Ruhe. Der Roboter malt dann `teile(nr)`. Jedes Bild
wird für jede Richtung einmal gerechnet und gemerkt, darum nur wenige Bilder und keine Dauerbewegung in Ruhe.
`teile()` ohne Nummer ist das ruhende Bild, so liegt das Tool auch am Boden. Bei der Standardwaffe ist die Nummer der
Rückstoß in Bildpunkten.

## Infuser

`s.mehrTempo` macht das Fahren schneller, 0.3 = 30 %. Gesetzt wird es in `src/waffen/tools/infuser.js`.

## Tankmode

Solange `s.tank` gesetzt ist, malt `tank.js` einen Panzer, und `s.tank.tempo` bremst das Fahren: 0.5 im Modus, 0 beim Umbau. Alles andere darin erklärt `src/waffen/tools/tankmode.js`.

## Umriss in Spielerfarbe

Im Koop malt `spielerrand.js` den äußeren Umriss lebender Roboter in der Farbe des Spielers. Er entsteht aus den fertigen
Bildern von Ketten, Oberkörper und Panzer. Kommt am Roboter ein weiteres Teil dazu, gehört sein Bild in `bild.js` mit in die Liste.
