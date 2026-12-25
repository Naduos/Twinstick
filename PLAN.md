# Plan

**Phase: Umsetzung** (aktuell Phase 6: Mehr Inhalt. Die Phasen 1 bis 5 sind fertig, nur der Online-Test 5.5 ist zurückgestellt)

## Beschlossen

- Twin-Stick-Shooter für 2 Spieler im Koop, an einem Bildschirm und online
- 2 XInput-Controller, zusätzlich Tastatur und Maus
- Man kann auch allein spielen
- Grafik: 2D von oben
- Grafikstil: düstere Pixelgrafik mit groben Pixeln und wenigen Farben, nicht
  comicartig. Alles wird in 2D gezeichnet, es gibt keine 3D-Modelle.
- Grafik wird immer gleich mitgemacht, sobald etwas umgesetzt wird. Phase 7
  überarbeitet und verschönert sie nur noch.
- Die Roboter bewegen sich direkt und flink
- Bewegen und Schießen gehen stufenlos in 360 Grad
- Phasen und Bereiche wie unten
- Zwei Claudes arbeiten gleichzeitig, aber immer an unterschiedlichen Bereichen
- Jeder darf an jedem Bereich arbeiten, nur nacheinander statt gleichzeitig

## Unsere Ideen bisher

**Setting:** Sci-Fi, etwas düster.

**Spielfigur:** Jeder Spieler spielt einen Kampfroboter mit Slots für Waffen und
Tools. Beide Roboter starten gleich ausgerüstet, und zwar nur mit der
Standardwaffe. Schultern und Rücken sind am Anfang leer.

| Slot | Anzahl | Inhalt |
|---|---|---|
| Standardwaffe | 1 | schießt automatisch, solange der rechte Stick ausgelenkt ist, sonst gar nicht; mit der Maus, solange die linke Maustaste gehalten wird; immer dieselbe Waffe, wird durch Erweiterungen individualisiert |
| Schulter | 2 | aktive Fähigkeiten, zum Beispiel Raketenwerfer oder Schildgenerator; ausgelöst mit L1 und R1 |
| Rücken | 1 | passive Fähigkeiten |

**Keywords:** Waffen und Tools haben Keywords wie Projektil, Cooldown oder Damage.
Sie beschreiben, wie die Waffe oder das Tool funktioniert. Bisher gibt es
Projektil, Schaden, Cooldown, Explosion, Fläche, Dauer und Leben.

**Erste Tools:** Die Zahlen gelten auf Stufe häufig. Schulter-Tools lösen pro Drücken einmal aus.

- **Raketenwerfer:** eine starke Rakete geradeaus, 60 Schaden mit mittlerer Explosion, alle 4 Sekunden.
- **Granatwerfer:** Hält man die Taste, wandert ein Zielkreis nach vorn. Beim Loslassen fliegt die
  Granate dorthin, über Einrichtung hinweg. 45 Schaden, großer Kreis, alle 5 Sekunden.
- **Schildgenerator:** Man selbst und der Mitspieler in der Nähe bekommen je einen Schild, der 35
  Schaden abfängt. Er hält 5 Sekunden, alle 12 Sekunden.
- **Sprint:** kurzer Satz in Fahrtrichtung, dabei unverwundbar. Jeder gerammte Gegner bekommt 25
  Schaden, alle 4 Sekunden.
- **Schockwelle** (später dazugekommen): Ein Ring läuft um den Roboter von innen nach außen und trifft jeden
  Gegner im Kreis einmal, 40 Schaden, Abstand bis 160, alle 6 Sekunden. Er bleibt dort, wo er ausgelöst wurde.
  Wände halten ihn auf, Einrichtung geht kaputt wie bei einer Explosion. Ein Kettenblitz pro Welle. Keywords:
  Schaden, Cooldown und Fläche. Zählt nicht zu den 8 neuen Tools aus Paket 6.13.
- **Störimpuls** (später dazugekommen): Ein Ring läuft einmal nach außen und löscht alle normalen Schüsse von Gegnern
  und Bossen, Abstand bis 240, alle 10 Sekunden. Schaden macht er nicht. Laser, Explosionen, Angriffe am Boden und was im
  Bogen geworfen wird, bleiben. Wände halten ihn auf. Mit höherer Seltenheit wird der Ring größer. Keywords: Cooldown und
  Fläche. Zählt nicht zu den 8 neuen Tools aus Paket 6.13.
- **Flammenwerfer** (später dazugekommen): Einmal drücken, dann kommt 2 Sekunden lang Feuer nach vorn, 300 weit, und folgt
  dem Zielen. 70 Schaden an jedem, der die ganze Zeit darin steht, dazu 42 durch Nachbrennen, alle 6 Sekunden. Über
  längere Zeit macht er etwas mehr Schaden als der Raketenwerfer, wenn man gut trifft. Er zündet
  von selbst an, die Erweiterung Brennen verstärkt das. Keywords: Schaden, Cooldown, Fläche und Dauer, kein Projektil.
  Zählt nicht zu den 8 neuen Tools aus Paket 6.13.
- **Panzerung:** 50 maximale Leben mehr. Beim Einbauen heilt sie um so viel, beim Ausbauen gehen sie
  wieder verloren, mindestens 1 bleibt.
- **Reparatur:** heilt nach je 5 getöteten Gegnern auf einmal 20 Leben. Es zählen die Gegner beider Spieler.
  Sie heilt höchstens bis 66 % des maximalen Lebens, auch den Mitspieler über Teilen. Wer mehr hat, behält es.

Explosionen zünden Gegner nur mit der Erweiterung Brennen an, dann aber alle im Kreis. Jedes Tool hat
ein eigenes Bild mit Animation am Roboter, dasselbe Bild liegt am Boden.

**Erweiterungen:** Sie werden in Waffen und Tools installiert und wirken auf deren
Keywords. Beispiel: Bei Projektil entsteht ein Doppelschuss. Einbauen kann man sie
nur, wo das Keyword passt. Dieselbe Erweiterung darf mehrfach in einer Waffe stecken,
die Wirkung addiert sich. Nur den Sniper gibt es höchstens einmal pro Waffe oder Tool. Alle Erweiterungen gelten für die Standardwaffe
und für Tools. Am Anfang gibt es 8: die sieben aus 3.2 und Verstärkung, die mit dem Keyword Leben auf
Panzerung, Reparatur und Schild wirkt. Weitschuss gibt es nicht mehr. Weitere kommen später.

**Sechs weitere Erweiterungen** (aus Phase 6 vorgezogen, fertig). Alle Werte stehen in `src/waffen/LIESMICH.md`.

- **Streuschuss** (Projektil): schießt einen Fächer aus 3, 5, 7 oder 9 Schüssen, je nach Seltenheit. Mit höherer Stufe
  wird er etwas breiter, die Schüsse liegen trotzdem enger. Trifft ein Fächer denselben Gegner mehrmals, macht der
  erste Treffer vollen Schaden, jeder weitere 25 %. Mit Doppelschuss kommt der ganze Fächer zweimal hintereinander.
  Dafür ist jeder Schuss 10, 15, 20 oder 25 % schwächer.
  Von selbst zielt nur der mittlere Schuss leicht mit, mit eingebautem Zielsucher oder Sniper lenken alle.
- **Splitter** (Projektil): Beim Treffer fliegen 2 bis 5 Splitter mit je 40 % Schaden weiter.
- **Kettenblitz** (Schaden): springt auf 1 bis 4 Gegner daneben über, mit 40 % Schaden.
  Splitter und Kettenblitz geben Brennen und Frost weiter, das Feuer gemessen an ihrem eigenen Schaden. Sie lösen aber selbst keine neuen Splitter oder Blitze aus.
- **Brennen** (Schaden): Das Feuer macht über 3 Sekunden zusammen 60, 75, 90 oder 105 % vom Schaden des Treffers, je nach
  Seltenheit. Feuer stapelt:
  Jeder Treffer legt einen eigenen Stapel auf, der einzeln abläuft. Was den Schaden ändert, ändert
  auch das Feuer. Trifft ein Fächer vom Streuschuss denselben Gegner mehrmals, legt der erste Treffer volles Feuer
  auf, jeder weitere 25 %. Ein Doppelschuss teilt das Feuer genauso auf seine Schüsse auf wie den Schaden.
  Die Brandspur bleibt ein einziger Stapel, egal wie lange ein Gegner darin steht.
- **Frost** (Schaden): Getroffene Gegner fahren 2 Sekunden lang 20 bis 35 % langsamer. Ihre Geschosse bleiben gleich
  schnell, und auf Bosse wirkt er nicht.
- Kettenblitz, Brennen und Frost wirken immer, wenn der Gegenstand, in dem sie stecken, Schaden macht, auch ohne
  Projektil. Beim Sprint fängt jeder Gerammte Feuer, friert und startet einen eigenen Blitz, und man sieht sie in der
  Spur. Brennschaden löst nichts aus. Auf Brandspur und Explosivfässer wirken sie nicht, auf die Drohne schon.
- **Größe** (Fläche): macht Explosionen von Raketen und Granaten und die Schockwelle 30 bis 53 % größer. Zukünftige Waffen mit Fläche
  bekommen auch das Keyword Fläche.
