# kern: so baust du einen Bereich

1. `src/<bereich>/index.js` anlegen. Der Bau findet die Datei automatisch.
2. Dort mit `system({...})` aus `src/kern/systeme.js` anmelden. Alle Felder stehen oben in der Datei.
3. Nur eigene Dateien und `src/kern/` importieren, sonst bricht der Bau ab.
4. Mit anderen Bereichen über `melde(z, 'ereignis', daten)` und `bei: {...}` sprechen.

## Regeln, damit online klappt

- Der ganze Spielstand steht in `z` und ist reines JSON. Eigene Listen anlegen, z. B. `z.gegner = []` in `start(z)`.
- `z` nur in `schritt`, `neuerSpieler`, `start` und `bei` ändern, nie beim Malen.
- Zufall nur aus `src/kern/zufall.js` mit `z.zufall`, nie `Math.random()`. Keine Uhrzeit benutzen, sondern `z.schritt`.
- In den Regeln kein `Math.sin`, `cos`, `atan2` oder `hypot`: Browser runden dort verschieden. Mit Vektoren und `Math.sqrt` rechnen.

## Nützlich

- `bewegeKreis(z, objekt, dx, dy)` bewegt etwas und lässt es an Wänden gleiten.
- `bild.pos(objekt)` gibt beim Malen die weiche Position. Klappt für jedes Objekt mit `x` und `y` in einer Liste direkt in `z`.
- `s.ziel` ist die Zielrichtung eines Roboters (Länge 1), `eingaben[s.platz].feuern` sagt, ob geschossen wird.

## Schaden und Geschosse

- `neuerGegner(z, { art, x, y, radius, leben })` aus `schaden.js` stellt einen Gegner in `z.gegner`. Jeder Bereich steuert und malt nur seine eigenen `art`-Namen. Tote Gegner verschwinden von selbst.
- `schiesse(z, {...})` aus `geschosse.js` feuert ein Geschoss ab. Wände stoppen es. Schüsse der Gegner enden am Bildschirmrand, die der Spieler 200 Pixel weiter draußen (`DRAUSSEN` in `werte.js`). `reichweite` ist freiwillig, `durchWaende: true` ist für Modifier. Was noch weiter draußen abgefeuert wird, verschwindet sofort.
- `verletze(z, ziel, menge, von, woher)` aus `schaden.js` zieht Leben ab, auch bei Nahkampf und Explosionen. Spieler sind danach 0,5 Sekunden geschützt.
- `von` ist immer eine `id`, nie das Objekt selbst, sonst ist der Spielstand kein sauberes JSON.
- Ein toter Spieler bleibt mit `tot: true` in `z.spieler`. Die Kamera folgt dann dem Lebenden.
- Zielen alle Lebenden in eine ähnliche Richtung, schwenkt `z.kamera` dorthin voraus. Die Werte dafür stehen in `kamera.js`.

| Ereignis | Daten | Wann |
|---|---|---|
| `neueWelt` | keine | neue Map steht, auch beim Spielstart. Hier Gegner aufstellen |
| `spielerDabei` | `spieler` | jemand spielt neu mit |
| `spielerWeg` | `spieler` | online: der andere ist weg und du spielst allein weiter. Sein Roboter ist schon aus `z.spieler` heraus |
| `spielerZurueck` | `spieler` | er steigt wieder ein, kurz vor `neueWelt` |
| `getroffen` | `ziel, menge, weg, von, woher` | ein Treffer hat gezählt, `weg` sind die wirklich verlorenen Leben |
| `gestorben` | `ziel, von` | Leben ist auf 0 |
| `geschossAnWand` | `geschoss` | eine Wand oder Einrichtung hat ein Geschoss gestoppt |
| `einrichtungZerstoert` | `ding, von` | Einrichtung ist kaputt, Explosives erst beim Knall |
| `bossBesiegt` | `sorte, x, y, von, letzter` | alle Teile eines Bosses sind besiegt. `letzter`: damit ist der Run gewonnen |
| `geraeusch` | `name, x, y, hoehe, wer` | selbst auslösen: spielt ein Geräusch, nur `name` ist Pflicht |
| `blitz` | `x, y` | ein Kettenblitz ist übergesprungen |
| `zeitSteht`, `zeitLaeuft` | `von, dauer` | ein Zeitstopp beginnt oder ist vorbei |
| `neueVerbesserung` | `spieler, sorte` | ein Spieler hat eine Verbesserungskarte bekommen |

