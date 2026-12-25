// Einzigartige Funde: 4 bis 5 pro Run, jeder höchstens einmal, für beide Spieler zusammen.
// In den Abschnitten in SICHER liegt einer in einer Truhe und einer beim Boss. In Abschnitt 3 liegt nur mit GLUECK noch einer in einer Truhe.
// Von normalen Gegnern kommen sie nie.
// z.einzigartige = { gefunden: [sorte], truhe: { 1: true } }, truhe[abschnitt] sagt, ob dort noch einer in einer Truhe wartet
import { einzigartigeSorten, neuerGegenstand } from '../kern/gegenstaende.js';
import { LEVEL_PRO_ABSCHNITT, station } from '../kern/run.js';
import { waehle, zufall } from '../kern/zufall.js';

const SICHER = [1, 2];
export const GLUECK = 0.5;             // Chance auf einen in Abschnitt 3
const TRUHEN = 5;                      // so viele stehen etwa in einem Level

export const nochKeine = () => ({ gefunden: [], truhe: {} });

// Einer, den es in diesem Run noch nicht gab, oder null
function neuer(z) {
  const { gefunden } = z.einzigartige, dabei = z.spieler.flatMap((s) => Object.values(s.slots)).filter(Boolean).flatMap((g) => [g, ...g.erweiterungen]).map((g) => g.sorte);
  const sorten = einzigartigeSorten().filter((s) => !gefunden.includes(s) && !dabei.includes(s));
  if (!sorten.length) return null;
  const sorte = waehle(z.zufall, sorten);
  gefunden.push(sorte);
  return neuerGegenstand(z, sorte);
}

// Liegt in der Truhe, die gerade aufgeht, ein einzigartiger Fund? Welche es ist, entscheidet der Zufall.
// Spätestens die erste Truhe im letzten Level des Abschnitts hat ihn, damit ihn niemand verpasst.
export function ausTruhe(z) {
  const { abschnitt, level, art } = station(z), { truhe } = z.einzigartige;
  if (art !== 'level') return null;
  truhe[abschnitt] ??= SICHER.includes(abschnitt) || zufall(z.zufall) < GLUECK;
  if (!truhe[abschnitt]) return null;
  const spaeter = LEVEL_PRO_ABSCHNITT - level, hier = 1 + z.einrichtung.filter((d) => d.art === 'truhe').length;      // die offene zählt schon nicht mehr
  if (spaeter > 0 && zufall(z.zufall) * (hier + spaeter * TRUHEN) >= 1) return null;
  truhe[abschnitt] = false;
  return neuer(z);
}

export const vomBoss = (z) => (SICHER.includes(station(z).abschnitt) ? neuer(z) : null);