- **Langzeit** (Dauer): Der Schild und die Flamme des Flammenwerfers halten 40 bis 70 % länger.
- **Strahl** (Projektil, fertig): Aus jedem Schuss wird ein kurzer Strahl in der Farbe des Spielers. Er trifft sofort und
  geht durch alle Gegner bis zur Wand. Dafür macht er 30 bis 5 % weniger Schaden und hat 30 bis 5 % weniger Fläche.
  Einrichtung stoppt ihn, mit Durchschlag geht er durch 1 bis 4 Dinge. Mit Zielsucher biegt er sich zum Gegner.
  Raketen- und Granatwerfer lösen damit an jedem getroffenen Gegner eine Explosion aus, der Zielkreis fällt weg.
  Er gibt der Waffe das Keyword Fläche dazu: Größe und künftige Effekte mit Fläche wirken dann auch auf ihn.
  Er soll mit allen künftigen Projektilen funktionieren.
- **Sniper** (Projektil, fertig): 4-, 5-, 6- oder 7-facher Schaden je nach Seltenheit, dafür auf jeder Stufe 70 % weniger
  Schüsse, Tools laden entsprechend länger. Schnellfeuer wirkt nur auf die gebremste Schussrate und hebt die Bremse nicht
  auf. In jede Waffe und jedes Tool passt nur einer, ein zweiter kann den ersten nur ersetzen.
  Er zielt zusätzlich mit, häufig so stark wie ein häufiger (grauer) Zielsucher, jede Stufe nur minimal mehr.

**Neun weitere Erweiterungen** (fertig). Sie zählen zusätzlich zu den 10 neuen Erweiterungen aus Paket 6.14. Alle Werte
stehen in `src/waffen/LIESMICH.md`.

- **Ladung** (Cooldown): Schulter-Tools haben 1 bis 4 Ladungen mehr, sie laden nacheinander auf. Die Standardwaffe spart in
  Feuerpausen 2 bis 8 Schüsse an und feuert sie dreimal so schnell ab. Kleine Punkte am Slot zeigen, was bereit ist.
- **Gedränge** (Fläche): 15 bis 26 % mehr Schaden pro weiterem Gegner, der gleichzeitig getroffen wird, ohne Grenze.
  Bei der Schockwelle zählen beim Auslösen alle im Kreis. Beim Störimpuls verkürzt jeder gelöschte Schuss die Ladezeit
  um 3 bis 5 %, höchstens auf die Hälfte.
- **Explosiv** (Projektil): Jeder Aufprall löst zusätzlich eine Explosion mit 18 bis 33 % Schaden aus und zerstört
  Einrichtung im Kreis. Gibt die Keywords Explosion und Fläche dazu. Raketen und Granaten explodieren zweimal zugleich.
  Mit Durchschlag knallt es bei jedem Getroffenen, am selben Gegner zählt nur die erste Explosion voll, jede weitere 25 %.
- **Nachbeben** (Explosion): Eine halbe Sekunde später folgt am selben Ort eine Explosion mit 40 bis 70 % Schaden.
  Mehrere beben nacheinander.
- **Streubombe** (Explosion): 3 bis 6 kleine Bomben fliegen gleichmäßig rundum, jede macht 25 % Schaden im halben Kreis.
  Mit Nachbeben beben auch sie nach.
- **Implosion** (Explosion): zieht Getroffene 40 bis 70 % des Wegs zur Mitte, zähe Gegner halb so weit, Bosse nicht.
  Angriffe unterbricht sie nicht. Auch Nachbeben und kleine Bomben ziehen.
- **Nachladen** (Dauer): Jeder besiegte Gegner verlängert den Schild um 1 bis 1,75 Sekunden, ohne Grenze. Es zählen die
  Gegner beider Spieler. Der Flammenwerfer brennt genauso länger, aber höchstens doppelt so lang.
- **Notfall** (Leben): Unter 35 % Leben sind Schild und Reparatur 80 bis 140 % stärker. Mit Panzerung bekommt man dann 25
  bis 44 % weniger Schaden. Beim Schild zählt das Leben jedes Spielers für sich.
  In die Panzerung passt nur ein Notfall, in Schild und Reparatur mehrere.
- **Teilen** (Leben): Der Mitspieler bekommt 15 bis 45 % von Reparatur und Panzerung dazu, und sein Schild hält so viel
  mehr aus. Der Träger behält alles. Allein gespielt kommt Teilen nicht vor.

Erweiterungen kann man wieder aus einem Slot entfernen, aber dann sind sie
verloren.

**Funde:** Waffen, Tools und Erweiterungen bekommt man im Run von Gegnern, aus
Kisten und von Bossen. Jeder Spieler kann Gegenstände einsammeln und wieder fallen
lassen, man muss sich also absprechen.

**Woher Funde kommen:** Pro Level etwa 20 für beide zusammen, 5 aus Truhen und 15 von
Gegnern. Zähe Gegner lassen öfter etwas fallen als schwache. Normale Kisten sind leer.
Vier Fünftel der Funde sind Erweiterungen, ein Fünftel Tools. Hat ein Level mehr Gegner, sinkt die
Chance pro Gegner, es werden aber etwas mehr Funde: in Level 6 etwa 25 statt 20, in Level 9 etwa 28.

**Truhen:** Sie sind verriegelt, bis alle Wellen im Schatzraum besiegt sind. Dann öffnet
man sie mit der Aufheben-Taste.

**Chancen:** Seltenes ist am Anfang deutlich seltener und wird mit jedem Level gleichmäßig
wahrscheinlicher. Legendäres gibt es erst ab dem zweiten Abschnitt, also ab Level 4. Bis
Level 9 steigen die Chancen genauso weiter. In Truhen gibt es ab Level 8 nichts Häufiges mehr.

| Quelle | Level | häufig | selten | meisterlich | legendär |
|---|---|---|---|---|---|
| Gegner | 1 | 88 % | 11 % | 1 % | 0 % |
| Gegner | 6 | 45 % | 35 % | 15 % | 5 % |
| Gegner | 9 | 17 % | 49 % | 23 % | 10 % |
| Truhen | 1 | 70 % | 26 % | 4 % | 0 % |
| Truhen | 6 | 20 % | 40 % | 28 % | 12 % |
| Truhen | 9 | 0 % | 34 % | 42 % | 24 % |

**Einzigartige Funde:** 4 bis 5 pro Run, nur aus Truhen und von Bossen. In den Abschnitten 1 und 2 liegt sicher je einer in
einer Truhe, und je einer kommt vom Boss zu seinen anderen Funden dazu. In Abschnitt 3 liegt mit 50 % Chance noch einer in
einer Truhe. In der Truhe ersetzt er den normalen Fund.

**Bosse:** Ein besiegter Boss lässt zwei Erweiterungen fallen, nie Tools. Beim ersten Boss ist jede zu
70 % selten und zu 30 % meisterlich, nichts ist legendär. Beim zweiten sind es 40 % selten, 50 % meisterlich und
10 % legendär, beim dritten 10 %, 60 % und 30 %. Der letzte Boss des Runs lässt vorerst
nichts fallen, weil der Run dann gewonnen ist. Tauchen in einem
Bosskampf normale Gegner auf, lassen sie nur Heilung fallen, keine anderen Funde. Das gilt für alle Bosse.

Lässt man eine Waffe oder ein Tool fallen, bleiben die eingebauten Erweiterungen
darin. Fallen lassen kann man nur im Umbau-Menü, also wenn man gerade etwas aufhebt.

**Funde am Boden:** Jeder Fund hat sein eigenes Bild und leuchtet etwas in der Farbe seiner
Seltenheit, das sieht man auch von weitem. Name und Aufheben-Taste stehen erst klein am Fund,
wenn man in Reichweite ist.

**Aufheben:** Man fährt hin und drückt eine Taste. Daneben steht, was es ist. Eine
Erweiterung baut man beim Aufheben sofort ein und wählt dabei die Waffe oder das Tool
aus, ein Gepäck gibt es nicht. Sind alle passenden Slots voll, tauscht man: Ein altes
Tool fällt samt Erweiterungen auf den Boden, eine alte Erweiterung ist verloren.

**Schultern:** Dasselbe Tool darf in beiden Schultern stecken. Ob ein neues Tool nach links
oder rechts kommt, wählt der Spieler, auch wenn beide leer sind. Im Umbau-Menü kann man
Tools zwischen links und rechts umstecken, die Erweiterungen bleiben drin.

**Aussehen:** Leere Slots sind flache, leere Halterungen. Jedes Tool sieht man am
Roboter. Die Lichter haben auf allen Modulen feste Plätze: ein größeres für die Seltenheit und
daneben eine Reihe kleiner Lichter für die Erweiterungen, jedes in der Farbe seiner Seltenheit.
Beim Einbauen blitzt der Slot kurz auf, mit Funken.

**Umbauen:** Das Umbau-Menü hat keine eigene Taste. Es öffnet sich immer, wenn man etwas
aufhebt, auch wenn der Mitspieler es fallen gelassen hat. Solange es offen ist, pausiert
das Spiel für beide. Beide bauen gleichzeitig um, jeder auf seiner Bildschirmhälfte, und es geht
weiter, wenn beide fertig sind. Allein oder wenn der andere tot ist, reicht einer.

