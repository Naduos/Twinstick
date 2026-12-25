// Brandspur: Wer fährt, lässt Feuer liegen. Gegner darin fangen an zu brennen, Spieler nicht.
// z.brandspur = [{ x, y, radius, bis, von, nr }], v.letzte = Stelle der letzten Flamme
import { verbesserung } from '../../kern/verbesserungen.js';
import { neueHerkunft } from '../../kern/herkunft.js';
import { zuendeAn } from '../../kern/wirkungen.js';
import { kreiseTreffen } from '../../kern/kollision.js';
import { maleBrandfleck, maleFeuer } from '../../kern/pixel/feuer.js';

export const SCHADEN = 10, LIEGT = 120;      // Schaden pro Sekunde, Schritte
const ABSTAND = 24, RADIUS = 18;
const FLAMMEN = 17, VERLOESCHEN = 50;        // so breit lodert es, und so viele Schritte vor dem Ende wird es kleiner
const HERKUNFT = neueHerkunft('brandspur');   // eigene Zeile in der Statistik
const NACHBRENNEN = 30;                      // Schritte: So oft zählt der Kern beim Brennen Schaden

verbesserung('brandspur', {
  name: 'Brandspur', farbe: 'feuer',
  text: 'Beim Fahren hinterlässt du Feuer. Es brennt 2 Sekunden und verletzt nur Gegner.',
  bild: () => [
    { form: 'vieleck', punkte: [[-10, 11], [-11, 3], [-6, -5], [-4, 0], [-1, -12], [5, -2], [7, -6], [11, 4], [10, 11]], farbe: 'feuer', ton: 2, flach: true },
    { form: 'vieleck', punkte: [[-7, 11], [-7, 4], [-3, 2], [-1, -6], [4, 2], [7, 4], [7, 11]], farbe: 'feuer', ton: 3, flach: true },
    { form: 'vieleck', punkte: [[-4, 11], [-3, 6], [0, 1], [3, 6], [4, 11]], farbe: 'feuer', ton: 5, flach: true },
  ],
  schritt(z, s, v) {
    const l = v.letzte;
    if (l && (s.x - l.x) ** 2 + (s.y - l.y) ** 2 < ABSTAND ** 2) return;
    v.letzte = { x: s.x, y: s.y };
    if (l) z.brandspur.push({ x: s.x, y: s.y, altX: s.x, altY: s.y, radius: RADIUS, bis: z.schritt + LIEGT, von: s.id, nr: z.schritt % 4 });
  },
});

export const neueSpur = (z) => { z.brandspur = []; };

export function rechneSpur(z) {
  z.brandspur = z.brandspur.filter((f) => z.schritt < f.bis);
  for (const g of z.gegner) {
    const f = !g.tot && z.brandspur.find((o) => kreiseTreffen(o, g));
    if (f) zuendeAn(z, g, { schaden: SCHADEN, dauer: NACHBRENNEN, quelle: 'brandspur' }, f.von, 1, 0, HERKUNFT);
  }
}

export function maleSpur(ctx, z, bild) {
  const stellen = z.brandspur.map((f) => ({ x: f.x, y: f.y, radius: FLAMMEN, staerke: Math.min(1, (f.bis - z.schritt) / VERLOESCHEN), nr: f.nr }));
  for (const f of stellen) maleBrandfleck(ctx, f.x, f.y, f.staerke, f.nr);
  maleFeuer(ctx, z, bild, 'brandspur', stellen);
}