## Besondere Geschosse, Schild und Brennen

`schiesse(z, {...})` kann mehr, alles ist freiwillig und lässt sich kombinieren. Genaueres steht oben in `geschosse.js`.

| Feld | Wirkung |
|---|---|
| `explosion: { radius, schaden }` | explodiert beim Aufprall und am Ende der Reichweite. Bei Spielern verletzt das nur Gegner |
| `explosion` mit `dazu`, `gedraenge`, `zieht`, `beben`, `bomben` | zweiter Knall, mehr Schaden pro Getroffenem, Sog zur Mitte, Nachbeben, kleine Bomben. Genaueres oben in `geschosse.js`, gerechnet in `folgeknall.js` |
| `explosion` mit `flaeche: { dauer, nachladen }` | statt zu explodieren bleibt eine Fläche liegen, die dauernd Schaden macht, in 3 Sekunden zusammen doppelt so viel. Sie steht in `z.flaechen`, alles dazu in `flaechen.js` |
| `bogen: true` | fliegt über jede Einrichtung, aber nicht über Gegner und Wände. Braucht `reichweite` |
| `durchschlag: 2` | fliegt durch 2 Gegner hindurch. Mit `explosion` knallt es bei jedem, am selben Gegner zählt nur die erste voll, jede weitere 25 % |
| `abprallen: 3` | prallt 3 Mal von Wänden ab, nicht von Einrichtung |
| `verfolgen: 5` | lenkt zu dem Gegner, der am genauesten in Flugrichtung liegt, 2 ist leicht, 8 ist stark. Nach einer ganzen Drehung ohne Treffer fliegt es geradeaus weiter |
| `brennen: { schaden, dauer }` | zündet Getroffene an, mit `explosion` alle im Kreis. Schaden pro Sekunde, Dauer in Schritten. Jeder Treffer ist ein eigener Stapel, der einzeln abläuft |
| `brennen: { anteil, dauer }` | dasselbe, aber das Feuer macht zusammen diesen Anteil vom Schaden des Treffers: `anteil: 0.6` sind 60 %, verteilt auf die Dauer |
| `frost: { anteil, dauer }` | macht Getroffene langsamer, mit `explosion` alle im Kreis. `anteil: 0.2` ist 20 % langsamer |
| `splitter: { anzahl, anteil }` | beim Treffer fliegen Splitter weiter, jeder mit diesem Anteil vom Schaden. Mit `explosion` fliegen sie rundum |
| `blitz: { anzahl, anteil }` | springt vom Getroffenen auf so viele andere über, höchstens 240 weit |
| `gruppe: neueId(z)` | gleiche Zahl für alle Geschosse eines Fächers: Am selben Ziel macht nur das erste vollen Schaden und volles Feuer, jedes weitere 25 % |
| `strahl: 9` | wird ein Strahl mit dieser halben Breite: trifft sofort alle Gegner bis zur Wand, `durchschlag` zählt nur Einrichtung. Er steht danach in `z.strahlen`, siehe `strahl.js`. Gemalt wird er von `waffen` |
| `aussehen: 'rakete'` | Bild, es gibt `schuss`, `rakete`, `granate`, `bombe` und `splitter`. Neue mit `geschossbild(...)` aus `geschossbild.js` |

- `s.schutz = 0.25` gibt einem Spieler 25 % weniger Schaden.
- Ein Sog zieht nur Gegner mit `friert: true`. Bosse haben das nicht und bleiben stehen.
- `gibSchild(z, ziel, { leben, dauer })` aus `schaden.js` gibt einen Schild rundum. Gemalt wird er vom Kern. Ereignisse: `schildGetroffen` (`ziel, menge, von`) und `schildWeg` (`ziel`).
- `zuendeAn(z, ziel, { schaden, dauer }, von)` aus `wirkungen.js` zündet etwas ohne Geschoss an. Mit `{ anteil, dauer }` als letzten Wert den Schaden des Treffers mitgeben: `zuendeAn(z, ziel, feuer, von, 1, schaden)`. Jeder Aufruf legt einen Stapel auf. Bei Feuer, in dem man steht, `quelle: 'name'` mitgeben: Davon gibt es nur einen Stapel, der sich verlängert.
- Splitter und Blitz geben `brennen` und `frost` des Schusses weiter, Feuer mit `anteil` gemessen an ihrem eigenen Schaden. Sie lösen selbst nie Splitter oder Blitze aus, damit keine Endlosketten entstehen.
- Frost wirkt nur auf Gegner mit `friert: true` in `neuerGegner(...)`. Ihr Bereich rechnet beim Fahren selbst `tempo * tempofaktor(z, g)` aus `wirkungen.js`. Bosse haben `friert` nicht. Mit `eis: false` bremst `friereEin(...)` nur und zeigt keinen Raureif.
- `explodiere(z, { x, y, radius, schaden, von, nurGegner })` aus `einrichtung.js` macht eine Explosion mit Bild. Bei Waffen der Spieler immer `nurGegner: true`.

