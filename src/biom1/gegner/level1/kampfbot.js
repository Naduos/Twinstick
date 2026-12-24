// Kleiner Kampfbot: kommt in Gruppen und schießt Salven aus zwei kurzen Läufen. Die stärkere Variante steht in level2/.
import { maleSchein } from '../../../kern/pixel/bilder.js';
import { FLACH, RUND, kasten, kreis, linie } from '../../bilder/teile.js';
import { auge, maleGegner } from '../bild.js';
import { fernkampf, schuss, zieltGerade } from '../fernkampf.js';
import { eigenerGegner } from '../werte.js';

const teile = ({ unten = [], oben = [] }) => [
  ...unten, kreis(-3, -5, 2.4, 'kette', 3), kreis(-3, 5, 2.4, 'kette', 3), kreis(4, -4.4, 2, 'kette', 3), kasten(4, 5.4, 4, 2.4, 'kette', 3, { dreh: 0.7 }),
  linie(1, -2, 9, -2, 1.7, 'metall', 3), linie(1, 2, 9, 2, 1.7, 'metall', 3), kreis(0, 0, 5, 'gegner', 3, { ...RUND, rost: 0.6 }), kasten(-3, 0, 2, 6, 'gelb', 3, FLACH),
  linie(-4, 2, -8, 5, 1, 'metall', 3), ...oben, ...auge(1, 0, 1.2),
];

// laeufe: seitliche Lage der Läufe, alle schießen auf einmal. salve: Werte für fernkampf
export const kampfbot = ({ laeufe, salve, dazu = {}, ...werte }) => eigenerGegner({
  radius: 15, zaehlt: 'schwach',
  ...fernkampf({
    weite: 340, zuNah: 150, zielen: 32, fest: 8, pause: 75, ...salve,
    feuere(z, g, opfer, nr) { for (const quer of laeufe(nr)) schuss(z, g, { quer, vorn: 22, tempo: 470, radius: 4 }); },
  }),
  malePixel(ctx, z, g, x, y) {
    maleGegner(ctx, g, x, y, 'steht', 28, () => teile(dazu), { hoehe: 2 });
    if (zieltGerade(g)) maleSchein(ctx, x + g.blick.x * 24, y + g.blick.y * 24, 6, 'rot', 0.8);
  },
  ...werte,
});

kampfbot({ name: 'biom1-kampfbot', level: 1, leben: 50, schaden: 6, tempo: 265, laeufe: (nr) => [nr % 2 ? 5 : -5], salve: { schuesse: 3, takt: 7 } });