- Man darf auch schließen, ohne einzubauen. Der Fund bleibt dann liegen.
- Den Fund kann man dem Mitspieler geben.
- Der eigene Roboter steht groß am Rand, daneben die vier Slots übereinander. Eine gelbe Linie
  führt vom ausgewählten Slot zu seiner Stelle am Roboter.
- Werte stehen als vorher und nachher da, Besseres grün, Schlechteres rot.
- Geht eine Erweiterung verloren, muss man die Taste eine halbe Sekunde halten.
- Tasten: A oder F einbauen, X oder R ablegen und ausbauen, Y oder G geben, L1/R1 oder Q/E
  umstecken, B oder Enter fertig. Mit der Maus geht es auch.

**Anzeige im Spiel:** Über jedem Lebensbalken stehen zwei flache Felder für die Schultern, zusammen so
breit wie der Balken. Beim Laden füllen sie sich von links nach rechts, ohne Zahl, am Ende blitzt es.

**Leben der Bosse:** Bei allen Bossen steht oben in der Mitte ein großer Lebensbalken mit dem Namen
des Bosses. Hat der Boss Phasen, sieht man am Balken, wo die nächste beginnt. Zu zweit hat jeder Boss
60 % mehr Leben als allein. Beides gilt für alle Bosse und muss vor einem Bosspaket nicht mehr
gefragt werden. Den Balken malt der Bereich `kern` für alle Bosse, kein Boss malt einen eigenen.

**Mögliche Bosse:** Der Kerkermeister und die Zentrale sind beide mögliche Bosse für das Ende von
Abschnitt 1, der Zufall wählt. Später hat jedes Biom zwei mögliche Bosse, und welcher kommt, ist
ebenfalls Zufall. Solange die neuen Biome fehlen, kommen in Abschnitt 1 und 2 beide in zufälliger
Reihenfolge und in Abschnitt 3 einer davon noch einmal.

**Erster Boss, Der Kerkermeister:** Ein Kampfbot mit einer großen Laserkanone auf dem Rücken, in einem
offenen Hangar von einem Bildschirm Größe. Sind alle aus dem Aufzug, springt er von oben herein.

- **Drohnen** aus blankem Metall umkreisen ihn, allein 4, zu zweit 7. Sie schießen schmale Laserstrahlen,
  die wie der Laser des Bosses funktionieren, höchstens 2 gleichzeitig mit je 20 Schaden, und heilen
  zwischendurch den Boss mit einem grünen Strahl. Jede hält 40 Leben aus und kommt 15 Sekunden nach
  ihrem Tod durch ein Rolltor wieder. Etwa jede achte lässt Heilung fallen.
- **Laser:** Eine breite rote Bahn am Boden folgt beim Laden einem zufälligen Spieler, die letzten
  0,35 Sekunden steht sie fest. Dann geht ein Strahl bis zur Wand und macht 60 Schaden. Beim Laden summt es
  hörbar lauter, das ist eine Ausnahme von der Regel zu den Warntönen.
- **Bewegung:** Steht er, dreht sich nur die Kanone, der Körper nie. Er bewegt sich nur durch Sprünge.
  Animationen und Geräusche sollen Schwere und Gewicht vermitteln.
- **Leben und Heilung:** Der Kampf dauert mit mittlerer Ausrüstung allein etwa 2 Minuten, zu zweit etwa 1,5.
  Die Heilung der Drohnen soll spürbar sein, aber nie unüberwindbar. Zahlen in `src/boss1/zahlen.js`.
- **Sprung:** immer auf den weiter entfernten Spieler. Der Boss wird größer und verschwindet, die Drohnen mit ihm.
  Hebt er ab, erscheint der Umriss am Boden und steht sofort fest, 0,5 Sekunden später landet er. Darin gibt es 40 Schaden, knapp daneben wird man weggestoßen.
  Danach schießt er ein- oder zweimal und springt wieder.
- **Phase 2** beginnt bei halbem Leben: Er feuert an die Decke, und nach einem Warnkreis fallen 4 bis 6 Trümmer mit je
  20 Schaden. Sie versperren den Weg und halten Schüsse auf, aber nicht den Laser. Nur der Boss zerbricht sie.
  Sind alle weg, springt er noch zweimal und feuert dann wieder an die Decke. Es sind so viele
  Drohnen wie vorher, und sie kommen nach drei Vierteln der Zeit wieder. Der Laser feuert dreimal direkt nacheinander, der Sprung ist schneller, und geheilt wird
  höchstens bis zur Hälfte.
- **Ende:** Er springt an die obere Wand und explodiert. Durch das Loch geht es statt mit einem Aufzug
  weiter. Dahinter sieht man das nächste Biom, jedes Biom bringt dafür ein eigenes Bild mit. Kommt danach noch
  einmal die Basis, liegt dort ein dunkler Gang.

**Zweiter Boss, Die Zentrale:** Ein riesiges Computerhirn in einem Glastank, fest in der Mitte der
Sendehalle. Die Halle ist achteckig, mit Monitoren an den Wänden und einem Boden aus Leuchtplatten.

- **Angriffe:** Salven im Wechsel mit Geschosskreisen und Spiralen, dazu Bodenmuster: Schachbrett und
  Ringe, in Phase 2 auch Streifen und Tortenstücke.
- **Bodenplatten** füllen sich als Countdown mit Rot und machen dann Schaden. Es sind immer etwa gleich
  viele sicher wie gefährlich, und man hat genug Zeit, auf eine sichere zu kommen.
- **Phase 2** beginnt bei halbem Leben. Dann wird alles dichter.
- **Störbot:** kommt bei 50 % und bei 20 % Leben und flieht langsam vor den Spielern. Seine Blitzstrahlen
  machen beide beim Fahren 35 % langsamer, und die Halle wird violett. Die Steuerung selbst bleibt normal.
  Ist er oder der Boss besiegt, fahren beide wieder mit vollem Tempo.
- Der Kampf dauert etwa 2 Minuten. Andere Gegner gibt es darin nicht.

**Seltenheit:** Wie viele Erweiterungen hineinpassen, hängt von der Seltenheit der
Waffe oder des Tools ab:

| Seltenheit | Slots für Erweiterungen |
|---|---|
| häufig | 2 |
| selten | 3 |
| meisterlich | 4 |
| legendär | 5 |
| einzigartig | 3, der Infuser keine |

Seltenere Waffen und Tools haben außerdem bessere Werte. Auch Erweiterungen haben
diese Seltenheitsstufen, seltene wirken stärker.

**Einzigartige Gegenstände** (Roberts Seite, fertig): Eine eigene Stufe mit eigenen Gegenständen, die es in keiner anderen gibt.
Sie sind ganz türkis getönt, und ein weißer verpixelter Schimmer läuft schräg darüber. Jeden gibt es höchstens einmal pro
Run, für beide Spieler zusammen.

- **Zeitstopp** (Schulter; Cooldown, Dauer): Alles steht 3 Sekunden lang, auch Bosse, nur die Spieler nicht. Geht alle 25
  Sekunden und lädt erst nach dem Stopp. Schüsse hängen in der Luft und fliegen danach los. Auch Strahl, Sprint, Flammenwerfer und
  Schockwelle wirken erst danach. Andere Tools laden weiter. Mit Nachladen verkürzt jeder Gegner, der in den 3 Sekunden
  danach stirbt, die Ladezeit, höchstens auf die Hälfte. Mit Ladung geht der nächste erst nach 3 Sekunden normaler Zeit.
- **Tankmode** (Schulter; Cooldown): Der Roboter baut sich in 0,4 Sekunden zum Panzer mit breiten Ketten um und genauso schnell
  wieder zurück. Beim Umbau steht er still und schießt nicht. Raus kommt man jederzeit, wieder hinein erst nach 5 Sekunden.
  Als Panzer fährt er halb so schnell, hat aber 50 % mehr Feuerrate und 25 % mehr Schaden, auch mit dem anderen
  Schulter-Tool. Die Standardwaffe läuft bei jedem Zielen erst 0,6 Sekunden an. Sprint geht im Tankmode nicht.
- **Infuser** (Rücken; keine Keywords und keine Slots): Alte Dampftechnik mit Schlauch und Pumpe. Je weniger Leben, desto
  schneller fährt der Roboter und desto mehr Schaden machen alle seine Angriffe. Ab 20 % Leben ist es am stärksten, mit 30 %
  mehr Tempo und 75 % mehr Schaden. Pumpe und Schlauch laufen dann auch schneller, und es dampft mehr.
- **Spiegeln** (Erweiterung; Projektil): Alles, was nach vorn fliegt, fliegt auch nach hinten, mit 60 % Schaden und allen
  anderen Erweiterungen. Es kommt hinten aus demselben Rohr, auf derselben Seite. Granaten fliegen genauso weit nach hinten.
- **Standardisierung** (Erweiterung; braucht Cooldown und Schaden, nur Schulter): Die Ladezeit ist ein Drittel kürzer, und das
  Tool löst beim Zielen von selbst aus, sobald es bereit ist. Die Schockwelle löst immer aus. Der Sprint fährt in
  Zielrichtung, die Granate fliegt auf den Gegner, auf den man zielt. Die Schultertaste macht nichts mehr.
- **Kernschmelze** (Erweiterung; Explosion, gibt Dauer): Statt der Explosion bleibt 3 Sekunden lang eine Fläche in der Farbe des
  Spielers liegen. Sie macht zusammen doppelt so viel Schaden, und überlappende Flächen zählen voll. Mit Nachbeben kommt danach
  am selben Ort noch eine.

