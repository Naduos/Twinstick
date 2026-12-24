// Arbeiterin: hebt immer wieder Schrott und Kisten auf und wirft sie dorthin, wo man hinfährt. Sie machen nur Schaden.
import { bebe } from '../../../kern/kamera.js';
import { maleWarnkreis } from '../../../kern/pixel/explosion.js';
import { melde } from '../../../kern/systeme.js';
import { FLACH, kasten, kreis, linie } from '../../bilder/teile.js';
import { maleGegner } from '../bild.js';
import { fernkampf } from '../fernkampf.js';
import { vorhalt, wuchtschaden } from '../hilfen.js';
import { beide, beine, kopf, leib } from '../rasse.js';
import { eigenerGegner } from '../werte.js';
import { wirf, wurfsorte } from '../wuerfe.js';

const DAUER = 46, RADIUS = 62;

const LAST = {
  kiste: [kasten(0, 0, 10, 10, 'kiste', 3, { rost: 0.4 }), kasten(-3, 0, 1.6, 10.6, 'metall', 2), kasten(3, 0, 1.6, 10.6, 'metall', 2)],
  schrott: [kasten(0, 0, 10, 8, 'metall', 3, { ecke: 1, rost: 0.6, dreh: 0.4 }), kreis(0, 0, 2.2, 'kette', 0, FLACH), kreis(0, 0, 1, 'orange', 3, FLACH)],
};
const teile = (last) => [
  ...beine(0.9, 3), ...leib(16, 6.6, 1), kasten(1, 0, 13, 9, 'chitin', 5, { ecke: 3 }), kasten(1, 0, 6, 7, 'violett', 2, { ecke: 2 }),
  ...beide((s) => (last ? [linie(4, s * 4, 15, s * 7, 3, 'violett', 2)] : [linie(4, s * 4, 13, s * 11, 3, 'violett', 2), linie(13, s * 11, 19, s * 9, 2.4, 'knochen', 3)])), ...kopf(8, 0.9, 2, 'orange'),
  ...(last ? [...LAST[last].map((t) => ({ ...t, x: t.x + 17 })), ...beide((s) => [linie(15, s * 7, 20, s * 5.4, 2, 'knochen', 4)])] : []),
];

for (const [sorte, bild] of Object.entries(LAST)) {
  wurfsorte(sorte, {
    hoch: 130, groesse: 20, teile: () => bild,
    warne(ctx, w) { maleWarnkreis(ctx, w.x, w.y, w.radius); },
    lande(z, w) {
      bebe(z, 2, 8);
      melde(z, 'geraeusch', { name: 'biom1-aufprall', x: w.x, y: w.y });
      wuchtschaden(z, w);
    },
  });
}

eigenerGegner({
  name: 'biom1-arbeiterin', level: 3, leben: 250, schaden: 18, tempo: 170, radius: 27, zaehlt: 'mittel',
  ...fernkampf({
    weite: 520, zuNah: 210, zielen: 32, fest: 6, schuesse: 1, pause: 48,
    feuere(z, g, opfer) {
      g.wurf = (g.wurf ?? g.id) + 1;
      wirf(z, g, g.wurf % 2 ? 'kiste' : 'schrott', vorhalt(opfer, DAUER * 0.6), { dauer: DAUER, radius: RADIUS, vorn: 45 });
      melde(z, 'geraeusch', { name: 'biom1-wurf', x: g.x, y: g.y });
    },
  }),
  malePixel(ctx, z, g, x, y) {
    const traegt = g.zustand === 'zielen' || g.bis - z.schritt < 22 ? ((g.wurf ?? g.id) % 2 ? 'schrott' : 'kiste') : null;
    maleGegner(ctx, g, x, y, traegt, 66, () => teile(traegt), { schein: g.wach ? 'violett' : null });
  },
});