## Woher der Schaden kommt

Für die Statistik zählt `spieler.statistik[waffe][teil]`, wie viele Leben jede Waffe gekostet hat, aufgeteilt in `grund` und jede Erweiterung. Alles dazu steht oben in `herkunft.js`.

- Jeder Schaden eines Spielers braucht ein `woher`, sonst fehlt er in der Statistik. Das gilt für `verletze`, `schiesse`, `explodiere`, `zuendeAn` und `springeUeber`. Bei Waffen und Tools steht es schon in ihren fertigen Werten.
- `neueHerkunft('brandspur')` beginnt eine neue. `verstaerkt(woher, 'mehrSchaden', 1.4)` heißt: durch diese Erweiterung ist es 40 % mehr. `durch(woher, 'splitter')` heißt: Ohne sie gäbe es den Treffer nicht.
- Splitter, Blitz, Feuer, Nachbeben, kleine Bomben, Durchschlag, Strahl, Gedränge, Größe und Kernschmelze trägt der Kern selbst ein.
- `s.mehrSchadenDurch` sagt, von welchem Gegenstand `s.mehrSchaden` kommt.

## Zeitstopp

`haltZeitAn(z, s, dauer)` aus `zeitstopp.js` hält die Welt an, nur die Spieler nicht. `z.schritt` steht dann, deshalb müssen Gegner, Bosse und Gefahren dafür nichts tun.

- Weiter rechnen nur Systeme mit `imZeitstopp: true`. Was dort trotzdem ablaufen soll, bekommt jeden Schritt `rueckeVor(o, 'ab', 'bis')`, Tools `ladeImStopp(g)` aus `ladungen.js`.
- Geschosse der Spieler hängen in der Luft und fliegen danach los. Anderen Schaden hebt der Bereich bis zum Ereignis `zeitLaeuft` auf.
- Alles aus Systemen ohne `imZeitstopp` wird türkis und dunkel gemalt. Ein einzelner Eintrag in `zeichnen` bleibt mit `imZeitstopp: true` bunt.

## Gegenstände und Slots

Alles dazu steht in `gegenstaende.js`, die Felder stehen oben in der Datei.

- `gegenstand('raketenwerfer', { name, art, keywords, werte, besser, teile })` meldet eine Sorte an, Erweiterungen haben `mehr`, `dazu` und `zusammen` statt `werte`. Mit `gibt` bringen sie dem Gegenstand Keywords mit, `mal` rechnet einen Faktor ganz am Ende, und mit `einzeln: true` passen sie nur einmal in jeden Gegenstand, mit `einzeln: ['panzerung']` gilt das nur für diese Sorten. `alleKeywords: true` heißt, der Gegenstand braucht alle ihre Keywords, und `nurFuer: ['schulter']` beschränkt sie auf eine Art.
- `neuerGegenstand(z, sorte, seltenheit)` macht ein Stück davon. Es ist reines JSON, eingebaute Erweiterungen stehen in `erweiterungen`.
- `werteVon(g)` rechnet die fertigen Werte mit Seltenheit und Erweiterungen aus. Waffen immer damit rechnen, nie mit den Grundwerten.
- `s.slots` hat pro Spieler `standardwaffe`, `schulterL`, `schulterR` und `ruecken`, am Anfang alle `null`. Der Kern füllt sie nicht selbst.
- `keywordsVon(g)` nennt alle Keywords, auch die von eingebauten Erweiterungen. `passtHinein(e, g)` braucht darum den ganzen Gegenstand, nicht nur die Sorte.
- `stecktSchon(e, g, platz)` sagt, ob von einer Erweiterung mit `einzeln` schon eine an einem anderen Platz steckt. Vor dem Einbauen zusätzlich zu `passtHinein` prüfen.
- `findbareSorten(z, art)` nennt, was gerade als Fund vorkommen darf. Mit `nurZuZweit: true` fehlt eine Erweiterung, wenn man allein spielt.
- `ladungen.js`: Tools mit mehreren Ladungen. `ladestand(z, g)` sagt, wie viele bereit sind.
- `passtInSlot`, `passtHinein` und `freiePlaetze` prüfen nur. Ein- und Ausbauen gehört zu `roboter`.
- `SELTENHEITEN` hat Name, Slots, Stärke und Farbe jeder Stufe.
- Einzigartige Gegenstände haben `einzigartig: true` und gibt es nur in der Stufe `einzigartig`. `alleSorten`, `findbareSorten` und das Aufzählen von `SELTENHEITEN` lassen sie weg, damit sie nirgends aus Versehen auftauchen. `einzigartigeSorten(art)` nennt sie, `neuerGegenstand(z, sorte)` gibt ihnen von selbst die richtige Stufe.
- `plaetze: 0` bei `gegenstand(...)`: In diesen Gegenstand passen keine Erweiterungen, egal in welcher Stufe.
- `s.mehrSchaden = 0.5` macht alles, womit ein Spieler Gegner trifft, 50 % stärker, auch Feuer und Explosionen. Es zählt der Wert im Moment des Treffers. `verletze` rechnet das selbst.
- Bilder von einzigartigen Gegenständen gehen durch `schimmer(bild, name)` aus `pixel/schimmer.js`. Schrift in der Farbreihe `tuerkis` schimmert von selbst.

