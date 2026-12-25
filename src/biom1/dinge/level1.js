// Einrichtung von Level 1: nah an der Ankunft Technik der Station, weiter draußen immer mehr Schrott.
import { waehle, zufall, zufallGanz } from '../../kern/zufall.js';

const LAGER = ['frachtkiste', 'frachtkiste', 'containerMint', 'explosivfass'];
const TECHNIK = [
  (e, r) => { const c = e.irgendwo(waehle(e.q, ['containerOrange', 'containerMint']), r, 'wand'); if (c) e.dazu(LAGER, r, c, zufallGanz(e.q, 2, 4)); },
  (e, r) => { const c = e.irgendwo('silo', r, 'wand'); if (c) { e.dazu(['silo', 'rohr'], r, c, 2, 150); e.dazu(['explosivfass'], r, c, 1); } },
  (e, r) => { const c = e.irgendwo('solarfeld', r, 'frei'); if (c) for (const [a, b] of [[1, 0], [0, 1], [1, 1]]) if (zufall(e.q) < 0.75) e.genau('solarfeld', c.x + a * (c.b + 82), c.y + b * (c.h + 82), c.viertel); },
  (e, r) => { const c = e.irgendwo('antenne', r); if (c) e.dazu(['frachtkiste', 'rohr'], r, c, 2, 140); },
  (e, r) => { const c = e.irgendwo('tank', r, 'wand'); if (c) e.dazu(['tank', 'rohr', 'explosivfass'], r, c, 2, 140); },
];
const SCHROTT = ['wrack0', 'wrack1', 'wrack2', 'schrott0', 'schrott1'];
const DRAUSSEN = [
  (e, r) => { const c = e.irgendwo('rumpf', r); if (c) e.dazu(SCHROTT, r, c, zufallGanz(e.q, 2, 4), 190); },
  (e, r) => { const c = e.irgendwo(waehle(e.q, SCHROTT), r); if (c) e.dazu(SCHROTT, r, c, zufallGanz(e.q, 2, 4), 120); },
  (e, r) => { const c = e.irgendwo(waehle(e.q, SCHROTT), r, 'frei'); if (c) e.dazu([...SCHROTT, 'explosivfass'], r, c, 2, 130); },
  (e, r) => { const c = e.irgendwo('brocken', r, 'wand'); if (c) e.dazu(['stein', 'brocken'], r, c, 2, 100); },
];

export function richteLevel1(e, welt) {
  for (const r of welt.raeume) {
    for (let n = Math.round(r.flaeche / 150000); n > 0; n--) waehle(e.q, zufall(e.q) < r.stufe * 1.15 - 0.05 ? DRAUSSEN : TECHNIK)(e, r);
    e.irgendwo('stein', r);
  }
}
