// Einrichtung von Level 3: jede Kammerart hat ihre eigene. Der Boden bleibt sonst leer, damit man die Übersicht behält.
import { waehle, zufall, zufallGanz } from '../../kern/zufall.js';

const EIER = ['ei0', 'ei1', 'ei2', 'ei1'];

const RICHTE = {
  start(e, r) { const c = e.irgendwo('beutebuendel', r, 'wand'); if (c) e.dazu(['kokon0'], r, c, 1); },
  // Gelege am Rand und eins in der Mitte
  brut(e, r, welt, viel) {
    for (let n = 0; n < Math.max(2, Math.round(viel * 1.6)); n++) {
      const c = e.irgendwo(waehle(e.q, EIER), r, n % 3 === 2 ? 'frei' : 'wand');
      if (c) e.dazu(EIER, r, c, zufallGanz(e.q, 3, 6), 58);
    }
  },
  // Lachen am Boden, sie bremsen alle
  schleim(e, r, welt, viel) {
    for (let n = 0; n < Math.max(3, Math.round(viel * 2.4)); n++) {
      const { x, y } = e.stelle(r);
      welt.schleim.push({ x: Math.round(x), y: Math.round(y), rx: zufallGanz(e.q, 120, 220), ry: zufallGanz(e.q, 80, 150) });
    }
    for (let n = 0; n < viel; n++) e.irgendwo('schleimblase', r);
    if (viel > 2) e.irgendwo('kokon1', r, 'wand');
  },
  kult(e, r) {
    e.irgendwo('kokon0', r, 'wand'); e.irgendwo('beutebuendel', r, 'wand'); e.irgendwo('beutebuendel', r, 'wand');
  },
  beute(e, r, welt, viel) {
    for (let n = 0; n < viel; n++) {
      const c = e.irgendwo(waehle(e.q, ['beutebuendel', 'kokon0', 'kokon1']), r, 'wand');
      if (c && zufall(e.q) < 0.7) e.dazu(['kokon0', 'kokon1', 'beutebuendel'], r, c, 1, 100);
    }
  },
};

export function richteLevel3(e, welt) {
  welt.schleim = [];
  for (const r of welt.raeume) if (r.art === 'kult') e.genau('altar', r.mitte.x, r.mitte.y);
  for (const r of welt.raeume) RICHTE[r.art](e, r, welt, r.flaeche / 170000);
}
