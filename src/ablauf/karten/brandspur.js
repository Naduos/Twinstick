// Brandspur: Wer fährt, lässt Feuer liegen. Gegner darin fangen an zu brennen, Spieler nicht.
// z.brandspur = [{ x, y, radius, bis, von, nr }], v.letzte = Stelle der letzten Flamme
import { verbesserung } from '../../kern/verbesserungen.js';
import { zuendeAn } from '../../kern/wirkungen.js';
import { kreiseTreffen } from '../../kern/kollision.js';
import { figur, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';

export const SCHADEN = 10, LIEGT = 120;      // Schaden pro Sekunde, Schritte
const ABSTAND = 24, RADIUS = 18;
const NACHBRENNEN = 30;                      // Schritte: So oft zählt der Kern beim Brennen Schaden

const zungen = (n) => {
  const s = [-1.5, 0, 1.5, 0][n], h = [0, -1.5, 0, 1][n];
  return [
    { form: 'vieleck', punkte: [[-6, 6], [-6.5, 1], [-3.5, -3 + h], [-1.5, 0], [s, -8 - h], [3, -1], [5, -4 - h], [6.5, 2], [6, 6]], farbe: 'feuer', ton: 2, flach: true },
    { form: 'vieleck', punkte: [[-4, 6], [-4, 2], [-1.5, 1], [s * 0.6, -4 - h], [2.5, 1], [4, 2], [4, 6]], farbe: 'feuer', ton: 3, flach: true },
    { form: 'vieleck', punkte: [[-2, 6], [s * 0.3, 0], [2, 6]], farbe: 'feuer', ton: 5, flach: true },
  ];
};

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
    if (f) zuendeAn(z, g, { schaden: SCHADEN, dauer: NACHBRENNEN, quelle: 'brandspur' }, f.von);
  }
}

export function maleSpur(ctx, z) {
  for (const f of z.brandspur) {
    const rest = f.bis - z.schritt, n = (Math.floor(z.schritt / 6) + f.nr) % 4;
    ctx.globalAlpha = Math.min(1, rest / 30);
    maleSchein(ctx, f.x, f.y, 12, 'feuer', 0.3 * Math.min(1, rest / 30));
    maleFigur(ctx, figur(`brandspur/${n}`, 16, 18, () => zungen(n)), f.x, f.y);
    ctx.globalAlpha = 1;
  }
}
