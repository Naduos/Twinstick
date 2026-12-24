// In den Beutekammern liegen Kokons am Boden. Daraus kommen die Wellen: Der Kokon zuckt, reißt auf, und ein Gegner steht da.
import { PIXEL, figur, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { streu } from '../kern/pixel/farben.js';
import { melde } from '../kern/systeme.js';
import { RUND, gedreht, kreis, linie } from './bilder/teile.js';
import { kokonteile } from './bilder/wueste.js';
import { imBild } from './zustand.js';

const ZUCKEN = 5;
const lage = (a) => Math.floor(streu(a.x, a.y, 81) * 6);
const bild = (l, stufe) => figur(`biom1/kokon/${l}/${stufe}`, 48, 48, () => gedreht(kokonteile(stufe / 4), l * 1.05), 0);

const fetzen = (t) => Array.from({ length: 12 }, (_, i) => {
  const w = i * 0.52 + streu(i, 1, 82) * 0.4, r = 8 + 20 * Math.sqrt(t) * (0.5 + 0.5 * streu(i, 2, 82)), x = Math.cos(w) * r, y = Math.sin(w) * r;
  return i % 3 ? linie(x, y, x + Math.cos(w + 1) * 5, y + Math.sin(w + 1) * 5, 2 * (1 - t) + 0.6, 'knochen', 4) : kreis(x, y, 3 * (1 - t) + 0.5, 'violett', 3, RUND);
}).concat(t < 0.4 ? [kreis(0, 0, 6 * (1 - t), 'violett', 4, RUND)] : []);

// Noch ruhende Kokons: alle Wellen, die noch nicht begonnen haben, und Gegner, die gleich an der Reihe sind
export function maleRuhende(ctx, z, sicht) {
  const ruhend = z.tuerraeume.flatMap((t) => (z.welt.tuerraeume.find((p) => p.raum === t.raum)?.wellen ?? []).slice(t.welle).flat());
  for (const a of [...ruhend, ...z.auftritte.filter((o) => o.ab > z.schritt)]) if (a.wie === 'kokon' && imBild(sicht, a)) maleFigur(ctx, bild(lage(a), 0), a.x, a.y, 2);
}

export const auftritte = {
  kokon: {
    unten(ctx, a, t) {
      if (t >= 1) return;
      const n = Math.floor(t * 60), wackel = (n % (2 * ZUCKEN) < ZUCKEN ? 1 : -1) * PIXEL * (0.4 + t);
      maleSchein(ctx, a.x, a.y, 26, 'violett', 0.2 + 0.5 * t);
      maleFigur(ctx, bild(lage(a), Math.min(4, Math.floor(t * 5))), a.x + wackel, a.y, 2);
    },
    oben(ctx, a, t) {
      if (t < 1) return;
      const n = Math.min(5, Math.floor(((t - 1) / 0.4) * 6));
      maleFigur(ctx, figur(`biom1/fetzen/${n}`, 64, 64, () => fetzen(n / 6)), a.x, a.y, 2);
    },
  },
};

export function meldeAufreissen(z) {
  for (const a of z.auftritte) if (a.wie === 'kokon' && z.schritt === a.ab + 60) melde(z, 'geraeusch', { name: 'biom1-kokon', x: a.x, y: a.y });
}
