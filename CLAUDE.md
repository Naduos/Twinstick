# Twinstick: Regeln für Claude

Zwei Brüder bauen zusammen einen Twin-Stick-Shooter. Jeder arbeitet mit seinem
eigenen Claude-Account in diesem Repo. Sprache: Deutsch, einfach erklären.

## Aktuelle Phase: UMSETZUNG

Welche Phase gerade läuft, steht oben in `PLAN.md`.
Die Phase ändert sich nur, wenn die Nutzer das sagen.

Vor jeder neuen Phase kommt eine Planung mit den Nutzern. Dabei wird die Phase in
Einzelpakete aufgeteilt, und die Pakete werden geplant. Vorher keinen Code für
diese Phase schreiben.

Bei jedem Paket immer angeben, auf welchen anderen Paketen es aufbaut und in
welcher Reihenfolge die Pakete erstellt werden müssen. Ein Paket erst beginnen,
wenn alle Pakete, auf denen es aufbaut, auf `main` gemergt sind.

**Vor jedem Paket nachfragen und auf die Freigabe warten.** Bevor Claude ein Paket
startet, stellt er immer Rückfragen zur Umsetzung. Er beginnt erst, wenn der Nutzer
das Paket ausdrücklich freigibt. Das gilt für beide Claudes.

**Jedes neue Paket bekommt einen eigenen Thread.** Das gilt für beide Claudes.

**Grafik gehört immer gleich dazu.** Wer etwas Neues umsetzt, macht dafür sofort die
Pixelgrafik mit. Wie das geht, steht in `src/kern/LIESMICH.md` unter "Grafik". In
Phase 7 wird die Grafik nur noch überarbeitet und verschönert.

## Steht fest

- Twin-Stick-Shooter für 2 Spieler im Koop, an einem Bildschirm und online
- 2 XInput-Controller, zusätzlich Tastatur und Maus

Alles andere steht in `PLAN.md`. Offene Punkte nicht selbst entscheiden, sondern fragen.

## Grundregeln für beide Claudes

1. **Nur umsetzen, was die Nutzer schreiben.** Keine eigenen Annahmen treffen.
2. **Wenn etwas unklar ist, nachfragen.**

## Dateien

- `PLAN.md`: gemeinsamer Plan mit Beschlüssen, Ideen und offenen Punkten.
  Als beschlossen nur eintragen, was beide beschlossen haben.
- `aufgaben/<bereich>.md`: Aufgabenliste pro Bereich mit den Einzelpaketen (entsteht, sobald die Bereiche feststehen)

Die Brüder planen zusammen an einem Platz, es gibt keine getrennten Ideendateien.

## Zusammenarbeit

1. Vor jeder Arbeit den neuesten Stand von `main` holen.
2. In der Planung dürfen kleine Änderungen an den Textdateien direkt auf `main`.
3. Wird ein Push abgelehnt: neuesten Stand holen, zusammenführen, erneut pushen.
   Niemals force-pushen und nichts vom anderen überschreiben.
4. Widersprechen sich zwei Ideen, beide nennen und die Nutzer entscheiden lassen.
5. Ab der Umsetzung gelten zusätzlich die folgenden Regeln. Punkt 2 gilt dann nicht mehr.

## Regeln gegen Merge-Konflikte (gilt ab der Umsetzung)

Beide dürfen an jedem Bereich arbeiten, aber nie gleichzeitig am selben. Zu einem
Bereich gehören `src/<bereich>/` und `aufgaben/<bereich>.md`. Zum Bereich `kern`
gehört auch `index.html`. Für `PLAN.md`, `CLAUDE.md` und alle übrigen Dateien
gibt es den Bereich `plan`.

### Bereich reservieren und freigeben

Claude reserviert Bereiche immer selbst und gibt sie selbst wieder frei, sobald
sie nicht mehr in Benutzung sind. Die Nutzer müssen nicht daran erinnern.
Claude darf die Pull Requests dafür selbst mergen.

**Vor jeder Änderung prüfen, ob der Bereich frei ist.** Ist er reserviert, nichts
daran ändern und den Nutzer warnen.

Ein offener Pull Request ist die Reservierung.

1. **Nachsehen:** Neuesten Stand von `main` holen und alle offenen Pull Requests
   ansehen, auch Entwürfe. Der Titel nennt die reservierten Bereiche.
2. **Belegt?** Nichts daran ändern. Den Nutzer warnen, welcher Bereich durch
   welchen Pull Request reserviert ist, und freie Aufgaben nennen.
3. **Frei?** Frischen Branch von `main` erstellen, die Aufgabe in
   `aufgaben/<bereich>.md` mit "(in Arbeit)" markieren, pushen und sofort einen
   Entwurfs-Pull-Request öffnen. Titel: `[gegner] Schütze`, bei mehreren
   Bereichen `[waffen+upgrades] Laser`. Erst danach den Code schreiben.
4. **Noch einmal nachsehen:** Haben beide gleichzeitig reserviert, gilt der Pull
   Request mit der kleineren Nummer. Der andere schließt seinen.
5. **Freigeben:** Aufgabe abhaken, "(in Arbeit)" entfernen und mergen. Damit ist
   der Bereich frei. Wer aufhört, ohne fertig zu sein, mergt einen spielbaren
   Zwischenstand oder schließt den Pull Request.

Eine fremde Reservierung nie selbst aufheben, sondern die Nutzer fragen.

### Beim Arbeiten (Vorschlag)

1. **Nur Dateien der reservierten Bereiche ändern.** Wird ein weiterer gebraucht,
   erst prüfen, ob er frei ist, und dann den Titel ergänzen.
2. **So wenig wie möglich reservieren.** Eine Aufgabe pro Pull Request, klein
   halten und schnell mergen.
3. **`kern` und `plan` besonders kurz belegen.** Dafür immer einen eigenen Pull
   Request. Danach holt der andere `main`.
4. **Kein Import zwischen Bereichen,** nur aus `src/kern/`. Fehlt die andere
   Seite noch, mit Zielpuppe oder Testspieler aus dem Kern testen.
5. **Viele kleine Dateien.** Jeder Gegner, jede Waffe und jedes Upgrade bekommt
   eine eigene Datei.
6. **Nichts nebenbei umbauen,** also nichts Fremdes umbenennen, verschieben oder
   neu formatieren.
7. **Vor jedem Push prüfen.** `git fetch origin main`, `git merge origin/main`,
   das Spiel starten, dann mit `git diff --name-only origin/main...HEAD`
   kontrollieren, dass nur Dateien der reservierten Bereiche geändert sind.
8. **Bei einem Konflikt anhalten.** Nicht raten, sondern beide Nutzer fragen.

Das Repo ist öffentlich: keine Passwörter, Schlüssel oder privaten Daten hochladen.