Die Standardwaffe schießt 3 Mal pro Sekunde mit je 10 Schaden, bis 200 Pixel
außerhalb des Bildschirms und mit ganz leichter Streuung. Sie zielt von sich aus leicht mit,
so stark wie ein häufiger (grauer) Zielsucher. Eingebaute Zielsucher verstärken das. Sie beginnt mit 3 Slots und erhält nach jedem
Boss automatisch einen dazu, sofort nach dem Sieg. So passen die Erweiterungen, die er fallen lässt, gleich hinein.

**Ablauf eines Runs:**

- Ein Run besteht aus drei Spielabschnitten und dauert etwa 60 bis 75 Minuten.
- **Vorerst** spielen alle drei Abschnitte in der Basis, bis die neuen Biome fertig sind. Solange es
  noch keinen Endboss gibt, ist der Run nach dem dritten Boss gewonnen.
- Der erste Abschnitt ist eine Sci-Fi-Basis. Der zweite ist immer das Biom von Robert
  (Level 4 bis 6), der dritte immer das Biom von Naduos (Level 7 bis 9).
- Jeder Abschnitt besteht aus 3 Einzelleveln und endet mit einem
  Bosskampf.
- Nach jedem Boss bekommt jeder Spieler drei zufällige Verbesserungskarten und wählt eine
  davon. Das kostet nichts. Die Karten bringen nur besondere Effekte, die die Spielweise
  verändern, keine einfachen Werte.
- **Verbesserungskarten:** Etwa 2 Sekunden nach dem Tod des Bosses stehen beide mit vollen Leben da, dann
  hält das Spiel an. Beide wählen gleichzeitig, jeder auf seiner Bildschirmhälfte und aus seinen eigenen
  drei Karten. Beide dürfen dieselbe nehmen. Bis dahin nimmt kein Spieler mehr Schaden. Nach dem letzten
  Boss gibt es keine Karten.
- **Erste Karten:** Vorerst sind es nur vier, weitere kommen in Phase 6.
  - Notfallkern: überlebt einmal pro Level einen tödlichen Treffer, mit 25 Leben und 2 Sekunden Schutz.
  - Brandspur: Feuer hinter dem Roboter, liegt 2 Sekunden, 10 Schaden pro Sekunde, nur an Gegnern.
  - Drohne: kreist um den Roboter und zielt selbst. Sie schießt dieselben Schüsse wie die Hauptwaffe ihres Spielers,
    mit 50 % weniger Schaden und 50 % weniger Schussfrequenz. Alle Erweiterungen der Hauptwaffe zählen mit.
  - Speed-Boost: fährt dauerhaft 25 % schneller.
- Boss-Arenen sind fest gebaut, jeder Boss hat seine eigene. Man kommt in einem Aufzug an. Ist
  der Boss besiegt, öffnet sich ein zweiter Aufzug, der ins nächste Level fährt, sobald alle
  Lebenden drin stehen. Nach dem letzten Boss gibt es keinen, dann ist der Run gewonnen.
- Nach einem Run bleiben nur Rekorde erhalten, stärker wird man dadurch nicht.
- **Länger gewordener Run:** Kommt ein Abschnitt oder der Endboss dazu, wird der alte schnellste Sieg
  gelöscht. Weitestes Level und besiegte Gegner bleiben.
- **Rekorde:** schnellster Sieg, weitestes Level und die meisten besiegten Gegner in einem Run.
  Allein und zu zweit zählt getrennt. Pausen zählen bei der Zeit nicht mit.
- **Sieg:** Etwa 3 Sekunden nach dem Tod des letzten Bosses ist der Run gewonnen. Solange nimmt
  kein Spieler mehr Schaden.
- **Pause:** Start am Controller oder Esc auf der Tastatur hält das Spiel an. Jeder der beiden
  kann es mit derselben Taste fortsetzen.
  Im Pausemenü gibt es Weiter, Statistik, Einstellungen, Neuer Run und Ins Menü. Bevor ein Run abgebrochen
  wird, fragt das Spiel nach. Ein abgebrochener Run zählt für keinen Rekord.
- Ein Einzellevel ist geschafft, wenn beide Spieler im Aufzug am Ausgang stehen und
  im letzten Raum kein Gegner mehr lebt. Ist einer tot, reicht der andere.
- **Andere Biome:** Der Übergang ins nächste Level muss kein Aufzug sein, es kann auch ein Durchgang oder
  ein Tor sein. Wie er aussieht und wie man im Biom ankommt, entscheidet jedes Biom selbst. Hinein müssen
  überall alle Lebenden, und im letzten Bereich davor darf kein Gegner mehr leben.
- **Abfahrt:** Die Aufzugtür geht zu, das Bild wird dunkel und im neuen Level wieder
  hell. Dabei läuft alles weiter, aber die Spieler nehmen keinen Schaden.
- **Lampen am Aufzug:** eine pro lebendem Spieler. Sie sind rot, solange im letzten Raum
  Gegner leben, danach leuchtet jede, sobald ihr Spieler im Aufzug steht.
- **Abschnitte:** Am Anfang von Level 1, 4 und 7 steht kurz groß der Name des Bioms über der Levelnummer, in der
  Basis "Die Basis". Vorher verrät ihn das Spiel nicht. Beim Endboss steht in Pausemenü, Endscreen und Rekorden
  "Endboss".
- **Levelnummer:** am Levelanfang kurz groß in der Mitte, danach klein unter der Minimap.
  Die Level zählen durch, von 1 bis 9. In der Arena steht dort der Name des Bosses.
- Ganz am Schluss kommt zusätzlich zu den drei Bossen ein Endboss. Es gibt zwei mögliche, einen von
  Robert und einen von Naduos, jeder mit eigener fester Arena, und der Zufall wählt. Nach dem dritten
  Boss geht es direkt zu ihm, mit vollen Leben, Karte und Verbesserung wie nach jedem Boss. Nur einen
  Waffen-Slot gibt es vor ihm nicht mehr, die Standardwaffe bleibt dort bei 5 Slots.
- **Automatische Verbesserungen (Phase 6):** Nach jedem Boss bekommen beide fest etwas mehr maximale
  Leben und etwas mehr Regeneration pro 5 besiegte Gegner, zusätzlich zur Karte und zum Waffen-Slot.

**Maps:** Die Maps werden prozedural generiert. Ihr Aufbau ist unterschiedlich, je
nach Biom oder Karte. In der Basis sind es Räume mit Gängen, die Räume können
unterschiedlich groß sein.

**Maps der Basis:**

- **Räume:** 12 bis 15 pro Level, von einem halben Bildschirm bis zu zwei Bildschirmen groß.
- **Raumformen:** rechteckig, L-förmig, rund, elliptisch und trichterförmig. Wo es
  zwischen zwei Wänden zu eng für einen Roboter wird, ist keine Tür. Man bleibt dort
  stehen und kann wieder herausfahren.
- **Wege:** Es gibt einen Hauptweg. Abzweigungen können zum Hauptweg zurückführen,
  müssen aber nicht.
- **Ausgang:** Der Aufzug ist direkt an den Raum angeschlossen, der vom Start am
  weitesten entfernt ist.
- **Gänge:** unterschiedlich breit. In manchen muss man hintereinander fahren, in
  andere passen 5 Roboter nebeneinander. Manche sind gerade, manche haben runde
  90-Grad-Kurven, andere eckige 90-Grad-Winkel oder Kreuzungen.
  Sie sind kurz, und auch in Gängen können Gegner stehen.
- **Start:** Das erste Level beginnt immer in einem Gefängnis. Die Spieler starten in
  verschiedenen Zellen, die bereits geöffnet sind. Gegner kommen erst ab dem
  zweiten Raum.
- **Aufzüge:** Alle weiteren Level beginnen in einem Aufzug. Er führt direkt in einen
  Raum, in dem schon Gegner sind. Der Ausgang ist immer ein Aufzug.
- **Raumtypen:** Gefängnis, Lagerraum, Computerraum, Schatzraum, Fabrikanlage,
  Kommandozentrale, Waffenlager und Aussichtsplattform. Danach richtet sich, was in
  den Räumen steht. Schatzraum, Kommandozentrale und Aussichtsplattform gibt es je
  einmal pro Level, die anderen mehrfach. Der Schatzraum liegt immer abseits vom
  Hauptweg.
- **Gefängnis:** immer rechteckig mit Zellen an den Wänden. Größe, Zahl der Zellen und
  die Zellen der Spieler wechseln. Nur diese beiden stehen offen, die anderen sind
  verschlossen und leer. Schüsse fliegen durch die Gitter hindurch.
- **Einrichtung:** Lager und Fabrik sind voll, die Aussichtsplattform ist locker
  eingerichtet, alle anderen mittel. In breiten Gängen stehen ab und zu Kisten oder Fässer am
  Rand. Truhen stehen im Schatzraum.
- **Zerstören:** Alles geht kaputt außer Reaktor, Presse, Kartentisch, Förderband, Fenster,
  Truhen und Zellengittern. Nur Schüsse der Spieler und Explosionen beschädigen Einrichtung.
  Leichtes hält 2 Schüsse aus (Fässer, Munition, Sessel, Fernrohr), Mittleres 5 (Kisten,
  Pritsche, Konsole, Waffenständer), Schweres 10 (Regal, Serverschrank, Tank, große
  Kiste). Über Pritsche und Sessel fliegen Schüsse hinweg.