## Tasten und Pause

- `z.neu[s.platz].aufheben` ist nur in dem Schritt `true`, in dem die Taste neu gedrückt wird. Das gibt es auch für `schulterL`, `schulterR`, `a`, `start`, `fertig`, `ablegen`, `geben`, `klick`, `rechtsklick`, `pause` und `karte` (Select oder Tab). Gehaltene Tasten stehen in `eingaben`.
- `maleTaste(ctx, 'aufheben', s.platz, x, y)` aus `pixel/tasten.js` malt die Taste klein, passend zu Controller oder Tastatur.
- `haltAn(z, s.platz)` aus `lauf.js` hält das Spiel für beide an, `weiter(z)` lässt es weiterlaufen. Solange läuft `pause(z, eingaben)` statt `schritt`, und `z.pause.platz` sagt, wer angehalten hat.

- Start oder Esc hält das Spiel an, dieselbe Taste lässt es weiterlaufen, egal wer sie drückt. Dann ist `z.pause.taste` `true`. Auch hier läuft `pause(z, eingaben)`, dort gehört das Pausemenü hin, und `weiter(z)` beendet es. Ist schon ein anderes Menü offen, passiert nichts.
- Select oder Tab öffnet und schließt die große Karte. `karteOffen(z)` aus `grossekarte.js` sagt, ob sie an diesem Bildschirm zu sehen ist. Das Spiel läuft dabei weiter.
- `eingaben[platz].zeiger` ist der Mauszeiger auf dem Bildschirm, mit Controller `null`.

## Einrichtung

`welt.einrichtung` ist eine Liste fester Dinge. Alle Felder stehen oben in `src/kern/einrichtung.js`. Beispiel: `{ art: 'fass', x, y, radius: 21, hoch: true, haelt: 'leicht', explosiv: EXPLOSIVFASS }`.

- Einrichtung zählt Schüsse, nicht Schaden: `leicht` hält 2 aus, `mittel` 5, `schwer` 10, ohne `haelt` ist sie unzerstörbar. Starke Waffen zählen mit `schiesse(z, { zaehltAls: 5, ... })` als mehrere Schüsse.
- Nur Schüsse der Spieler und Explosionen beschädigen sie. Über Dinge ohne `hoch` fliegen Schüsse hinweg, sie gehen nur durch Explosionen kaputt.
- Explosives blinkt eine halbe Sekunde und zündet dann auch die Nachbarn.
- `explosionsschaden(z, { x, y, radius, schaden, von })` ist der Schaden jeder Explosion, auch an Einrichtung. Gemalt wird sie mit `maleExplosion`.
- `inWand(z, ...)` prüft nur Wände, `imWeg(z, ...)` auch Einrichtung, `haeltSchuss(z, ...)` nur hohe Einrichtung. `bewegeKreis` beachtet alles von selbst.
- `z.einrichtung` ist nach jeder Zerstörung ein neues Array. Wer sich Wege merkt, kann daran sehen, dass sich etwas geändert hat.
- `einrichtungsbild(art, { b, h, teile, licht })` aus `einrichtungsbild.js` meldet das Bild an. Risse, Aufblitzen, Blinken und Trümmer entstehen daraus von selbst.

