# klang: so kommt ein Geräusch dazu

Alle Geräusche werden im Code gerechnet, es gibt keine Tondateien. Der Bereich liest `z` nur.

1. In `toene.js` das Geräusch eintragen. Was eine Schicht kann, steht oben in `rechnen.js`.
2. In `beobachten.js` festlegen, wann es kommt: entweder auf ein Ereignis unter `bei` oder mit `neu(...)`, wenn etwas neu im Spielstand steht.

- Geräusche, die nur in einem Biom oder bei einem Boss vorkommen, meldet dessen Bereich selbst mit `geraeusche(...)` aus `src/kern/klaenge.js` an. Dafür muss hier nichts geändert werden.
- Eine neue Gegnerart mit Schüssen braucht in `toene.js` ein Geräusch, das genauso heißt wie ihre `art`, sonst klingt sie wie der Einzelschütze. Dasselbe gilt für Geschosse mit eigenem Klang, die stehen in `schuesse(z)`.
- Warntöne gibt es nur vor Explosionen, nicht vor anderen Angriffen. Ausnahme: das Laden der Laser beim Kerkermeister und seinen Drohnen.
- `mischen.js` macht leiser, was neben dem Bildschirm passiert, und legt links und rechts fest.
- `GESAMT` in `abspielen.js` ist die Gesamtlautstärke. Der Regler im Startmenü und Pausemenü macht alles leiser, der Wert kommt aus `lautstaerke()` im Kern.