- **Explosionen:** Munition macht 20 Schaden, rote Fässer 30 und Tanks 45, auch der
  Kreis wird größer. Sie verletzen alle, auch die Spieler, und auch dann, wenn der Mitspieler
  geschossen hat.
- **Förderbänder:** schieben Spieler und Gegner langsam mit, man kann dagegen anfahren.
- **Türen:** In 2 bis 3 Räumen pro Level schließen sich die Türen, aber erst, wenn beide
  Spieler drin sind. Erst dann tauchen die Gegner auf. Die weiterführende Tür ist
  von Anfang an zu, damit man nicht einzeln hindurchgehen kann. Lebt nur noch einer
  oder spielt man allein, reicht dieser eine. Sind alle Gegner besiegt, gehen die
  Türen auf und bleiben offen.
- **Türräume:** Der Schatzraum und der letzte Raum vor dem Aufzug sind immer welche, einen
  dritten wählt manchmal der Zufall, nur nie das Gefängnis. Vorher erkennt man sie nicht. Kommt man
  über einen Rundweg von hinten, geht die Tür dort auf und die anderen bleiben zu.
  Geschlossene Türen halten Schüsse und Explosionen auf.
- **Wellen:** In Türräumen kommen 1 bis 3 Wellen mit je 2 bis 5 Gegnern, im Schatzraum 2 bis 4.
  Die nächste kommt, wenn die vorige besiegt ist. Sie tauchen im ganzen Raum verteilt auf.
- **Auftauchen:** Schützen kommen per Teleport mit Lichtkreis, Schläger aus festen Bodenluken,
  Springer von der Decke und Explodierer aus Luken oder von der Decke. Man sieht es etwa eine
  Sekunde vorher. Nur eine Landung von der Decke macht Schaden (10), sonst wird man weggeschoben.
- **In anderen Biomen:** Jedes Biom entscheidet selbst, wie viele Türräume es hat und wo, auch gar keine. Seine
  Gegner können auf eigene Art auftauchen, mit etwa einer Sekunde Warnung.

**Minimap:** Sie liegt oben rechts und zeigt nur Räume, in denen man schon war. Die
Verbindungen aus diesen Räumen heraus sieht man in dunkel, die nächsten Räume aber
noch nicht. Im Spiel selbst sieht man alles, was auf dem Bildschirm ist.
Sie ist halb durchsichtig, etwa ein Sechstel des Bildschirms breit und zeigt einen
Ausschnitt von etwa zwei Räumen in jede Richtung um die Spieler. Räume haben ihre
echte Form und erscheinen, sobald ein Spieler darin war. Gänge sieht man dunkel bis
zum nächsten Raum und hell, wenn man hindurchgefahren ist. Markiert sind beide
Spieler und der Ausgang, sobald man in seinem Raum war. Gegner sind kleine rote Punkte: Man
sieht alle in dem Raum oder Gang, in dem gerade ein Spieler ist. In anderen Biomen gilt
dasselbe für jedes Gebiet, egal welche Form es hat. Gehen zwei Räume offen ineinander über, etwa
Schluchten, sieht man auch die Gegner von nebenan, sobald sie im Bild oder knapp daneben sind.

**Große Karte:** Select am Controller oder Tab öffnet sie, noch einmal drücken schließt sie. Das Spiel
läuft dabei weiter. Sie liegt halb durchsichtig über dem ganzen Bildschirm und ist immer gleich groß,
doppelt so groß wie die Minimap. Passt alles, was man schon kennt, auf den Bildschirm, steht es in der
Mitte. Sonst steht der Spieler in der Mitte und die Karte fährt mit: online der eigene, an einem
Bildschirm die Mitte zwischen beiden. Die Minimap ist solange ausgeblendet. Zusätzlich zur Minimap zeigt sie Funde und Reparaturen, die dort liegen, wo schon jemand
war: Raute für eine Erweiterung, Dreieck für ein Tool oder eine Waffe, beide in der Farbe der
Seltenheit, und Schraubenschlüssel für eine Reparatur. Eine kleine Legende erklärt nur diese drei. An
einem Bildschirm gilt sie für beide, online sieht sie nur, wer sie öffnet. Beim Boss gibt es keine.

**Erste Gegner:** Zum Testen drei Typen, in der Basis sind alle drei Roboter:
Nahkampf, Fernkampf und einer, der nahe kommt und dann explodiert. Die Explosion
verletzt auch andere Gegner.

**Nahkämpfer:** Es gibt zwei Arten, jede in drei Stärken. Der Schläger holt sichtbar
aus und schlägt dann zu. Der Springer stürmt aus kurzer Entfernung schnell nach vorn
und macht danach eine kurze Pause. Gegner greifen an, sobald sie auf dem Bildschirm
sind. Ist ein Spieler in ihrem Raum oder Gang, kommen sie schon von
bis zu 200 Pixel außerhalb, an jeder Seite gleich weit. Vorher stehen sie still. Wird ein
wartender Gegner getroffen, wacht nur er auf. Schützen schießen erst, wenn sie im Bild sind.

| Stärke | Leben | Schaden | Tempo |
|---|---|---|---|
| schwach | 30 | 10 | 280 |
| mittel | 50 | 15 | 240 |
| zäh | 100 | 25 | 170 |

**Eigenbeschuss:** Die Spieler können sich nicht gegenseitig treffen.

**Geschosse:** Schüsse der Gegner fliegen höchstens bis zum Bildschirmrand, die der Spieler
an jeder Seite 200 Pixel weiter. Wände stoppen Geschosse, außer ein Modifier sagt etwas
anderes. Alle Waffen mit Geschossen und die Drohne reichen so weit, nur der Zielkreis des
Granatwerfers bleibt im Bild. Reichweite ist kein Wert und kein Keyword.

**Leben:** Jeder Spieler hat 100 Leben. Die großen Lebensbalken stehen mit Zahl am
unteren Bildschirmrand, Spieler 1 links und Spieler 2 rechts. Ihre Farbe geht von
Grün über Gelb zu Rot. Später können Upgrades oder Items die Leben erhöhen.

**Treffer:** Nach einem Treffer ist ein Spieler eine halbe Sekunde unverwundbar.
Solange blinkt der Roboter, und der Controller vibriert kurz. Der Bildschirm wackelt
nicht. Am Anfang jedes Levels ist jeder 3 Sekunden unverwundbar. Trifft er selbst
einen Gegner, sind es nur noch 0,5 Sekunden, und das gilt für jeden einzeln.

**Ziel:** Bis zum Endboss überleben, stark genug werden und ihn besiegen.

**Tod:** Stirbt ein Spieler, kann der andere noch den Ausgang erreichen. Im
nächsten Level lebt der gestorbene Spieler wieder, beginnt aber mit halben Leben.
Sind beide tot, ist der Run verloren. Wer überlebt, behält sein restliches Leben.
Seine Ausrüstung behält man auch nach dem Tod.

Beim Tod explodiert der Roboter, ohne jemanden zu verletzen, und sein Wrack bleibt bis
zum nächsten Level liegen. Der tote Spieler schaut nur zu. Später gibt es verschiedene
Todesanimationen, je nachdem, durch welchen Gegner oder welche Waffe man gestorben ist.

**Startmenü:** Spielen, Rekorde und Einstellungen. Im Hintergrund sitzen beide Roboter in ihren
Gefängniszellen. Wer "Spielen" wählt, ist Spieler 1, und sein Roboter bricht aus. Der zweite
bricht aus, sobald der andere mit A oder der Leertaste dazukommt. Start oder Enter beginnt den
Run, auch allein. Mitten im Run kann niemand neu einsteigen.

**Einstellungen:** Lautstärke, Vibration und Vollbild, im Startmenü und im Pausemenü.

**Alle Menüs** bedienen beide gemeinsam, mit Controller, Tastatur oder Maus.

**Statistik:** Im Pausemenü und auf dem Endscreen sieht man pro Spieler, wie viel Schaden jede Waffe im
Run gemacht hat, eine Zeile pro Waffenart. Drohne und Brandspur haben eigene Zeilen. Jede Waffe lässt sich
nach Grundschaden und Erweiterungen aufschlüsseln. Es wird gemessen, nicht geschätzt:

- Zusätzliche Treffer durch Streuschuss, Durchschlag oder Strahl gehören der Erweiterung. Was sie abschwächt,
  wird bei ihr abgezogen, auch die selteneren Schüsse beim Sniper. Sie kann also im Minus stehen.
- Verstärker bekommen auch das Plus an Feuer und Blitzen. Wirken mehrere zugleich, teilen sie es sich nach Stärke.
- Zielsucher, Frost und Implosion machen keinen Schaden und tauchen nicht auf.

**Endscreen:** Nach Sieg oder Niederlage steht alles still. Man sieht Zeit, wie weit man gekommen
ist, besiegte Gegner und neue Rekorde. Dazu für jeden Spieler besiegte Gegner, Schaden gemacht,
Schaden genommen, Tode und den Roboter mit seiner Ausrüstung. "Neuer Run" startet sofort mit
denselben Spielern, "Ins Menü" führt zum Startmenü.

