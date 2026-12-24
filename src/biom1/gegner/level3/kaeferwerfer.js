// Käferwerfer: groß und langsam, trägt Platzkäfer in den Mulden auf seinem Rücken und wirft nur damit.
import { FLACH, RUND, kasten, kreis, linie, vieleck } from '../../bilder/teile.js';
import { maleGegner } from '../bild.js';
import { fernkampf } from '../fernkampf.js';
import { vorhalt } from '../hilfen.js';
import { beide, kopf } from '../rasse.js';
import { eigenerGegner } from '../werte.js';
import { wirfKaefer } from './platzkaefer.js';

const MULDEN = [[-17, -4], [-17, 5], [-8, -6], [-8, 5], [1, 0]];

// voll: so viele Mulden sind gefüllt. wurf: 1 = die Arme sind vorn
const teile = (voll, wurf) => [
  ...beide((s) => [[-13, -21, -26], [-4, -6, -9], [6, 9, 12]].flatMap(([a, b, c]) => [linie(a, s * 9, b, s * 18, 3, 'chitin', 5), linie(b, s * 18, c, s * 24, 2, 'violett', 4)])),
  vieleck([[8, -8], [0, -13], [-14, -14], [-25, -8], [-28, 0], [-25, 8], [-14, 14], [0, 13], [8, 8]], 'violett', 2), vieleck([[4, -6], [-4, -10], [-15, -10], [-22, -5], [-23, 0], [-22, 5], [-15, 10], [-4, 10], [4, 6]], 'violett', 1),
  ...MULDEN.flatMap(([x, y], i) => [kreis(x, y, 4.6, 'chitin', 0, FLACH), ...(i < voll ? [kreis(x, y, 4, 'gruen', 2, RUND), kreis(x - 1.2, y - 1.2, 1.1, 'gruen', 5, FLACH)] : [])]),
  kasten(10, 0, 10, 12, 'violett', 3, { ecke: 3 }),
  ...beide((s) => (wurf ? [linie(10, s * 5, 20, s * 13, 4, 'violett', 3), linie(20, s * 13, 31, s * 9, 3, 'knochen', 4)] : [linie(10, s * 5, 15, s * 15, 4, 'violett', 3), linie(15, s * 15, 25, s * 10, 3, 'knochen', 4)])), ...kopf(17, 1.25, 3),
];

eigenerGegner({
  name: 'biom1-kaeferwerfer', level: 3, leben: 450, schaden: 20, tempo: 115, radius: 40, zaehlt: 'zaeh',
  ...fernkampf({
    weite: 580, zuNah: 260, zielen: 34, fest: 0, schuesse: 3, takt: 24, pause: 95,
    feuere(z, g, opfer, nr) { g.wurfAm = z.schritt; wirfKaefer(z, g, nr === 1 ? vorhalt(opfer, 40) : opfer); },
  }),
  malePixel(ctx, z, g, x, y) {
    const wurf = z.schritt - (g.wurfAm ?? -99) < 12 ? 1 : 0, voll = MULDEN.length - (g.zustand === 'feuern' ? g.nr : wurf);
    maleGegner(ctx, g, x, y, `${voll}/${wurf}`, 92, () => teile(voll, wurf), { hoehe: 4, schein: g.wach ? 'violett' : null });
  },
});
