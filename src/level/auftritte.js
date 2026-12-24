// Wie Gegner in Türräumen auftauchen: per Teleport, aus einer Bodenluke oder von der Decke.
// z.auftritte: { raum, x, y, art, staerke, wie, radius, ab (Schritt, in dem es beginnt), da (Gegner steht schon) }
import { bewegeKreis } from '../kern/kollision.js';
import { lebende, verletze } from '../kern/schaden.js';
import { melde } from '../kern/systeme.js';

export const WARNUNG = 60;             // Schritte, die man vorher sieht, wo jemand auftaucht
export const NACHSPIEL = 24;           // Schritte, die das Bild danach noch weitergeht
export const LANDESCHADEN = 10;
const VERSATZ = 8;                     // Schritte zwischen zwei Gegnern einer Welle
const RADIUS = { schwach: 18, mittel: 24, zaeh: 31 };              // wie in gegner/staerken.js
const SCHIEBE = 12, SCHUB = 6;         // so viele Schritte und Pixel pro Schritt wird man weggeschoben

export function beginneWelle(z, raum, welle) {
  welle.forEach((g, i) => z.auftritte.push({ ...g, raum, radius: RADIUS[g.staerke], ab: z.schritt + i * VERSATZ, da: false }));
}

const abstand = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);

function schiebeWeg(z, a, s) {
  const d = abstand(a, s), fehlt = a.radius + s.radius - d;
  if (fehlt <= 0) return;
  const weg = Math.min(SCHUB, fehlt), x = d ? (s.x - a.x) / d : 1, y = d ? (s.y - a.y) / d : 0;
  bewegeKreis(z, s, x * weg, y * weg);
}

export function rechneAuftritte(z) {
  for (const a of z.auftritte) {
    const alter = z.schritt - a.ab, decke = a.wie === 'decke';
    if (alter >= WARNUNG && !a.da) {
      a.da = true;
      melde(z, 'stelleGegnerAuf', { x: a.x, y: a.y, art: a.art, staerke: a.staerke });
      // Nur eine Landung tut weh, der Schatten hat vorher gewarnt.
      if (decke) for (const s of lebende(z.spieler)) if (abstand(a, s) < a.radius + s.radius) verletze(z, s, LANDESCHADEN);
    }
    const von = decke ? WARNUNG : WARNUNG - SCHIEBE;
    if (alter >= von && alter < von + SCHIEBE) for (const s of lebende(z.spieler)) schiebeWeg(z, a, s);
  }
  z.auftritte = z.auftritte.filter((a) => z.schritt - a.ab < WARNUNG + NACHSPIEL);
}
