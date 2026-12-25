// Geschosse, die in einer Kurve fliegen: Sie starten schräg und treffen genau dort wieder ein, wohin gezielt wurde.
import { TAKT } from '../../kern/werte.js';
import { abstand, richtung } from '../../kern/gegner/wegsuche.js';
import { drehe } from './hilfen.js';
import { schuss } from './fernkampf.js';

// So schräg startet der Schuss: Bogenmaß mit fertig gerechnetem cos und sin
const SCHRAEG = { w: 0.7, c: 0.7648421872844885, s: 0.644217687237691 };

// seite: 1 oder -1
export function kurvenschuss(z, g, ziel, seite, angaben) {
  const r = richtung(g, ziel), blick = { x: r.x * SCHRAEG.c - r.y * SCHRAEG.s * seite, y: r.y * SCHRAEG.c + r.x * SCHRAEG.s * seite };
  const weit = Math.max(60, abstand(g, ziel)), schritte = ((weit * SCHRAEG.w) / SCHRAEG.s) / (angaben.tempo * TAKT);
  schuss(z, g, { ...angaben, blick, vorn: 0 }).kurve = { dreh: (-seite * 2 * SCHRAEG.w) / schritte, rest: Math.round(schritte) };
}

export function rechneKurven(z) {
  for (const g of z.geschosse) if (g.kurve?.rest > 0) { g.kurve.rest--; g.richtung = drehe(g.richtung, g.kurve.dreh); }
}
