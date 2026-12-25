# boss3: Erster Boss im Biom von Robert

Ein Boss in zwei Teilen: Erst kämpft die Insektenmutter, dann frisst sie der Sandwurm, der eigentliche Boss. Ausprobieren mit `dist/index.html#boss3`, dort bekommt jeder eine passende Ausrüstung.

- **Anfang:** Man kommt von unten aus dem Tunnel. Sind alle Lebenden in der Kammer, wächst die Haut zu, und der Kampf beginnt. Die Kammer ist genau einen Bildschirm groß.
- **Insektenmutter:** nah mit Klingen, fern mit Säure, die kurz bremst. Bei 80 % ihrer Leben kommt der Wurm. Während des Auftritts ist niemand verwundbar.
- **Name:** `name.js` lässt den Boss erst "Insektenmutter" und dann "Sandwurm" heißen, überall, wo der Kern den Namen zeigt.
- **Zahlen zum Anpassen:** alle in `zahlen.js`.
- `LEBEN` 17550 (zu zweit 28080): Robert wollte 30 % mehr als die ersten 13500. In simulierten Kämpfen dauert der ganze Kampf mit der Ausrüstung aus `testausruestung.js` etwa 3,5 Minuten, mit sehr starker Ausrüstung nur 35 bis 90 Sekunden.
- **Treffbar ist nur der Kopf.** Der Körper schluckt Schüsse ohne Schaden. Dafür setzt `koerper.js` in jedem Schritt unsichtbare, unzerstörbare Dinge in `z.einrichtung`, auch für Löcher. Wer im Weg steht, wird zur Seite geschoben.
- **Reihenfolge:** In Phase 1 wechseln Sprung mit Hälften und Kopfschläge mit Schwanz. Ab 66 % kommen vor jedem Sprung 1 bis 4 Angriffe, Schläge und Zunge abwechselnd (`plane` in `kampf.js`). Ab 33 % platzen dabei alle 8 Sekunden Parasiten heraus.
- **Unverwundbar** ist er, während er durch die Hälften schnellt. Der Lebensbalken bleibt stehen, weil `schonBis` jeden Schritt nur um 2 verlängert wird.
- Steckt der Kopf im Boden, liegt der Boss weit weg bei `FORT`.
- **Zunge:** besteht für Treffer aus vielen kleinen Gegnern `wurmzunge`, die Leben stehen gemeinsam in `b.zunge.leben`. Zu zweit fliegen die Schüsse des Gefangenen hindurch, allein befreit man sich selbst.
- **Ende:** Der letzte Treffer lässt ihm ein Leben. Er kracht in die Ecke oben links, dort bricht das Loch auf, dann platzt er. Durch das Loch geht es weiter, dahinter sieht man das nächste Biom (`ausblick`) oder einen dunklen Gang.
- Der Spielstand steht in `z.sandwurm`, die Felder oben in `zustand.js`.

## Dateien

- `arena.js`: Maße, Wände, Haut und das Loch in der Ecke
- `kampf.js`: Ablauf, Anfang und Ende
- `mutter.js`, `sprung.js`, `schlaege.js`, `zunge.js`, `parasiten.js`: je ein Angriff
- `koerper.js`, `bremse.js`, `hilfen.js`, `name.js`, `klang.js`
- `testausruestung.js`: Ausrüstung für `#boss3`
- `bilder/`: `kammer.js`, `mutterbild.js`, `wurmbild.js`, `angriffe.js`, `schrift.js`. Der Wurm besteht aus Ringen, die vom Kopf aus gezählt werden. Häufige Bilder entstehen schon, während die Insektenmutter kämpft (`legeVorratAn`), damit später nichts ruckelt.
