# Plan

**Phase: Planung**

Alles unter "Beschlossen" gilt. Alles mit dem Wort *Vorschlag* gilt erst, wenn
ihr beide zugestimmt habt.

## Beschlossen

- Twin-Stick-Shooter, lokaler Koop für 2 Spieler an einem Bildschirm
- 2 XInput-Controller
- Zwei Claudes arbeiten gleichzeitig, aber immer an unterschiedlichen Bereichen
- Jeder darf an jedem Bereich arbeiten, nur nacheinander statt gleichzeitig

## Noch zu entscheiden

| Nr. | Frage | Vorschlag |
|---|---|---|
| 1 | Setting und Stil | offen, das entscheidet ihr |
| 2 | Ziel | Wellen überleben, alle 5 Wellen ein Boss |
| 3 | Länge einer Runde | etwa 15 Minuten, 15 Wellen |
| 4 | Spielfiguren | zwei Figuren mit je einer eigenen Fähigkeit |
| 5 | Upgrades | nach jeder Welle wählt jeder 1 von 3 |
| 6 | Tod eines Spielers | der andere kann ihn wiederbeleben; sind beide am Boden, ist die Runde vorbei |
| 7 | Fortschritt | jede Runde startet neu, nur der Highscore bleibt |
| 8 | Kamera | fester Bildschirm, eine Arena |
| 9 | Technik | Browserspiel mit JavaScript und Canvas, ohne Build-Schritt, spielbar über GitHub Pages |

## Bereiche (Vorschlag)

Kein Bereich gehört fest einer Person. Wer an einem arbeiten will, reserviert
ihn, und nach dem Mergen ist er wieder frei. So geht das: `CLAUDE.md`, Abschnitt
"Regeln gegen Merge-Konflikte".

| Bereich | Inhalt |
|---|---|
| `figuren` | Bewegen, Zielen, Leben, Wiederbeleben, Fähigkeiten |
| `waffen` | Waffen und Schießen |
| `upgrades` | Upgrades und ihre Auswahl |
| `gegner` | normale Gegner |
| `wellen` | Ablauf und Schwierigkeit der Wellen |
| `bosse` | Bosse |
| `arena` | Karte und Hindernisse |
| `anzeige` | Anzeige im Spiel, Menüs, Highscore |
| `kern` | Spielschleife, Controller, Kollision, Ereignisse, `index.html` |

Jeder Bereich hat den Ordner `src/<bereich>/` und die Liste
`aufgaben/<bereich>.md`. Die Bereiche reden nur über den Kern miteinander.

Beispiel: Die Waffe legt ein Geschoss an, der Kern erkennt den Treffer und
meldet `treffer`, der Gegner zieht sich Leben ab.

### Was der Kern festlegt

Diese Punkte werden in Meilenstein 0 gebaut, danach können beide gleichzeitig arbeiten.

- **Bereich anmelden:** Jeder Bereich hat eine `index.js` mit
  `start(spiel)`, `update(dt)` und `zeichne(ctx)`. Der Kern ruft sie auf.
- **Objekte:** Alles in der Arena hat `x`, `y`, `radius`, `leben` und `team`
  (`spieler` oder `gegner`). Der Kern prüft die Kollisionen.
- **Geschosse:** `spiel.schiesse({x, y, richtung, tempo, schaden, team})` für
  Spieler und Gegner.
- **Ereignisse:** `treffer`, `gegnerTot`, `spielerAmBoden`, `welleStart`,
  `welleGeschafft`, `upgradesFertig`, `rundeVorbei`.
- **Controller:** `spiel.eingabe(spielerNr)` liefert Bewegen, Zielen und Tasten.

## Meilensteine (Vorschlag)

Ein Meilenstein ist fertig, wenn ihr beide ihn zusammen gespielt habt.

| | Ziel | Bereiche, die gleichzeitig gehen |
|---|---|---|
| **M0 Fundament** | Zwei Kreise fahren mit zwei Controllern durch eine leere Arena | nur `kern`, der andere wartet und prüft |
| **M1 Erste spielbare Version** | Zu zweit schießen, eine Welle überleben oder verlieren | `figuren`, `waffen`, `gegner`, `wellen` |
| **M2 Richtige Runde** | Mehrere Wellen, dazwischen Upgrades, am Ende ein Boss | `upgrades`, `anzeige`, `gegner`, `wellen`, `bosse` |
| **M3 Abwechslung** | Jede Runde fühlt sich anders an | `figuren`, `waffen`, `upgrades`, `gegner`, `bosse`, `arena` |
| **M4 Feinschliff** | Grafik, Sound, Balance, Startmenü | alle |

### M0 Fundament

- [ ] Spielschleife, Canvas und leere Arena
- [ ] Zwei Controller auslesen, Tastatur als Ersatz zum Testen
- [ ] Objekte, Geschosse, Kollision und Ereignisse
- [ ] Alle Bereiche als leere Module angemeldet
- [ ] Zielpuppe und Testspieler
- [ ] Automatische Prüfung bei jedem Pull Request: schlägt an, wenn er Dateien
  außerhalb der Bereiche in seinem Titel ändert
- [ ] Läuft über GitHub Pages
