// Larve: wie eine Made, nur zäher. Lebt sie zu lange, spinnt sie sich ein, und aus dem Kokon schlüpft ein Krieger.
import { PIXEL, maleSchein } from '../../../kern/pixel/bilder.js';
import { wechsle } from '../../../kern/gegner/verhalten.js';
import { melde } from '../../../kern/systeme.js';
import { FLACH, RUND, kreis, linie, vieleck } from '../../bilder/teile.js';
import { maleGegner } from '../bild.js';
import { beide, kopf, wurm } from '../rasse.js';
import { krieche, schwarm } from '../schwarm.js';

export const FRESSEN = 900, SPINNEN = 300;                 // Schritte bis zum Kokon, danach bis zum Schlüpfen
const BILDER = 6;

const teile = (n) => {
  const w = (n / BILDER) * 2 * Math.PI;
  return [
    ...beide((s) => [linie(4, s * 3, 9, s * 7, 1.6, 'violett', 3), linie(9, s * 7, 13, s * 4, 1.5, 'knochen', 5)]), ...wurm(w, [-12, -8.5, -5, -1.5, 2], 5, 'violett', 4),
    ...[-10, -6.5, -3, 0.5].map((x, i) => { const y = Math.sin(w + i); return vieleck([[x - 1.4, y - 2], [x + 1.4, y - 2], [x - 1.6, y + 0.4]], 'knochen', 5); }), ...kopf(6, 0.8, 3),
  ];
};
// reif 0 bis 4: erst einzelne Fäden, dann ein dicker, leuchtender Kokon
const kokon = (reif) => [
  ...[[-12, -9], [-11, 10], [12, -8], [11, 9]].map(([x, y]) => linie(x * 0.5, y * 0.5, x, y, 1, 'knochen', 3, FLACH)), kreis(-4, 0, 6 + reif * 0.5, 'knochen', 2, RUND), kreis(3, 0, 5.4 + reif * 0.5, 'knochen', 3, RUND),
  kreis(0, 0, 1.6 + reif, 'violett', 2 + Math.min(3, reif), FLACH), ...[-7, -2, 3].map((x) => linie(x, -5, x + 3, 5, 0.9, 'knochen', 5, FLACH)),
];

schwarm({
  name: 'biom1-larve', pack: 'biom1-larven', level: 3, leben: 60, schaden: 10, tempo: 170, radius: 17, zaehlt: 'mittel',
  neu(z, g) { g.spinntAb = null; wechsle(z, g, 'kriecht'); },
  handle(z, g, lage) {
    if (g.zustand === 'kriecht') {
      g.spinntAb ??= z.schritt + FRESSEN + (g.id % 5) * 12;
      if (z.schritt < g.spinntAb) { krieche(z, g, lage); return; }
      melde(z, 'geraeusch', { name: 'biom1-einspinnen', x: g.x, y: g.y });
      g.leben = g.maxLeben;
      wechsle(z, g, 'kokon', SPINNEN);
    } else if (z.schritt >= g.bis) {
      g.tot = true;                    // ohne 'gestorben': Niemand hat sie besiegt, sie ist jetzt ein Krieger
      melde(z, 'geraeusch', { name: 'biom1-kokon', x: g.x, y: g.y });
      melde(z, 'stelleGegnerAuf', { x: g.x, y: g.y, art: 'biom1-krieger', staerke: 'mittel' });
      z.gegner.at(-1).wach = true;
    }
  },
  malePixel(ctx, z, g, x, y) {
    if (g.zustand === 'kokon') {
      const t = 1 - (g.bis - z.schritt) / SPINNEN, reif = Math.min(4, Math.floor(t * 5)), wackel = t > 0.6 && z.schritt % 10 < 5 ? PIXEL : 0;
      maleSchein(ctx, x, y, 22, 'violett', 0.2 + 0.7 * t * (0.7 + 0.3 * Math.sin(z.schritt / 6)));
      maleGegner(ctx, g, x + wackel, y, `kokon${reif}`, 34, () => kokon(reif), { hoehe: 2, schein: null });
      return;
    }
    const n = Math.floor(z.schritt / 6 + g.id) % BILDER;
    maleGegner(ctx, g, x, y, n, 40, () => teile(n), { hoehe: 2, schein: g.wach ? 'violett' : null });
  },
});
