# Plan

**Phase: Planung**

Alles unter "Beschlossen" gilt. Alles mit dem Wort *Vorschlag* gilt erst, wenn
ihr beide zugestimmt habt.

## Beschlossen

- Twin-Stick-Shooter, lokaler Koop für 2 Spieler an einem Bildschirm
- 2 XInput-Controller
- Zwei Claudes arbeiten gleichzeitig, jeder in seinem eigenen Bereich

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
| 10 | Wer nimmt welchen Bereich | Naduos Bereich A, Bruder Bereich B |

## Die zwei Bereiche (Vorschlag)

| | Bereich A: Spieler | Bereich B: Gegner |
|---|---|---|
| Inhalt | Figuren, Waffen, Upgrades, Anzeige im Spiel | Gegner, Wellen, Bosse, Arena |
| Ordner | `src/spieler/` | `src/gegner/` |
| Aufgaben | `aufgaben/bereich-a.md` | `aufgaben/bereich-b.md` |

Gemeinsam ist nur `src/kern/` (Spielschleife, Controller, Kollision,
Ereignisse) und `index.html`. Dort gelten eigene Regeln, siehe unten.

## So kommen wir uns nicht in die Quere (Vorschlag)

1. **Nur eigene Dateien ändern.** Jeder Claude ändert nur den Ordner und die
   Aufgabendatei seines Bereichs.
2. **Bereiche reden nur über den Kern.** `src/spieler/` importiert nichts aus
   `src/gegner/` und umgekehrt. Beispiel: Die Waffe legt ein Geschoss an, der
   Kern erkennt den Treffer und meldet `treffer`, der Gegner zieht sich Leben ab.
3. **Testhilfen statt Warten.** Bereich A testet gegen einfache Zielpuppen,
   Bereich B gegen einfache Testspieler. Beide liegen im Kern.
4. **Der Kern ändert sich nur einzeln.** Braucht jemand etwas Neues im Kern,
   gibt es dafür einen eigenen kleinen Pull Request, der nichts anderes enthält.
   Er wird zuerst gemergt, dann holt der andere `main`.
5. **Eine Aufgabe, ein Branch, ein Pull Request.** Namen wie `a3-upgrades` oder
   `b2-wellen`. Vor jeder Aufgabe `main` holen, nach jeder Aufgabe mergen.
6. **`main` ist immer spielbar.** Vor dem Mergen kurz starten und prüfen.

### Was der Kern festlegt

Diese Punkte werden in Meilenstein 0 gebaut, danach können beide getrennt arbeiten.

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

| | Ziel | Bereich A | Bereich B |
|---|---|---|---|
| **M0 Fundament** | Zwei Kreise fahren mit zwei Controllern durch eine leere Arena | Ein Claude baut den Kern allein, der andere wartet und prüft | |
| **M1 Erste spielbare Version** | Zu zweit schießen, eine Welle überleben oder verlieren | A1, A2 | B1, B2 |
| **M2 Richtige Runde** | Mehrere Wellen, dazwischen Upgrades, am Ende ein Boss | A3, A4 | B3, B4 |
| **M3 Abwechslung** | Jede Runde fühlt sich anders an | A5, A6 | B5, B6 |
| **M4 Feinschliff** | Grafik, Sound, Balance, Startmenü | A7 | B7 |

### M0 Fundament

- [ ] Spielschleife, Canvas und leere Arena
- [ ] Zwei Controller auslesen, Tastatur als Ersatz zum Testen
- [ ] Objekte, Geschosse, Kollision und Ereignisse
- [ ] Beide Bereiche als leere Module angemeldet
- [ ] Zielpuppe und Testspieler
- [ ] Läuft über GitHub Pages