## Start, Sieg und Niederlage

`z.phase` sagt, was gerade ist, Genaueres steht in `lauf.js`:

- `'start'`: Startmenü, es läuft noch nichts. Mit `z.beitritt` können Spieler dazukommen.
- `'laeuft'`: mitten im Run. Niemand kann einsteigen.
- `'verloren'`: alle sind tot. Kein `schritt` läuft mehr, `z.schritt` bleibt stehen und `z.still` zählt weiter. A oder Leertaste baut danach alles neu auf, mit neuer Map. Alle `start` und `neuerSpieler` laufen dann noch einmal.
- `'gewonnen'`: der letzte Boss ist seit 3 Sekunden besiegt. Sonst wie `'verloren'`.
- `'offen'`: nur für Tests. `neuesSpiel(1)` hat keinen Startbildschirm, jeder kann jederzeit dazukommen, und es gibt keine Niederlage.

Menüs meldet ein Bereich mit `menue(z, eingaben)` an. Das läuft im Startmenü und ab `ENDE_AB` nach Sieg oder Niederlage, in der Pause weiter `pause(z, eingaben)`. Aus `lauf.js` gibt es dafür `oeffneBeitritt`, `beginneRun`, `neuerRunBitte` und `insMenueBitte`. Menüs lesen `z.neu[platz].hoch`, `runter`, `links`, `rechts`, `waehlen`, `zurueck` und `klick`. Im Startmenü bedienen alle Geräte zusammen Platz 0. Mit `z.pause.tiefer = true` gehört Start oder Esc einer Unterseite des Pausemenüs. Ohne angemeldetes Menü gilt eine einfache Fassung für Tests.

`spieler.bilanz` zählt pro Run `besiegt`, `gemacht`, `genommen` und `tode`.

## Ablauf eines Runs

`z.run` und alles zu Stationen steht in `run.js`. Ein Run hat 13 Stationen: drei Level und ein Boss, das dreimal, dann der Endboss. Solange keiner angemeldet ist, sind es 12. Jede neue Map ist von selbst eine Station weiter.

- `station(z)` sagt, was gerade dran ist: `abschnitt`, `art` (`level` oder `boss`), `level`, `levelImRun` (1 bis 9, gut für alles, was schwerer wird), `biom`, `endboss` und `letzte`. Der Endboss gehört noch zu Abschnitt 3, seine `art` ist auch `boss`.
- `naechsteStation(z)` sagt dasselbe für die Map, die als Nächstes kommt, nach dem letzten Boss `null`. `level` entscheidet damit: Bei `art: 'boss'` kommt `setzeWelt(z, neueArena(z))`, sonst ein normales Level.
- Was in einem Run vorkommt, würfelt `auswahl.js` am Anfang aus. Es steht in `z.run.biome`, `z.run.bosse` und `z.run.endboss`.
- Stirbt der letzte Boss, nimmt kein Spieler mehr Schaden, und 3 Sekunden später ist der Run gewonnen.

## Biome

`biom('biom1', { map })` aus `biome.js` meldet ein Biom an. Wie die Map aussehen muss und was es sonst mitbringen kann (Übergänge, Türen, Wellen, den Blick durch das Loch), steht in `src/level/LIESMICH.md` unter "Ein Biom bauen".

- Der erste Abschnitt ist immer die Basis (`BASIS`). Sie ist nicht angemeldet, ihre Maps macht `level`.
- Abschnitt 2 ist immer `biom1`, Abschnitt 3 immer `biom2`. Fehlt eins, steht dort die Basis.
- Ein Biom ohne eigenen Boss bekommt einen aus der Basis.
- Mit `boden(welt, x0, y0, g)` malt ein Biom Boden und Wände selbst. Es gibt `g * g` Farben wie `'#1c2727'` zurück, Reihe für Reihe, für die Bildpunkte ab `(x0, y0)`. Ein Bildpunkt ist `PIXEL` groß. Ohne `boden` sieht es aus wie in der Basis.
- Ein Biom bringt alles in seinem eigenen Bereich mit und ändert dafür keine Datei in `gegner`, `klang` oder `level`.

### Eigene Gegner eines Bioms

`gegnerArt({ name, biom: 'biom1', auftritt, staerken, neu, handle, malePixel })` aus `gegner/arten.js`, die Felder stehen oben in der Datei. Vorlage: `src/gegner/schlaeger.js`.

