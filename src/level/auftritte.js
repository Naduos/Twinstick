// Wie Gegner in Türräumen auftauchen: per Teleport, aus einer Bodenluke, von der Decke oder so, wie es ein Biom anmeldet.
// z.auftritte: { raum, x, y, art, staerke, wie, schaden, radius, ab (Schritt, in dem es beginnt), da (Gegner steht schon) }
import { bewegeKreis } from '../kern/kollision.js';
import { artVon } from '../kern/gegner/arten.js';
import { lebende, verletze } from '../kern/schaden.js';
import { melde } from '../kern/systeme.js';
import { biomDaten } from './biome.js';

export const WARNUNG = 60;             // Schritte, die man vorher sieht, wo jemand auftaucht
export const NACHSPIEL = 24;           // Schritte, die das Bild danach noch weitergeht
export const LANDESCHADEN = 10;
// Mit schaden trifft das Auftauchen selbst, wer darunter steht. Ohne wird man vorher sanft weggeschoben.
export const ARTEN = { teleport: {}, luke: {}, decke: { schaden: LANDESCHADEN } };
const VERSATZ = 8;                     // Schritte zwischen zwei Gegnern einer Welle
const RADIUS = { schwach: 18, mittel: 24, zaeh: 31 };              // wie in gegner/staerken.js
const SCHIEBE = 12, SCHUB = 6;         // so viele Schritte und Pixel pro Schritt wird man weggeschoben

export function beginneWelle(z, raum, welle) {
  const arten = { ...biomDaten(z).auftritte, ...ARTEN };
  welle.forEach((g, i) => {
    if (!arten[g.wie]) throw new Error(`So kann kein Gegner auftauchen: "${g.wie}"`);
    z.auftritte.push({ ...g, raum, schaden: arten[g.wie].schaden ?? 0, radius: artVon(g)?.staerken?.[g.staerke].radius ?? RADIUS[g.staerke], ab: z.schritt + i * VERSATZ, da: false });
  });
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
    const alter = z.schritt - a.ab;
    if (alter >= WARNUNG && !a.da) {
      a.da = true;
      melde(z, 'stelleGegnerAuf', { x: a.x, y: a.y, art: a.art, staerke: a.staerke });
      // Nur eine Landung tut weh, der Schatten hat vorher gewarnt.
      if (a.schaden) for (const s of lebende(z.spieler)) if (abstand(a, s) < a.radius + s.radius) verletze(z, s, a.schaden);
    }
    const von = a.schaden ? WARNUNG : WARNUNG - SCHIEBE;
    if (alter >= von && alter < von + SCHIEBE) for (const s of lebende(z.spieler)) schiebeWeg(z, a, s);
  }
  z.auftritte = z.auftritte.filter((a) => z.schritt - a.ab < WARNUNG + NACHSPIEL);
}
