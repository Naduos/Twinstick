// Schütze mit verbogenem Lauf: Seine Schüsse fliegen in Kurven, mal links, mal rechts herum.
import { maleSchein } from '../../../kern/pixel/bilder.js';
import { zufall } from '../../../kern/zufall.js';
import { FLACH, RUND, kasten, kreis, linie, vieleck } from '../../bilder/teile.js';
import { auge, kabel, maleGegner } from '../bild.js';
import { fernkampf, zieltGerade } from '../fernkampf.js';
import { kurvenschuss } from '../kurven.js';
import { eigenerGegner } from '../werte.js';

const teile = () => [
  kasten(-1, -8, 16, 4.5, 'kette', 3, { ecke: 1 }), kasten(-1, 8, 16, 4.5, 'kette', 3, { ecke: 1 }),
  linie(1, 5, 9, 5, 5, 'metall', 2), linie(9, 5, 15, 3.5, 3.4, 'metall', 3), kreis(16, 3.2, 1.2, 'rot', 4, FLACH),
  kasten(-1, 0, 13, 13, 'gegner', 3, { ecke: 3, rost: 0.7 }), vieleck([[-6, -6], [1, -6], [-1, -1], [-6, 0]], 'huelle', 3, { rost: 0.4 }),
  kabel(1, -6, 5, -10), kabel(2, -6, 8, -8, 'gelb'), kreis(-1, 1, 4.4, 'gegner', 4, RUND), ...auge(1.5, 1, 1.3),
];

eigenerGegner({
  name: 'biom1-schuetze', level: 1, leben: 100, schaden: 12, tempo: 200, radius: 24,
  ...fernkampf({
    weite: 480, zuNah: 240, zielen: 42, fest: 6, schuesse: 2, takt: 16, pause: 70,
    feuere(z, g, opfer, nr) {
      if (!nr) g.seite = zufall(z.zufall) < 0.5 ? 1 : -1;
      kurvenschuss(z, g, opfer, nr % 2 ? -g.seite : g.seite, { tempo: 430, radius: 6 });
    },
  }),
  malePixel(ctx, z, g, x, y) {
    maleGegner(ctx, g, x, y, 'steht', 44, teile);
    if (zieltGerade(g)) maleSchein(ctx, x + g.blick.x * 42 - g.blick.y * 9, y + g.blick.y * 42 + g.blick.x * 9, 9, 'rot', 0.8);
  },
});
