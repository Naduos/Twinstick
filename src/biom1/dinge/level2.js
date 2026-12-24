// Einrichtung von Level 2: Fels, Kristalle, Pflanzen und Knochen. Zum Bau hin werden Erdhügel und Kokons mehr.
import { inWand } from '../../kern/kollision.js';
import { waehle, zufall, zufallGanz } from '../../kern/zufall.js';

const NATUR = [
  (e, r) => { const c = e.irgendwo('brocken', r); if (c) e.dazu(['stein', 'brocken', 'stein'], r, c, zufallGanz(e.q, 1, 3), 110); },
  (e, r) => { const c = e.irgendwo('kristall', r, 'wand'); if (c) e.dazu(['kristall', 'stein'], r, c, zufallGanz(e.q, 1, 2), 110); },
  (e, r) => { const c = e.irgendwo('pflanze', r); if (c) e.dazu(['pflanze', 'pflanze', 'stein'], r, c, zufallGanz(e.q, 1, 3), 120); },
  (e, r) => { const c = e.irgendwo('rippen', r, 'frei', 60); if (c) e.dazu(['schaedel'], r, c, 1, 230); },
  (e, r) => { e.irgendwo('schaedel', r); },
];
const INSEKTEN = [
  (e, r) => { const c = e.irgendwo('huegel', r); if (c) e.dazu(['huegel', 'kokon0', 'huegel'], r, c, zufallGanz(e.q, 1, 3), 130); },
  (e, r) => { const c = e.irgendwo('kokon0', r, 'wand'); if (c) e.dazu(['kokon0', 'kokon1'], r, c, zufallGanz(e.q, 2, 4), 100); },
];

// Treibsand liegt nur dort, wo man rundherum daran vorbeikommt, und nie direkt am Anfang.
function legeTreibsand(e, welt, soviel) {
  const gruben = [], rund = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]];
  for (let v = 0; v < 400 && gruben.length < soviel; v++) {
    const r = waehle(e.q, welt.raeume.slice(1)), { x, y } = e.stelle(r), radius = zufallGanz(e.q, 105, 165);
    if (rund.some(([a, b]) => inWand({ welt }, x + a * (radius + 45), y + b * (radius + 45), 45))) continue;
    if (gruben.some((g) => (g.x - x) ** 2 + (g.y - y) ** 2 < (g.radius + radius + 260) ** 2)) continue;
    gruben.push({ x: Math.round(x), y: Math.round(y), radius });
    e.sperre(x, y, radius + 25);
  }
  return gruben;
}

export function richteLevel2(e, welt) {
  welt.treibsand = legeTreibsand(e, welt, zufallGanz(e.q, 7, 9));
  for (const r of welt.raeume) {
    for (let n = Math.round(r.flaeche / 105000); n > 0; n--) waehle(e.q, zufall(e.q) < r.stufe * 0.85 - 0.12 ? INSEKTEN : NATUR)(e, r);
  }
}
