# Online: Verbindung mit Raumcode

Der Bereich meldet sich beim Kern als Verbinder an (`src/kern/netz/raum.js`). Das Menü ruft nur den Kern auf, nie etwas von hier.

- `code.js`: Raumcode aus 4 Buchstaben ohne I und O, für jeden Raum neu.
- `fassung.js`: vergleicht die beiden HTML-Dateien. Kennung und Datum trägt `bauen.mjs` ein.
- `verbinder.js`: Raum öffnen, suchen, prüfen, Dritte abweisen, nach dem Ende wieder öffnen.
- `leitung.js`: der Kanal für das Spiel, der direkt zwischen den beiden Browsern läuft.

## So finden sich die beiden

1. Beide melden sich mit dem Code bei freien Vermittlern (Nostr) und tauschen dort verschlüsselt aus, wie sie erreichbar sind. Das macht die Bibliothek [Trystero](https://github.com/dmotz/trystero). Es braucht kein Konto.
2. Danach reden die Browser direkt miteinander. Über die Vermittler laufen keine Spieldaten.
3. Beide schicken sich ein Hallo mit ihrer Rolle und der Fassung ihrer Datei. Passt alles, geht das Spiel los.

Die Verbindung zu den Vermittlern bleibt beim Spielen offen, damit ein Dritter „Raum ist voll“ erfährt und damit sich beide nach einem Abriss wiederfinden.

## Wenn die Leitung mitten im Run weg ist

Der Kern ruft `bleibe(lage)` auf. `lage()` sagt, was an diesem Computer gerade los ist. Wer zu wem kommt, steht in `src/kern/netz/lage.js`.

- Der Raum bleibt mit demselben Code offen, bei Spieler 1 und bei Spieler 2. Beide suchen sich von selbst wieder, ohne Zeitgrenze.
- Wer sein Fenster geschlossen hat, tritt ganz normal mit dem Code bei, auch Spieler 1.
- Wer noch wartet, kommt zu dem, der schon allein spielt. Warten beide, kommt Spieler 2 zu Spieler 1. Spielen beide allein, bleiben sie getrennt.
- Steht die Leitung wieder, kommt `melde.verbunden(leitung, { gast, platz })`. Beim Gast ist `gast` true, `platz` ist sein Platz, und der Spielstand kommt vom anderen.
- Geht ein Fenster zu, merkt der andere das sofort. Stürzt der Browser ab, dauert es etwa 10 Sekunden. Wer in dieser Zeit schon wieder beitritt, wartet kurz, statt „Raum ist voll“ zu sehen.
- Passt die Datei des anderen nicht, erfährt es mitten im Run nur er selbst.

## Gründe für `melde.fehler(grund)`

| Grund | Bedeutung |
|---|---|
| `keinRaum` | 30 Sekunden gesucht und nichts gefunden |
| `voll` | im Raum sind schon zwei |
| `ichAlt`, `andererAlt` | verschiedene Dateien, meine oder die des anderen ist älter. Kommt auf beiden Seiten |
| `verschieden` | verschiedene Dateien, aber gleiches oder kein Datum |
| `keinNetz` | kein Vermittler erreichbar, zum Beispiel ohne Internet |
| `keineVerbindung` | gefunden, aber die direkte Verbindung klappt in diesem Netz nicht. Kommt nur beim Beitreten, der andere wartet weiter |
| `raumZu` | Spieler 1 hat den Raum verlassen |
| `abgebrochen` | die Leitung ist abgerissen |

## Testen

`node --test tests/verbindung.test.mjs` prüft den Ablauf ohne Internet, Trystero ist dabei nachgemacht. Echte Vermittler prüft man nur mit dem fertigen Spiel an zwei Computern.
