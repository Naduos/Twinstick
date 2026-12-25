// Made: wenig Leben, kommt in großer Zahl und kreist die Spieler ein.
import { FLACH, kreis, linie, vieleck } from '../../bilder/teile.js';
import { maleGegner } from '../bild.js';
import { beide, wurm } from '../rasse.js';
import { krieche, schwarm } from '../schwarm.js';

const BILDER = 6;

const teile = (n) => {
  const w = (n / BILDER) * 2 * Math.PI, y = (i) => Math.sin(w + i);
  return [
    ...wurm(w, [-6, -3, 0, 3], 3.4, 'knochen', 4), ...[-4, -1, 2].map((x, i) => linie(x, y(i) - 1.6, x, y(i) + 1.6, 1, 'violett', 4, FLACH)),
    vieleck([[4, -2.6], [6, -3.2], [10, 0], [6, 3.2], [4, 2.6]], 'violett', 3), ...beide((s) => [kreis(6.4, s * 2, 0.9, 'pink', 4, FLACH)]),
  ];
};

schwarm({
  name: 'biom1-made', pack: 'biom1-maden', level: 2, leben: 15, schaden: 5, tempo: 185, radius: 11, zaehlt: 'mittel',
  handle: krieche,
  malePixel(ctx, z, g, x, y) {
    const n = Math.floor(z.schritt / 5 + g.id) % BILDER;
    maleGegner(ctx, g, x, y, n, 24, () => teile(n), { hoehe: 2, schein: g.wach ? 'violett' : null });
  },
});
