// Nach jedem Boss außer dem letzten: 2 Sekunden später haben beide volle Leben, Tote stehen wieder auf,
// und jeder wählt eine Verbesserungskarte. z.nachBoss ist der Schritt, in dem der Boss starb, sonst null.
import { lebende } from '../kern/schaden.js';
import { SICHT_B, SICHT_H } from '../kern/werte.js';
import { platzFuerNeuen } from '../kern/welt.js';
import { oeffneWahl } from './wahl.js';

export const KARTEN_NACH = 120;        // Schritte vom Tod des Bosses bis zu Heilung und Karten
const SCHUTZ = 60;                     // so lange nimmt danach noch niemand Schaden, 1 Sekunde

export function merkeSieg(z, { letzter }) {
  if (!letzter) z.nachBoss = z.schritt;
}

const zuWeit = (a, b) => Math.abs(a.x - b.x) > SICHT_B / 2 || Math.abs(a.y - b.y) > SICHT_H / 2;

// Tote stehen an ihrem Wrack auf. Liegt es zu weit weg, kommen sie zum anderen, sonst wären sie nicht im Bild.
function belebe(z, s) {
  const anderer = lebende(z.spieler)[0];
  if (anderer && zuWeit(s, anderer)) Object.assign(s, platzFuerNeuen(z, s.platz));
  s.altX = s.x; s.altY = s.y;
  s.tot = false;
  s.totSeit = null;
}

export function heileAlle(z) {
  for (const s of z.spieler) {
    if (s.tot) belebe(z, s);
    const menge = Math.ceil(s.maxLeben - s.leben);
    if (menge > 0) s.geheilt = { am: z.schritt, menge };       // das Bild dazu malt "funde"
    s.leben = s.maxLeben;
  }
}

const schuetze = (z, dauer) => { for (const s of lebende(z.spieler)) s.schonBis = Math.max(s.schonBis, z.schritt + dauer); };

export function rechneNachBoss(z) {
  if (z.nachBoss === null) return;
  schuetze(z, 2);                      // der Boss ist besiegt: Bis zu den Karten stirbt niemand mehr
  if (z.schritt < z.nachBoss + KARTEN_NACH || z.pause) return;
  z.nachBoss = null;
  heileAlle(z);
  schuetze(z, SCHUTZ);
  oeffneWahl(z);
}
