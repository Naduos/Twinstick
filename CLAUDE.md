# Twinstick: Regeln für Claude

Zwei Brüder bauen zusammen einen Twin-Stick-Shooter. Jeder arbeitet mit seinem
eigenen Claude-Account in diesem Repo. Sprache: Deutsch, einfach erklären.

## Aktuelle Phase: PLANUNG

Noch keinen Spielcode schreiben, bis in `PLAN.md` "Phase: Umsetzung" steht.
Die Phase ändert sich nur, wenn die Nutzer das sagen.

## Steht fest

- Twin-Stick-Shooter, lokaler Koop für 2 Spieler an einem Bildschirm
- 2 XInput-Controller

Alles andere steht in `PLAN.md`. Offene Punkte nicht selbst entscheiden, sondern fragen.

## Dateien

- `PLAN.md`: gemeinsamer Plan mit Entscheidungen, Bereichen und Meilensteinen.
  Als beschlossen nur eintragen, was beide beschlossen haben.
- `aufgaben/bereich-a.md`: Aufgaben für Bereich A (Spieler)
- `aufgaben/bereich-b.md`: Aufgaben für Bereich B (Gegner)

Die Brüder planen zusammen an einem Platz, es gibt keine getrennten Ideendateien.
Ab der Umsetzung zu Beginn klären, für welchen Bereich du arbeitest, wenn es
nicht klar ist.

## Zusammenarbeit

1. Vor jeder Arbeit den neuesten Stand von `main` holen.
2. In der Planung dürfen kleine Änderungen an den Textdateien direkt auf `main`.
3. Wird ein Push abgelehnt: neuesten Stand holen, zusammenführen, erneut pushen.
   Niemals force-pushen und nichts vom anderen überschreiben.
4. Widersprechen sich zwei Ideen, beide nennen und die Nutzer entscheiden lassen.
5. Ab der Umsetzung gelten zusätzlich die folgenden Regeln.

## Regeln gegen Merge-Konflikte (Vorschlag, gilt ab der Umsetzung)

| Dateien | Wer darf ändern |
|---|---|
| `src/spieler/`, `aufgaben/bereich-a.md` | nur Bereich A |
| `src/gegner/`, `aufgaben/bereich-b.md` | nur Bereich B |
| alles andere: `src/kern/`, `index.html`, `PLAN.md`, `CLAUDE.md` | nur einzeln, siehe Regel 4 |

1. **Nur eigene Dateien ändern.** Fehler im anderen Bereich nicht selbst
   beheben, sondern dem Nutzer sagen, damit er es weitergibt.
2. **Kein Import zwischen den Bereichen.** `src/spieler/` und `src/gegner/`
   benutzen nur `src/kern/`. Braucht ein Test die andere Seite, die Zielpuppe
   oder den Testspieler aus dem Kern nehmen.
3. **Eine Aufgabe, ein Branch, ein Pull Request.** Branch frisch von `main`
   erstellen und nach der Aufgabe benennen, zum Beispiel `b2-wellen`. Klein
   halten und mergen, bevor die nächste Aufgabe beginnt.
4. **Gemeinsame Dateien nur einzeln ändern.** Vorher den Nutzer fragen, ob der
   andere gerade daran arbeitet. Dann ein eigener kleiner Pull Request nur
   dafür, sofort mergen, und der andere holt danach `main`.
5. **Viele kleine Dateien.** Jeder Gegner, jede Waffe und jedes Upgrade bekommt
   eine eigene Datei.
6. **Nichts nebenbei umbauen.** Keine fremden Dateien umbenennen, verschieben
   oder neu formatieren.
7. **Vor jedem Push prüfen.** `git fetch origin main`, `git merge origin/main`,
   das Spiel starten, dann mit `git diff --name-only origin/main...HEAD`
   kontrollieren, dass nur erlaubte Dateien geändert sind.
8. **Bei einem Konflikt anhalten.** Betrifft er fremde oder gemeinsame Dateien,
   nicht raten, sondern beide Nutzer fragen.

Das Repo ist öffentlich: keine Passwörter, Schlüssel oder privaten Daten hochladen.