**Heilung:** Nach jedem Boss heilt man auf volle Leben, auch ein Spieler, der im
Bosskampf gestorben ist. In den Leveln liegen außerdem Heilgegenstände, und auch
Gegner können welche fallen lassen. Man fährt einfach darüber und bekommt sofort 25 Leben,
bei vollen Leben bleiben sie liegen. Pro Level liegen 2 in Räumen, dazu lässt etwa jeder
18. Gegner einen fallen.
Heilung zum Aufheben sieht aus wie ein Schraubenschlüssel. Sie steckt außerdem in
Werkzeugkisten, die rot und gut erkennbar sind. Man zerschießt sie, 1 steht in jedem Level.

**Steigerung:** Je weiter man kommt, desto wahrscheinlicher findet man seltene
Gegenstände und Erweiterungen, und desto stärker sind die Gegner: Sie bekommen im Lauf des
Runs mehr Leben und minimal mehr Schaden, und es werden mehr. Level 1 hat etwa 60 Gegner, Level 6
doppelt so viele, dazwischen steigt es gleichmäßig in Räumen, Gängen und Wellen. Die Zahl der
Wellen bleibt gleich. Später kommen noch weitere
Gegnerarten dazu.

- Bis Level 6 steigen die Leben gleichmäßig auf das Doppelte und der Schaden um 20 %.
- Zu zweit haben normale Gegner 30 % mehr Leben als allein, auch wenn ein Spieler gerade tot ist.
- Ab Level 4 haben sie einen dunkelvioletten Panzer statt eines rostroten.
- In Level 7 bis 9 (Phase 6) steigen Zahl, Leben und Schaden der Gegner und die Fundchancen genauso weiter.
- Heilung lässt weiter etwa jeder 18. Gegner fallen, bei mehr Gegnern gibt es also mehr.

**Sound:** Retro-Stil mit kantigen Tönen wie aus alten Konsolen, alles im Code gerechnet.
Alle Schüsse, Explosionen und einmaligen Ereignisse haben ein Geräusch. Die Standardwaffe ist
leise, und die beiden Spieler klingen verschieden hoch. Man hört, ob etwas links oder rechts
passiert, neben dem Bildschirm wird es leiser. Warntöne gibt es nur vor Explosionen, nicht vor
anderen Angriffen. Die Lautstärke stellt man im Startmenü
und im Pausemenü von 0 bis 10 ein.

**Kamera:** Ansicht von oben (Top-Down). Die Kamera scrollt mit, ihr Mittelpunkt
liegt zwischen beiden Spielern. Man kann den Bildschirm nicht verlassen. Um
weiterzukommen, müssen also beide in dieselbe Richtung gehen. Ist ein Spieler tot,
folgt die Kamera dem lebenden. Zielen beide in eine ähnliche Richtung (bis 45 Grad
Unterschied), schwenkt die Kamera weich um 17,5 % der Bildschirmgröße dorthin voraus,
bei nur einem Spieler in seine Zielrichtung. Ohne Zielen geht sie zurück zur Mitte.
Sind beide weit auseinander, schwenkt sie nur so weit, dass beide im Bild bleiben.

**Technik:** Das Spiel läuft in einer HTML-Datei. Der Code wird in vielen kleinen
Dateien geschrieben und automatisch zu dieser einen Datei zusammengebaut.

**Online:** Kommt in Phase 5, der Code ist von Anfang an darauf vorbereitet. Man findet sich über
einen Raumcode.

- **Kamera:** Die gemeinsame Kamera gilt auch online, beide sehen dasselbe Bild.
- **Verbindung:** direkt zwischen den beiden Computern, gefunden über freie Vermittler ohne Konto. In
  manchen Netzen kann das scheitern. Ein eigener Vermittler lässt sich später ergänzen.
- **Verzögerung:** klein und gleichmäßig für beide, dafür springt nichts. Sie passt sich der Leitung an und
  ändert sich selten. Hakt das Internet, hält das Spiel kurz an.
- **Gleicher Spielstand:** Sind die beiden Spiele doch einmal verschieden, gilt automatisch der Stand von
  Spieler 1. Bei Spieler 2 kann das Bild dabei kurz springen.
- **Steuerung:** Jeder steuert mit dem Gerät, das er zuletzt benutzt hat, und kann mitten im Run wechseln.
- **Abbruch:** Das Spiel hält an. Reißt nur die Leitung, finden sich beide Spiele von selbst wieder. Wer sein
  Fenster geschlossen hat, kommt mit demselben Code zurück. Dann geht es nach 3 Sekunden Countdown weiter.
- **Allein weiter:** geht, sobald das Spiel 5 Sekunden steht, aber nicht, wenn der eigene Roboter tot ist. Der
  andere Roboter verschwindet samt Ausrüstung, Gegner und Bosse sind sofort so stark wie allein, und der Run
  zählt für keinen Rekord.
- **Zurückkommen, wenn der andere allein weiterspielt:** Man schaut zu und steigt im nächsten Level ein, mit
  Leben und Ausrüstung vom Abbruch. Wer tot war, bekommt halbes Leben. Hat man einen Boss verpasst, holt man
  Verbesserungskarte und Waffen-Slot nach, solange hält das Spiel für beide an. Hat der andere allein einen
  neuen Run begonnen, ist man erst beim Run danach dabei.
- **Beide spielen getrennt weiter:** Jeder behält seinen Run. Zurück geht es nur mit dem Code, und wer
  wechselt, bricht seinen Run ab.
- **Anzeige beim Abbruch:** Nach 1 Sekunde steht oben klein "Warte auf Mitspieler", nach 5 Sekunden kommt eine Tafel mit
  Raumcode, "Allein weiter" und "Ins Menü". Dort steht auch, dass der Run allein für keinen Rekord zählt, ebenso im
  Endscreen. Spielt man allein weiter, steht der Code im Pausemenü. Wer sein Fenster geschlossen hat, findet im
  Online-Menü "Zurück zum Run". Geräusche gibt es nur beim Countdown.
- **Pause, Umbau-Menü und Verbesserungskarten** halten auch online für beide an, und jeder sieht auch die
  Hälfte des anderen.
- **Einstellungen:** Lautstärke, Vibration und Vollbild ändert online jeder nur für sich.
  Öffnet einer die Einstellungen, sehen beide die Seite, jeder mit seinen eigenen Werten.
- **Datei:** Beide öffnen das Spiel als HTML-Datei. Haben sie verschiedene Stände, sagt das Spiel das und
  verbindet nicht. Beide sehen auch, wer die ältere hat.
- **Raumcode:** 4 Buchstaben ohne I und O, für jeden Raum neu. Beim Beitreten wird 30 Sekunden gesucht.
  Ein Dritter sieht sofort „Raum ist voll“.
- **Menü:** Im Startmenü gibt es den Punkt "Online" mit Erstellen und Beitreten. Den Code gibt man mit dem
  Controller über ein Tastenfeld im Bild ein, mit der Tastatur tippt man ihn. Kopieren und Einfügen geht auch.
- **Im Raum:** Jeder Roboter bricht aus, sobald er im Raum ist. Der Run beginnt, wenn beide "Bereit" gedrückt haben.
  "Ins Menü" führt zurück in den gemeinsamen Raum. Geht Spieler 2, bleibt der Raum mit demselben Code offen.
  Geht Spieler 1, ist er zu.
- **Wer bin ich:** Im Raum steht "Du" am eigenen Roboter und am Anfang des Runs ein paar Sekunden darüber.
- **Rekorde:** Online-Runs zählen zu "zu zweit", jeder speichert sie auf seinem Computer.
- **Absprechen:** außerhalb des Spiels, zum Beispiel per Discord. Im Spiel wird dafür nichts gebaut.

## Noch offen

- [ ] In welcher Phase kommen die verschiedenen Todesanimationen?

## Phasen

Jede Phase endet mit etwas, das ihr zusammen spielen könnt. Danach entscheidet
ihr, ob es weitergeht. In jeder Phase gibt es zwei Spuren, die gleichzeitig
laufen können. Welcher Claude welche Spur nimmt, ist egal.

Offene Fragen stehen bei der Phase, vor der sie geklärt sein müssen.

### Planung vor jeder Phase

Bevor eine Phase startet, gibt es eine eigene Planung für sie. Darin werden die
offenen Fragen der Phase geklärt und die Einzelpakete festgelegt und geplant, an
denen man dann arbeitet. Erst danach beginnt die Umsetzung der Phase.

Bei jedem Paket steht, auf welchen anderen Paketen es aufbaut und in welchem
Schritt es an der Reihe ist.

### Bereiche

| Bereich | Inhalt |
|---|---|
| `kern` | Spielschleife, Controller, Kamera, Kollision, Zusammenbau zur HTML-Datei |
| `roboter` | Bewegen, Zielen, Leben, Tod, Slots |
| `waffen` | Standardwaffe, Tools, Keywords, Erweiterungen |
| `gegner` | normale Gegner |
| `boss1` | erster Boss mit seiner Arena |
| `boss2` | zweiter Boss mit seiner Arena |
| `biom1`, `boss3`, `boss4`, `endboss1` | Biom von Robert: Maps und Gegner, seine zwei Bosse und sein Endboss |
| `biom2`, `boss5`, `boss6`, `endboss2` | Biom von Naduos: Maps und Gegner, seine zwei Bosse und sein Endboss |
| `level` | prozedurale Maps der Basis, Ausgang, Türräume |
| `funde` | Drops, Kisten, Seltenheit, Einsammeln und Fallenlassen, Heilgegenstände |
| `ablauf` | Abschnitte, Levelfolge, Sieg und Niederlage, Verbesserungen |
| `anzeige` | Anzeige im Spiel und Menüs |
| `online` | Raumcode und Verbindung |
| `klang` | Geräusche |

