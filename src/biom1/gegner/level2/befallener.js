// Übernommener Roboter: schießt normale Schüsse und dazu Säure. Besiegt platzt er auf, drei bis vier Maden kommen heraus.
import { maleSchein } from '../../../kern/pixel/bilder.js';
import { bewegeKreis } from '../../../kern/kollision.js';
import { melde } from '../../../kern/systeme.js';
import { zufallGanz } from '../../../kern/zufall.js';
import { FLACH, RUND, kasten, kreis, linie, vieleck } from '../../bilder/teile.js';
import { maleGegner } from '../bild.js';
import { fernkampf, schuss, zieltGerade } from '../fernkampf.js';
import { spucke } from '../saeure.js';
import { eigenerGegner } from '../werte.js';

const AUS_IHM = [[18, 0], [-18, 8], [0, -20], [4, 22]];

const teile = (puls) => [
  kasten(-1, -9, 18, 5, 'kette', 3, { ecke: 1 }), ...[[-7, -10, 17], [-1, -1, 19], [5, 9, 17]].flatMap(([a, b, c]) => [linie(a, 6, b, 12, 2.2, 'chitin', 4), linie(b, 12, b + 2, c, 1.6, 'chitin', 5)]),
  linie(2, -5, 15, -5, 3.4, 'metall', 3), kreis(15.5, -5, 1.2, 'rot', 4, FLACH), kasten(-1, -2, 15, 13, 'gegner', 3, { ecke: 3, rost: 0.7 }), vieleck([[-7, -8], [2, -8], [0, -4], [-7, -4]], 'huelle', 3, { rost: 0.4 }),
  vieleck([[-9, 0], [-4, -2], [0, 1], [5, -1], [9, 3], [7, 9], [-1, 11], [-8, 8]], 'chitin', 3), kreis(-4, 5, 4 + puls, 'gruen', 2, RUND), kreis(2, 6, 3 + puls, 'gruen', 3, RUND),
  kreis(-5, 4, 1, 'gruen', 5, FLACH), kreis(1.4, 5, 0.9, 'gruen', 5, FLACH), linie(6, 5, 13, 4, 4.4, 'chitin', 4), linie(12, 4, 16, 6, 1.8, 'chitin', 5), linie(12, 4, 16, 2, 1.8, 'chitin', 5), kreis(14, 4, 1.4, 'gruen', 4, FLACH),
  kreis(4, -3, 2.6, 'kette', 0, FLACH), kreis(4, -3, 1.6, 'rot', 4, FLACH), kreis(5.6, 1.4, 1.1, 'gruen', 5, FLACH), kreis(8, 0.4, 0.9, 'gruen', 5, FLACH),
];

eigenerGegner({
  name: 'biom1-befallener', level: 2, leben: 220, schaden: 12, tempo: 185, radius: 26, zaehlt: 'zaeh',
  ...fernkampf({
    weite: 440, zuNah: 190, zielen: 38, fest: 10, schuesse: 4, takt: (nr) => (nr === 3 ? 28 : 11), pause: 65,
    feuere(z, g, opfer, nr) { if (nr < 3) schuss(z, g, { quer: -13, vorn: 42, tempo: 460 }); else spucke(z, g, opfer); },
  }),
  malePixel(ctx, z, g, x, y) {
    const puls = Math.floor(z.schritt / 14 + g.id) % 2;
    maleGegner(ctx, g, x, y, puls, 48, () => teile(puls * 0.6));
    if (zieltGerade(g)) maleSchein(ctx, x + g.blick.x * 42 + g.blick.y * 13, y + g.blick.y * 42 - g.blick.x * 13, 8, 'rot', 0.8);
  },
});

export function platzeAuf(z, g) {
  if (g.art !== 'biom1-befallener') return;
  melde(z, 'geraeusch', { name: 'biom1-ei', x: g.x, y: g.y });
  for (const [a, b] of AUS_IHM.slice(0, zufallGanz(z.zufall, 3, 4))) {
    const p = { x: g.x, y: g.y, radius: 11 };
    bewegeKreis(z, p, a, b);
    melde(z, 'stelleGegnerAuf', { x: p.x, y: p.y, art: 'biom1-made', staerke: 'schwach' });
  }
}