- Aufstellen, Aufwachen, Abstand halten, Lebensbalken und die Steigerung im Lauf des Runs macht `gegner` für alle Arten.
- Gegner wachen auf, sobald sie im Bild sind, bis 200 Pixel außerhalb nur, wenn ein Spieler in ihrem Gebiet ist. Ein Treffer weckt sie immer. Wer schießt, prüft vorher mit `aufBildschirm`, dass er im Bild ist.
- `gegner/verhalten.js`: `jage` fährt zum Spieler, auch um Wände herum, `fahre` bewegt mit Frost, `wechsle` setzt den Zustand. `gegner/wegsuche.js`: `richtung`, `abstand`, `wegFrei` und `schussFrei`.
- Ohne `art` stellt `stelleGegnerAuf` eine zufällige Art des jetzigen Bioms auf. `artenIn(biom)` nennt alle. Hat ein Biom noch keine, sind es die der Basis.
- `artVon({ art }).auftritt` sagt, wie eine Art in Türräumen auftauchen kann. Ein Biom kann auch eigene Arten dafür anmelden.

### Eigene Geräusche

`geraeusche({ name: { laut, schichten } })` aus `klaenge.js`, Beispiele stehen oben in der Datei. Heißt eins wie eine Gegnerart, ist es ihr Schuss, mit `Tod` dahinter ihr Ende. Alles andere spielt `melde(z, 'geraeusch', { name, x, y })`.

## Bosse

`boss('walze', { name, biom, arena, aufstellen })` aus `bosse.js` meldet einen Boss mit seiner Arena an, die Felder stehen oben in der Datei.

- Ein Boss ist ein normaler Gegner aus `neuerGegner(...)` mit eigener `art`. Bewegen und malen macht sein Bereich.
- Den großen Lebensbalken mit Namen malt der Kern für alle Bosse (`bossbalken.js`). Mit `phasen: [0.5]` zeigt er, wo die nächste Phase beginnt. Bis `schonBis` nicht mehr auf `UNVERWUNDBAR` steht, bleibt er weg.
- `welt.bildrand = { x, y, b, h }` hält die Kamera in einem Teil der Welt fest, zum Beispiel in einer Arena von einem Bildschirm.
- `bebe(z, stark, dauer)` aus `kamera.js` lässt das Bild beben, wenn etwas Schweres landet oder explodiert.
- `z.boss` ist `null` oder `{ sorte, ids }` mit allen Teilen, die noch leben.
- `biom: 'basis'` sagt, in welchem Biom er kommen kann. Beim Endboss steht stattdessen `endboss: true`. Gibt es mehrere, wählt der Zufall, und derselbe kommt erst wieder, wenn alle anderen möglichen schon da waren.
- Gibt es gar keinen passenden Boss, steht dort ein einfacher Platzhalter.
- Mit `nummer: 3` führt `dist/index.html#boss3` direkt zu ihm, beim Endboss `#endboss3`.

## Verbesserungen

`verbesserung('sorte', {...})` aus `verbesserungen.js` meldet eine Karte an, `gibVerbesserung(z, s, 'sorte')` gibt sie einem Spieler. Sie kann Schüsse ändern, Schaden abfangen, jeden Schritt etwas tun und auf Ereignisse reagieren. Alle Felder stehen oben in der Datei.

## Rekorde und Lautstärke

Beides bleibt im Browser gespeichert und gehört nicht in `z`. Nur beim Malen und für Töne benutzen, nie in den Spielregeln.

- `rekorde()` aus `rekorde.js` gibt `allein` und `zuZweit`, je mit `zeit` (Schritte), `station` und `besiegt`. `letztesErgebnis()` ist der gerade beendete Run und sagt in `neu`, welche Rekorde er gebrochen hat.
- `zeit` gilt nur für Runs mit gleich vielen Stationen. Kommt der erste Endboss dazu, fällt die alte Bestzeit von selbst weg.
- Testräume mit `#` zählen nicht, und auch kein Run, in dem statt eines Bosses eine normale Map kam.
- `lautstaerke()` und `setzeLautstaerke(0 bis 10)` aus `einstellungen.js`. `vibration()`, `setzeVibration(an)`, `vollbild()` und `schalteVollbild()` stehen auch dort.

## Map

`setzeWelt(z, welt)` gilt ab dem nächsten Schritt, auch aus `start(z)` heraus. In `start(z)` ist `z.welt` noch leer.
Mit `startplaetze` bekommt jeder Spieler einen eigenen Platz, zum Beispiel in verschiedenen Zellen.
Das Format mit `ausgang`, `gegnerplaetze`, `startplaetze` und `einrichtung` steht oben in `src/kern/welt.js`.