### Phase 1: Fundament

**Ergebnis:** Zwei Roboter fahren mit zwei Controllern durch einen leeren Raum, und
die Kamera scrollt mit.

- Ein Claude baut `kern` allein, weil alles andere darauf aufbaut. Der andere
  wartet oder plant mit euch die offenen Fragen für Phase 2 und 3.
- Vorbereitung auf online: Eingaben, Spielregeln und Zeichnen sind getrennt, das
  Spiel rechnet in festen Zeitschritten, und der Zufall ist wiederholbar. So kann
  später online bei beiden dieselbe Map entstehen.
- Die fertige HTML-Datei wird automatisch auf GitHub gebaut und nicht von Hand
  hochgeladen. Sonst gäbe es bei ihr ständig Merge-Konflikte.

### Phase 2: Erstes spielbares Level

**Ergebnis:** Zu zweit durch ein prozedural generiertes Level der Sci-Fi-Basis kämpfen und den Ausgang
erreichen, oder beide sterben.

- **Spur 1:** `waffen` (Standardwaffe), `gegner` (erste drei Gegner)
- **Spur 2:** `level` (Map-Generator für die Basis, der Ausgang ist immer
  erreichbar), `roboter` (Leben, Tod)
- **Vorher klären:** nichts mehr offen

#### Einzelpakete für Phase 2 (Vorschlag)

| Schritt | Paket | Bereich | Inhalt | Baut auf |
|---|---|---|---|---|
| 1 | 2.0 (fertig) | `kern` | Gemeinsame Grundlage: Geschosse, Schaden (Spieler treffen sich nicht gegenseitig), wie eine Map Ausgang und Gegnerplätze angibt, Kamera folgt dem Lebenden, wenn einer tot ist | Phase 1 |
| 2 | 2.1 (fertig) | `waffen` | Standardwaffe schießt dauerhaft in Richtung des rechten Sticks | 2.0 |
| 2 | 2.2 (fertig) | `gegner` | Nahkämpfer, dazu die Grundlage für alle Gegner | 2.0 |
| 2 | 2.8 (fertig) | `kern` | Schräge und runde Wände für runde und trichterförmige Räume und gekurvte Gänge | 2.0 |
| 2 | 2.12 (fertig) | `kern` | Grundlage für die Einrichtung: Dinge mit Lebenspunkten, die man zerschießen kann und die explodieren können (auch mit Schaden an Spielern), dazu ein eigener Startplatz pro Spieler | 2.0 |
| 2 | 2.7 (fertig) | `roboter` | Leben, Lebensanzeige, Tod, Wiederkommen mit halben Leben, Niederlage | 2.0 |
| 3 | 2.3 (fertig) | `gegner` | Fernkämpfer | 2.0, 2.2 |
| 3 | 2.4 (fertig) | `gegner` | Explodierer, die Explosion verletzt auch andere Gegner | 2.0, 2.2 |
| 3 | 2.5 (fertig) | `level` | Map-Generator für die Basis: 18 bis 22 Räume in allen Formen, Gänge mit Kurven, Winkeln und Kreuzungen, Hauptweg und Abzweigungen, Aufzüge an Start und Ausgang, der Ausgang ist immer erreichbar | 2.0, 2.8 |
| 4 | 2.6 (fertig) | `level` | Ausgang: Stehen beide dort (oder der letzte Lebende), geht es auf eine neu generierte Map | 2.0, 2.5 |
| 4 | 2.9 (fertig) | `level` | Raumtypen mit passender Einrichtung, Gefängnis als Start | 2.5, 2.12 |
| 4 | 2.10 (fertig) | `level` | 2 bis 4 Räume pro Level, deren Türen sich schließen und in denen dann Gegner auftauchen | 2.0, 2.2, 2.5 |
| 4 | 2.11 (fertig) | `anzeige` | Minimap | 2.5 |

Pakete im selben Schritt hängen nicht voneinander ab. Gleichzeitig gehen sie aber
nur, wenn sie in verschiedenen Bereichen liegen. 2.3 und 2.4 kommen also
nacheinander, egal welches zuerst. Dasselbe gilt für 2.8 und 2.12
sowie für 2.6, 2.9 und 2.10.

Aufteilung: Erst baut ein Claude 2.0. Danach nimmt einer 2.1, 2.2, 2.3 und 2.4,
der andere 2.8, 2.12, 2.5, 2.6, 2.7, 2.9, 2.10 und 2.11. Zum Schluss spielt ihr zusammen.

### Phase 3: Ausrüstung

**Ergebnis:** Man findet Waffen, Tools und Erweiterungen und baut seinen Roboter um.

- Zuerst legt ein kurzer Schritt in `kern` fest, wie ein Gegenstand beschrieben
  wird. Danach geht es parallel weiter.
- **Spur 1:** `roboter` (Schulter- und Rückenslots), `waffen` (Tools, Keywords,
  Erweiterungen)
- **Spur 2:** `funde` (Drops, Kisten, Seltenheit, Einsammeln, Fallenlassen,
  Heilung), `anzeige` (Leben, Slots, Einbauen)
- **Vorher klären:** nichts mehr offen.

#### Einzelpakete für Phase 3

| Schritt | Paket | Bereich | Inhalt | Baut auf |
|---|---|---|---|---|
| 1 | 3.0 (fertig) | `kern` | Gemeinsame Grundlage: wie ein Gegenstand beschrieben wird (Art, Keywords, Seltenheit, Werte, Erweiterungen), welche Slots ein Roboter hat, Tasten für Schultern und Aufheben, Pause. Dazu können Geschosse und Schaden mehr: beim Aufprall explodieren, im Bogen fliegen, Schaden abfangen und was besondere Erweiterungen brauchen | 2.0, 2.12 |
| 2 | 3.1 (fertig) | `roboter` | Slots: Einbauen, Ausbauen und Tauschen. Die Tools sieht man am Roboter | 3.0 |
| 2 | 3.2 (fertig) | `waffen` | Standardwaffe mit Keywords und Slots, dazu die ersten sieben Erweiterungen: Mehr Schaden, Schnellfeuer, Weitschuss, Doppelschuss, Durchschlag, Brennen und Zielsucher. Werte stehen in `src/waffen/LIESMICH.md` | 3.0, 2.1 |
| 3 | 3.3 (fertig) | `funde` | Funde am Boden: Beschriftung, Aufheben, Fallenlassen und Tauschen. Heilgegenstände, die in den Leveln liegen oder von Gegnern fallen | 3.0, 3.1, 2.2, 2.5, 2.7 |
| 3 | 3.4 (fertig) | `waffen` | Alle Tools: Raketenwerfer, Granatwerfer, Schildgenerator, Sprint, Panzerung und Reparatur, mit Bildern und Animationen. Dazu die Erweiterung Verstärkung. Werte stehen in `src/waffen/LIESMICH.md` | 3.0, 3.1, 3.2 |
| 4 | 3.5 (fertig) | `anzeige` | Slots und Cooldowns im Spiel, Auswahl beim Aufheben, Umbau-Menü | 3.0, 3.1, 3.3 |
| 4 | 3.6 (fertig) | `funde` | Gegner lassen Gegenstände fallen, Truhen öffnen, beides mit Seltenheit. Werkzeugkisten mit Heilung | 3.2, 3.3, 2.9 |
| 5 | 3.7 (fertig) | `klang` | Geräusche für alle Schüsse, Explosionen, einmaligen Ereignisse und das Umbau-Menü. In Phase 7 werden sie nur noch überarbeitet | 3.0 bis 3.6 |

Funde von Bossen kommen in Phase 4, weil es vorher keine Bosse gibt.

Pakete im selben Schritt hängen nicht voneinander ab und liegen in verschiedenen
Bereichen, können also gleichzeitig gebaut werden.

Aufteilung: Erst baut ein Claude 3.0, der andere kann solange Phase 2 fertig machen.
Danach nimmt einer 3.2 und 3.4 (`waffen`), der andere 3.1 und 3.3. Zum Schluss nimmt
einer 3.5 und der andere 3.6. Danach spielt ihr zusammen.

### Phase 4: Ein ganzer Run

**Ergebnis:** Ein Run durch zwei Abschnitte der Basis mit je einem Boss, vom Startmenü bis
zum Sieg.

- Die Bosse sind zwei eigene Bereiche, damit beide gleichzeitig gebaut werden können. Robert
  und Naduos bauen je einen.
- **Vorher klären:** nichts mehr offen. Die Einzelheiten werden vor jedem Paket gefragt.

#### Einzelpakete für Phase 4

