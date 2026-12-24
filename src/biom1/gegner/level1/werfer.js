// Granatenwerfer: hält Abstand und wirft Granaten im Bogen, auch über Einrichtung. Ein roter Kreis zeigt, wo sie landen.
import { maleWarnkreis } from '../../../kern/pixel/explosion.js';
import { neueId } from '../../../kern/schaden.js';
import { bebe } from '../../../kern/kamera.js';
import { FLACH, RUND, kasten, kreis, linie, rundum } from '../../bilder/teile.js';
import { auge, maleGegner } from '../bild.js';
import { fernkampf } from '../fernkampf.js';
import { wuchtschaden } from '../hilfen.js';
import { eigenerGegner } from '../werte.js';
import { wirf, wurfsorte } from '../wuerfe.js';
import { melde } from '../../../kern/systeme.js';

const FLUG = 58;                       // Schritte, so lange hat man zum Ausweichen
const RADIUS = 105;

const teile = (zieht) => [
  kasten(-1, -10, 19, 5.5, 'kette', 3, { ecke: 1 }), kasten(-1, 10, 19, 5.5, 'kette', 3, { ecke: 1 }), kasten(-1, 0, 17, 16, 'oliv', 3, { ecke: 3, rost: 0.6 }),
  kasten(-1, -6, 10, 4, 'gegner', 3, { rost: 0.6 }), linie(3 - zieht, 0, 12 - zieht, 0, 8, 'metall', 2), linie(11 - zieht, 0, 14 - zieht, 0, 10, 'metall', 3),
  kasten(15.5 - zieht, 0, 1.6, 5, zieht ? 'rot' : 'kette', zieht ? 4 : 0, FLACH), kreis(-4, 0, 6.6, 'kette', 2),
  ...rundum(6, (w, i) => [kreis(-4 + Math.cos(w) * 4.2, Math.sin(w) * 4.2, 1.5, i === 1 ? 'kette' : 'rot', i === 1 ? 0 : 3, FLACH)]), ...auge(4, -5, 1.2),
];

wurfsorte('granate', {
  hoch: 170, groesse: 14,
  teile: () => [kreis(0, 0, 3.6, 'rot', 2, RUND), kasten(0, 0, 1.8, 7, 'metall', 3), kreis(1.4, -1.4, 0.9, 'rot', 5, FLACH)],
  warne(ctx, w) { maleWarnkreis(ctx, w.x, w.y, w.radius); },
  lande(z, w) {
    z.knalle.push({ id: neueId(z), x: w.x, y: w.y, radius: w.radius, ab: z.schritt });
    bebe(z, 4, 12);
    wuchtschaden(z, w);
  },
});

eigenerGegner({
  name: 'biom1-werfer', level: 1, leben: 130, schaden: 25, tempo: 150, radius: 27, zaehlt: 'zaeh',
  ...fernkampf({
    weite: 560, zuNah: 300, zielen: 34, fest: 0, schuesse: 2, takt: 26, pause: 105,
    feuere(z, g, opfer) {
      wirf(z, g, 'granate', opfer, { dauer: FLUG, radius: RADIUS, vorn: 36 });
      melde(z, 'geraeusch', { name: 'biom1-wurf', x: g.x, y: g.y });
    },
  }),
  malePixel(ctx, z, g, x, y) {
    const zieht = g.zustand === 'zielen' ? 2 : 0;
    maleGegner(ctx, g, x, y, zieht, 44, () => teile(zieht));
  },
});
