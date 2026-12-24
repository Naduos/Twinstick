// Selbstzerleger: verschießt Teile von sich selbst. Jeder Schuss kostet ihn Leben, zuletzt verschießt er seinen Kern.
import { geschossbild } from '../../../kern/geschossbild.js';
import { maleSchein } from '../../../kern/pixel/bilder.js';
import { verletze } from '../../../kern/schaden.js';
import { FLACH, RUND, kasten, kreis, linie, vieleck } from '../../bilder/teile.js';
import { auge, kabel, maleGegner } from '../bild.js';
import { fernkampf, schuss } from '../fernkampf.js';
import { eigenerGegner } from '../werte.js';

const LEBEN = 170, KOSTET = 20;        // so viel Leben kostet ihn ein Schuss
const KERN = 1.4;                      // so viel mal mehr Schaden macht der Kern

// rest: 3 = heil, 0 = fast nur noch Gerippe. zieht: so weit ist der Arm zurückgezogen
const teile = (rest, zieht) => [
  kasten(-1, -9, 17, 5, 'kette', 3, { ecke: 1 }),
  ...(rest > 1 ? [kasten(-1, 9, 17, 5, 'kette', 3, { ecke: 1 })] : [linie(-7, 7, 5, 7, 1.4, 'metall', 2), kreis(-5, 8, 1.8, 'metall', 3), kreis(3, 8, 1.8, 'metall', 3)]),
  kasten(-1, 0, 15, 14, 'kette', 2, { ecke: 2 }), linie(-7, -4, 5, -4, 1.4, 'metall', 3), linie(-7, 0, 5, 0, 1.4, 'metall', 2), linie(-7, 4, 5, 4, 1.4, 'metall', 3),
  ...(rest > 0 ? [kasten(-5, -4, 8, 7, 'gegner', 3, { rost: 0.7 })] : [kabel(-6, -6, -1, -2)]),
  ...(rest > 1 ? [kasten(-5, 4, 8, 7, 'huelle', 3, { rost: 0.5 })] : [kabel(-6, 5, 0, 2, 'gelb')]),
  ...(rest > 2
    ? [vieleck([[0, -7], [6, -5], [7, 0], [1, 0]], 'gegner', 3, { rost: 0.6 }), vieleck([[0, 1], [7, 1], [5, 7], [0, 7]], 'gegner', 2, { rost: 0.6 })]
    : [kreis(-1, 1, 3, 'kette', 0, FLACH), kreis(-1, 1, 1.6, 'feuer', 3, FLACH)]),
  linie(-6, -zieht, 14, -zieht, 1.6, 'metall', 4), kasten(9, -4, 13, 2, 'metall', 3), kasten(9, 4, 13, 2, 'metall', 3),
  kasten(16, -4, 2, 3, 'gelb', 4, FLACH), kasten(16, 4, 2, 3, 'gelb', 4, FLACH), ...auge(3.5, 0, 1.5),
];

geschossbild('biom1-platte', { groesse: 20, teile: () => [vieleck([[-5, -4], [4, -5], [6, 1], [2, 5], [-5, 3]], 'gegner', 3, { rost: 0.6 }), kasten(0, 0, 3, 3, 'kette', 1)] });
geschossbild('biom1-rad', { groesse: 16, teile: () => [kreis(0, 0, 4.6, 'kette', 3), kreis(0, 0, 2.4, 'metall', 3), kreis(0, 0, 0.9, 'kette', 0, FLACH)] });
geschossbild('biom1-kern', { groesse: 18, teile: () => [kreis(0, 0, 5, 'feuer', 2, RUND), kreis(0, 0, 3, 'feuer', 4, FLACH), kreis(1, -1, 1.2, 'feuer', 5, FLACH)] });

export const zerlegerkosten = (g) => (g.maxLeben * KOSTET) / LEBEN;

eigenerGegner({
  name: 'biom1-zerleger', level: 1, leben: LEBEN, schaden: 25, tempo: 170, radius: 26, zaehlt: 'zaeh',
  ...fernkampf({
    weite: 460, zuNah: 210, zielen: 46, fest: 14, pause: 70,
    feuere(z, g) {
      const kosten = zerlegerkosten(g), letzter = g.leben <= kosten;
      schuss(z, g, {
        vorn: 30, radius: 11, tempo: letzter ? 640 : 560, schaden: g.schaden * (letzter ? KERN : 1),
        aussehen: letzter ? 'biom1-kern' : g.id % 2 === Math.floor(g.leben / kosten) % 2 ? 'biom1-platte' : 'biom1-rad',
      });
      verletze(z, g, kosten, g.id);
    },
  }),
  malePixel(ctx, z, g, x, y) {
    const rest = Math.min(3, Math.floor((g.leben / g.maxLeben) * 4)), zieht = g.zustand === 'zielen' ? 3 : 0;
    maleGegner(ctx, g, x, y, `${rest}/${zieht}`, 44, () => teile(rest, zieht));
    if (zieht) maleSchein(ctx, x + g.blick.x * 40, y + g.blick.y * 40, 10, g.leben <= zerlegerkosten(g) ? 'feuer' : 'rot', 0.8);
  },
});