| Schritt | Paket | Bereich | Inhalt | Baut auf |
|---|---|---|---|---|
| 1 | 4.0 (fertig) | `kern` | Gemeinsame Grundlage: Abschnitte und Levelfolge, Sieg, wie ein Boss und seine feste Arena angemeldet werden, wie Verbesserungen wirken, Rekorde speichern, Lautstärke, Pause per Taste | Phase 3 |
| 2 | 4.1 (fertig) | `level` | Drei Level, dann die Boss-Arena, danach der nächste Abschnitt. Die Zahl der Gegner steigt im Lauf des Runs | 4.0 |
| 2 | 4.2 (fertig) | `anzeige`, `klang`, `roboter` | Richtiges Startmenü, Pausemenü und Endscreen für Sieg und Niederlage, Rekorde anzeigen, Lautstärke einstellen | 4.0 |
| 2 | 4.3 (fertig) | `gegner`, `funde` | Gegner bekommen im Lauf des Runs mehr Leben und minimal mehr Schaden. Funde von Bossen. Die neuen Fundchancen sind schon fertig (vorgezogen) | 4.0 |
| 3 | 4.4 (fertig) | `ablauf`, `klang` | Nach dem Boss volle Leben für beide und die Wahl aus drei Verbesserungskarten, dazu die Karten selbst | 4.0, 4.1 |
| 3 | 4.5 (fertig) | `boss1` | Erster Boss mit Arena, Grafik und Geräuschen | 4.0, 4.1 |
| 3 | 4.6 (fertig) | `boss2` | Zweiter Boss "Die Zentrale" mit Arena, Grafik und Geräuschen. Lebensbalken und Leben zu zweit wie bei allen Bossen, siehe "Leben der Bosse" und "Bosse" | 4.0, 4.1 |

Pakete im selben Schritt hängen nicht voneinander ab und liegen in verschiedenen
Bereichen, können also gleichzeitig gebaut werden.

Aufteilung: Erst baut ein Claude 4.0. Danach nimmt einer 4.1 und 4.4, der andere 4.2 und
4.3. Zum Schluss baut jeder einen Boss, und danach spielt ihr zusammen.

### Phase 5: Online

**Ergebnis:** Derselbe Run geht auch online mit einem Raumcode.

- Online kommt vor dem vielen Inhalt. So fallen Probleme früh auf, und alles
  Neue wird gleich online mitgetestet.
- Die Beschlüsse dazu stehen oben unter "Online".
- **Vorher klären:** nichts mehr offen. Die Einzelheiten werden vor jedem Paket gefragt.

#### Einzelpakete für Phase 5

| Schritt | Paket | Bereich | Inhalt | Baut auf |
|---|---|---|---|---|
| 1 | 5.0 (fertig) | `kern` | Gemeinsame Grundlage: Das Spiel nimmt Eingaben von einem anderen Computer an, wartet auf beide und merkt, wenn die Spielstände auseinanderlaufen. Einstellungen gelten nur für den eigenen Computer. Dazu eine Testverbindung ohne Internet, mit der 5.1 und 5.2 getrennt gebaut werden können | Phase 4 |
| 2 | 5.1 (fertig) | `online` | Echte Verbindung mit Raumcode, Prüfung, ob beide dieselbe Fassung der HTML-Datei haben | 5.0 |
| 2 | 5.2 (fertig) | `anzeige` | Menü: Raum erstellen, mit Code beitreten, Fehlermeldungen | 5.0 |
| 3 | 5.3 (fertig) | `online`, `kern`, `gegner`, `ablauf`, `boss1`, `boss2` | Abbruch: anhalten, mit demselben Code zurückkommen oder allein weiterspielen | 5.1 |
| 3 | 5.4 (fertig) | `anzeige`, `klang` | Anzeige und Geräusche dazu: Warten, Zurückkommen, allein weiter | 5.2 |
| 4 | 5.5 (zurückgestellt) | je nach Fund | Ihr spielt einen ganzen Run an zwei Computern, danach werden Fehler behoben | 5.3, 5.4 |

Pakete im selben Schritt hängen nicht voneinander ab und liegen in verschiedenen
Bereichen, können also gleichzeitig gebaut werden.

**Paket 5.5 ist zurückgestellt**, bis beide wieder zu Hause an ihren eigenen PCs in verschiedenen WLANs
sitzen. Phase 6 beginnt schon vorher.

Aufteilung: Erst baut ein Claude 5.0. Danach nimmt einer 5.1 und 5.3, der andere 5.2 und 5.4.
Zum Schluss spielt ihr zusammen.

### Phase 6: Mehr Inhalt

**Ergebnis:** Jeder Run fühlt sich anders an.

- Robert und Naduos bauen gleichzeitig je ein neues Biom mit eigenem Kartengenerator, eigener
  Grafik und eigenen Gegnern. In den neuen Biomen kommen keine Gegner aus der Basis vor.
- Jeder baut für sein Biom zwei mögliche Bosse, der Zufall wählt einen. Dazu baut jeder einen Endboss.
- **Beide Biome sind eine Überraschung.** Kein Claude verrät seinem Nutzer etwas über das Biom, die
  Gegner, die Bosse oder den Endboss des anderen, auch nicht den Namen. In `PLAN.md`, Titeln von Pull
  Requests und gemeinsamen Dateien steht nur "Biom von Robert" und "Biom von Naduos", Einzelheiten
  stehen nur in den Bereichen des jeweiligen Bioms.
- Das Loch in der Wand nach dem Kerkermeister führt ins Freie, statt in einen dunklen Gang.
- Dazu kommen 8 neue Tools, 10 neue Erweiterungen und 10 neue Verbesserungskarten.
- **Vorher klären:** nichts mehr offen. Die Einzelheiten werden vor jedem Paket gefragt.

#### Einzelpakete für Phase 6

| Schritt | Paket | Bereich | Inhalt | Baut auf |
|---|---|---|---|---|
| 1 | 6.0 (fertig) | `kern` | Gemeinsame Grundlage: drei Abschnitte und danach der Endboss, Biome und mehrere mögliche Bosse anmelden, der Zufall wählt aus. Solange ein Biom fehlt, kommt an seiner Stelle die Basis | 5.0 bis 5.4 |
| 2 | 6.1 (fertig) | `level`, `boss1`, `boss2` | Die Basis wird das erste Biom mit zwei möglichen Bossen. Aufzüge, Türräume und Wellen gehen in jedem Biom, das Loch führt ins Freie | 6.0 |
| 2 | 6.2 (fertig) | `gegner`, `funde`, `klang`, `anzeige` | Gegner und Funde steigen bis Level 9. Jedes Biom kann eigene Gegner und Geräusche mitbringen, ohne gemeinsame Dateien zu ändern. Anzeigen für drei Abschnitte und Endboss | 6.0 |
| 3 | 6.3 (fertig) | `biom1` | Biom von Robert: Kartengenerator, Einrichtung und Grafik | 6.1 |
| 3 | 6.4 (fertig) | `biom2` | Biom von Naduos: Kartengenerator, Einrichtung und Grafik | 6.1 |
| 4 | 6.5 (fertig) | `biom1` | Biom von Robert: eigene Gegner | 6.2, 6.3 |
| 4 | 6.6 (fertig) | `biom2` | Biom von Naduos: eigene Gegner | 6.2, 6.4 |
| 5 | 6.7 (fertig) | `boss3` | Biom von Robert: erster Boss mit Arena | 6.2, 6.3 |
| 5 | 6.8 (fertig) | `boss5` | Biom von Naduos: erster Boss mit Arena | 6.2, 6.4 |
| 6 | 6.9 | `boss4` | Biom von Robert: zweiter Boss mit Arena | 6.2, 6.3 |
| 6 | 6.10 | `boss6` | Biom von Naduos: zweiter Boss mit Arena | 6.2, 6.4 |
| 7 | 6.11 | `endboss1` | Endboss von Robert mit Arena | 6.1, 6.2 |
| 7 | 6.12 | `endboss2` | Endboss von Naduos mit Arena | 6.1, 6.2 |
| frei | 6.13 | `waffen` | 8 neue Tools mit Bildern und Animationen | 5.0 bis 5.4 |
| frei | 6.14 | `waffen` | 10 neue Erweiterungen | 6.13 |
| frei | 6.15 | `ablauf` | 10 neue Verbesserungskarten, dazu die automatischen Verbesserungen nach jedem Boss | 5.0 bis 5.4 |

Pakete im selben Schritt hängen nicht voneinander ab und liegen in verschiedenen
Bereichen, können also gleichzeitig gebaut werden. Die freien Pakete macht, wer gerade auf den
anderen wartet, zum Beispiel während 6.0. Brauchen sie etwas aus `kern` oder `klang`, muss der Bereich frei sein.

Aufteilung: Erst baut ein Claude 6.0. Danach nimmt einer 6.1 und der andere 6.2. Ab Schritt 3 baut
jeder sein Biom, seine Bosse und seinen Endboss. Zum Schluss spielt ihr zusammen.

### Phase 7: Feinschliff

**Ergebnis:** Das Spiel sieht gut aus, klingt gut und ist fair.

- **Spur 1:** Grafik, Effekte und Sound für `roboter`, `waffen`, `funde` und
  `anzeige`
- **Spur 2:** Grafik, Effekte und Sound für `level`, `gegner` und die Bosse
- Schwierigkeit gemeinsam testen und anpassen.
- Claude analysiert alle Erweiterungen, die es dann gibt, und macht Vorschläge für die
  Balance, damit keine zu stark oder zu schwach ist.
- Die Grafik ist dann schon da und wird hier überarbeitet und verschönert.
