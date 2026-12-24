// Säurespucker: hält Abstand und spuckt drei Ladungen Säure, die größere Pfützen hinterlassen. Die mittlere zielt dorthin,
// wo man gerade hinfährt.
import { maleSchein } from '../../../kern/pixel/bilder.js';
import { FLACH, RUND, kreis, linie } from '../../bilder/teile.js';
import { maleGegner } from '../bild.js';
import { fernkampf, zieltGerade } from '../fernkampf.js';
import { vorhalt } from '../hilfen.js';
import { beide, beine, brust, kopf, leib } from '../rasse.js';
import { spucke } from '../saeure.js';
import { eigenerGegner } from '../werte.js';

const DAUER = 36;

const teile = (auf, puls) => [
  ...beine(0.95), ...leib(17, 5), kreis(-10, 0, 7.6 + puls * 0.7, 'gruen', 2, RUND), kreis(-12, -2.6, 1.8, 'gruen', 4, FLACH), kreis(-7, 2.6, 1.3, 'gruen', 4, FLACH),
  ...[-15, -10.5, -6].map((x) => linie(x, -6, x, 6, 0.9, 'violett', 2, FLACH)), brust(2),
  ...beide((s) => [linie(5, s * 2, 10, s * 7, 2.2, 'violett', 3), linie(10, s * 7, 14, s * 4, 1.6, 'knochen', 4)]), ...kopf(11), kreis(17, 0, auf ? 2.6 : 1.4, 'gruen', auf ? 5 : 4, FLACH),
];

eigenerGegner({
  name: 'biom1-spucker', level: 3, leben: 170, schaden: 14, tempo: 195, radius: 25,
  ...fernkampf({
    weite: 480, zuNah: 240, zielen: 36, fest: 8, schuesse: 3, takt: 17, pause: 80,
    feuere(z, g, opfer, nr) { spucke(z, g, nr === 1 ? vorhalt(opfer, DAUER) : opfer, { radius: 52, pfuetze: 66, dauer: DAUER, vorn: 45 }); },
  }),
  malePixel(ctx, z, g, x, y) {
    const auf = zieltGerade(g) ? 1 : 0, puls = Math.floor(z.schritt / (auf ? 5 : 16) + g.id) % 2;
    maleGegner(ctx, g, x, y, `${auf}/${puls}`, 70, () => teile(auf, puls), { schein: g.wach ? 'violett' : null });
    if (auf) maleSchein(ctx, x + g.blick.x * 45, y + g.blick.y * 45, 9, 'gruen', 0.8);
  },
});
