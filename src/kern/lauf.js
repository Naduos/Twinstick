// Vom Startbildschirm bis zur Niederlage. z.phase ist:
//   'start'      Startbildschirm: Wer A oder die Leertaste drückt, ist dabei. Start oder Enter beginnt den Run.
//   'laeuft'     mitten im Run, niemand kann mehr einsteigen
//   'verloren'   alle sind tot, alles steht still. z.still zählt die Schritte seitdem
//   'offen'      nur für Tests: kein Startbildschirm, jeder kann jederzeit dazukommen, keine Niederlage
import { PLAETZE } from './werte.js';
import { lebende } from './schaden.js';

export const VERLOREN_AB = 60;        // Schritte bis zur Schrift, damit man die letzte Explosion noch sieht

// Welche Tasten sind gerade neu gedrückt worden? Eine gehaltene Taste zählt nur einmal.
export function neuGedrueckt(z, eingaben) {
  const neu = { a: false, start: false };
  for (let i = 0; i < PLAETZE; i++) {
    for (const taste of ['a', 'start']) {
      const jetzt = !!eingaben[i]?.[taste];
      if (jetzt && !z.gehalten[i][taste]) neu[taste] = true;
      z.gehalten[i][taste] = jetzt;
    }
  }
  return neu;
}

export const alleTot = (z) => z.spieler.length > 0 && !lebende(z.spieler).length;