Wände sind Rechtecke `{x, y, b, h}` oder schräg. Für schräge und runde Wände gibt es `src/kern/formen.js`:

- `eckwand([{x, y}, ...])` baut eine Wand mit beliebigen Ecken, ohne Einbuchtung. Sie kommt genauso in `welt.waende` und hat zusätzlich `ecken`.
- `ellipse(mx, my, rx, ry, proViertel)` gibt Punkte auf einem Kreis oder einer Ellipse. Für runde Räume zwei Ringe nehmen und je zwei Nachbarpunkte zu einer `eckwand` verbinden, Beispiel in `testhilfe.js`.

Räume und Gänge einer Map sind Gebiete, `src/kern/gebiete.js` sagt, wer in welchem ist: `imGebiet(gebiet, punkt)` und `gebieteBei(welt, punkt)`. Ein Gebiet kann mit `stuecke` jede Form haben.

Roboter gleiten an allen Wänden entlang. Wird es zwischen zwei Wänden zu eng, bleiben sie stehen.

## Grafik

Alles ist Pixelgrafik in 2D. Ein Bildpunkt ist `PIXEL` groß, das sind 480 x 270 auf dem Bildschirm. Bilder entstehen im Code, es gibt keine Bilddateien.

- `pixel/farben.js`: alle erlaubten Farben. Jede Reihe hat 6 Stufen von dunkel nach hell.
- `pixel/figur.js`: Eine Figur besteht aus flachen Teilen (Kasten, Kreis, Ring, Linie, Vieleck). Licht und Umriss kommen automatisch dazu. Alle Felder stehen oben in der Datei.
- `pixel/bilder.js`: `gedreht(name, groesse, richtung, teile)` für alles, was sich dreht, `figur(name, b, h, teile)` für alles andere. Danach `maleFigur(ctx, bild, x, y, schatten)`. `maleSchein(...)` ist ein Lichtschein.
- Der `name` muss für jedes Aussehen anders sein, zum Beispiel mit Stärke und Zustand darin. Unter dem Namen wird das fertige Bild gemerkt.
- `maleGross(ctx, bild, x, y, 3)` malt ein Bild größer, `maleRoboterbild(ctx, z, s, x, y, 3)` aus `pixel/roboterbild.js` einen ganzen Roboter, beides für Menüs.
- `pixel/schrift.js`: `maleText(ctx, text, x, y, reihe, gross)` für Schrift, die Mitte liegt bei (x, y).
- `LEBENSREIHE` in `farben.js`: Rot über Gelb bis Grün für Lebensbalken.
- `pixel/feuer.js`: `maleFeuer(ctx, z, bild, name, stellen)` ist loderndes Feuer, an Figuren oder am Boden. `maleBrandfleck(...)` malt verkohlten Boden darunter.
- `pixel/raureif.js`: `maleRaureif(ctx, z, bild, name, stellen)` ist Eis auf Figuren oder am Boden. Beide in jedem Bild aufrufen, auch mit leerer Liste. Die Felder stehen oben in den Dateien.
- `pixel/explosion.js`: `maleExplosion(ctx, x, y, radius, alter)` für eine einzelne und `maleWarnkreis(ctx, x, y, radius)`. Alles in `z.knalle` und `z.explosionen` malt der Kern selbst mit `maleExplosionen`: als ein gemeinsames Bild, das durchsichtiger wird, je mehr vom Bildschirm sie bedecken (`deckkraftVon`).
- Boden, Wände und Wandlampen malt der Kern selbst nach `welt.waende`. Dafür muss `level` nichts tun.

## Online

Verschickt werden nur die Eingaben, beide Computer rechnen dasselbe Spiel. Die Regeln oben sind dafür Pflicht. Alles steht in `src/kern/netz/`:

- `gleichlauf.js` wartet auf die Eingaben von beiden, passt die Verzögerung an die Leitung an und vergleicht jede Sekunde die Spielstände. Sind sie verschieden, gilt der von Spieler 1.
- `sitzung.js`: `beginneOnline({ leitung, platz })` und `beendeOnline()`. Dort steht auch, was eine `leitung` können muss. Mit `behalten: true` geht ein laufendes Spiel mit einer neuen Leitung weiter.
- `onlineStand()` aus `sitzung.js` ist zum Anzeigen da: `wartet` sind die Sekunden, die das Spiel schon steht, `getrennt` sagt, ob die Verbindung weg ist, `gegangen`, ob der andere sie selbst beendet hat. Ohne Online-Spiel ist es `null`.
- `raum.js` verbindet Menü und Verbindung. `anzeige` ruft `erstelleRaum()`, `trittRaumBei(code)` und `verlasseRaum()` auf und liest `raumstand()`. `online` meldet sich mit `meldeVerbinderAn(...)` an. Geht vor dem Start Spieler 2, steht der Raum bei Spieler 1 wieder auf `wartet`, mit demselben Code. Geht Spieler 1, bekommt Spieler 2 den Fehler `raumZu`.
- `z.online` ist `null` oder in einem Online-Spiel ein Objekt, das bei "Neuer Run" und "Ins Menü" erhalten bleibt. Das dürfen auch Spielregeln lesen.
- `eingabe/tippen.js`: Buchstaben tippen, mit Strg+V einfügen und `kopiere(text)`. Das bleibt auf dem eigenen Computer.
- Nichts davon in Spielregeln benutzen, es gehört nicht zu `z`. Nur Menüpunkte und Malen dürfen es lesen und aufrufen.
- Online ist ein Menü auf beiden Computern offen. Was nur einen Computer betrifft, zum Beispiel die Lautstärke, muss durch `einstellungen.js` gehen. Das ändert nur etwas, wo gedrückt wurde.
- Ist ein Fenster verdeckt oder minimiert, rechnet der Browser dort nicht weiter, und der andere wartet.

Bricht die Verbindung mitten im Run ab:

- Das Spiel steht, der Raum bleibt offen und die Verbindung sucht weiter. `raum.js` ruft dafür `bleibe(lage)` am Verbinder auf. Ist der andere zurück, läuft `z.countdown` 3 Sekunden herunter.
- `abbruch.js` ist zum Anzeigen und Bedienen da: `abbruchStand()` ist `null` oder sagt, ob das Spiel `steht`, im `countdown` ist, du `allein` spielst oder `zuschauer` bist. `spieleAllein()` spielt ohne den anderen weiter, `verlasseRun()` geht ins Startmenü.
- Solange das Spiel steht, läuft kein Schritt. Eingaben bekommt ein Bereich dann nur über `steht(z, eingabe, neu)` im System. Diese Funktion darf an `z` nichts ändern.
- `abwesend.js`: `z.abwesend` merkt sich den Roboter dessen, der fehlt. Im nächsten Level nach seiner Rückkehr ist er wieder dabei. Bis dahin rechnet sein Computer nur mit, und das Spiel wartet nicht auf ihn.
- `lage.js` legt fest, wer beim Zurückkommen welchen Spielstand übernimmt.

Ausprobieren ohne Internet: `dist/index.html#onlinetest` zeigt zwei Spiele nebeneinander, die verbunden sind. Unten stellt man Laufzeit und Schwankung ein. Die blau umrandete Hälfte bekommt Tastatur und Controller, ein Klick wechselt. `#raumtest` ist dasselbe ohne automatische Verbindung, für das Menü, der Code ist `TEST`. "Leitung trennen" probiert den Abbruch aus.

## Testen

Das Entwicklermenü (Punkt "Entwickler" im Startmenü und im Pausemenü, nicht online) startet in jedem Biom, Level und Boss, gibt jedem Spieler eine Ausrüstung und hat Testhilfen. Die Regeln stehen in `entwickler.js`, das Menü in `src/anzeige/entwickler/`.

- Neue Biome, Bosse, Tools, Erweiterungen und Karten erscheinen darin von selbst, sobald sie angemeldet sind. Es zeigt für Biome und Bosse nur neutrale Namen, das soll so bleiben.
- `z.entwickler` ist `null`, solange nichts davon benutzt wird. Sonst zählt der Run nicht für Rekorde.
- Zum Springen meldet es `springe`, dann baut `level` die Map für die Station nach `z.run.nummer`.

`dist/index.html#test` stellt Zielpuppen und Einrichtung auf. Die rote schießt. Die Kisten halten von links nach rechts 2, 5, 10 Schüsse und unendlich viele aus. Der Raum hat runde und schräge Wände zum Ausprobieren. L1 oder Q schießt reihum mit allen besonderen Geschossen, R1 oder E gibt einen Schild. Am Fundstück unten hält A oder F das Spiel an und lässt es weiterlaufen.

## Befehle

`npm ci`, dann `npm test` und `npm run bauen`. Das Spiel liegt danach in `dist/index.html`.
