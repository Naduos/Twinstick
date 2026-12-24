// Vom Startbildschirm bis zur Niederlage. z.phase ist:
//   'start'      Startbildschirm: Wer A oder die Leertaste drückt, ist dabei. Start oder Enter beginnt den Run.
//   'laeuft'     mitten im Run, niemand kann mehr einsteigen
//   'verloren'   alle sind tot, alles steht still. z.still zählt die Schritte seitdem
//   'offen'      nur für Tests: kein Startbildschirm, jeder kann jederzeit dazukommen, keine Niederlage
//
// Mitten im Run kann das Spiel für beide anhalten, zum Beispiel für ein Menü: haltAn(z, platz) und weiter(z).
// Solange steht z.pause = { platz, still }, still zählt die Schritte. Dann läuft statt schritt nur pause(z, eingaben).
//
// z.neu[platz] sagt, welche Tasten ein Spieler gerade neu gedrückt hat, zum Beispiel z.neu[0].aufheben.
import { PLAETZE } from './werte.js';
import { lebende } from './schaden.js';

export const VERLOREN_AB = 60;        // Schritte bis zur Schrift, damit man die letzte Explosion noch sieht

const TASTEN = ['a', 'start', 'aufheben', 'schulterL', 'schulterR', 'fertig', 'ablegen', 'geben', 'klick', 'rechtsklick'];
export const keineTasten = () => Object.fromEntries(TASTEN.map((t) => [t, false]));

// Welche Tasten sind gerade neu gedrückt worden? Eine gehaltene Taste zählt nur einmal.
export function neuGedrueckt(z, eingaben) {
  for (let i = 0; i < PLAETZE; i++) {
    for (const taste of TASTEN) {
      const jetzt = !!eingaben[i]?.[taste];
      z.neu[i][taste] = jetzt && !z.gehalten[i][taste];
      z.gehalten[i][taste] = jetzt;
    }
  }
  return { a: z.neu.some((n) => n.a), start: z.neu.some((n) => n.start) };
}

// platz: wer die Pause ausgelöst hat. Gilt ab dem nächsten Schritt.
export const haltAn = (z, platz) => { z.pause = { platz, still: 0 }; };
export const weiter = (z) => { z.pause = null; };

export const alleTot = (z) => z.spieler.length > 0 && !lebende(z.spieler).length;
