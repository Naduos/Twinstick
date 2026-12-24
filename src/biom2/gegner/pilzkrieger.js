// Pilzkrieger: rennt heran, holt mit seiner Keule aus und schlägt im Halbkreis zu.
import { verletze } from '../../kern/schaden.js';
import { jage, wechsle } from '../../kern/gegner/verhalten.js';
import { abstand, richtung, schussFrei } from '../../kern/gegner/wegsuche.js';
import { FLACH, kreis, linie } from '../formteile.js';
import { art } from './art.js';
import { augen, fuesse, hut, maleFaecher, maleKoerper, schrittbild, stacheln, tonVon } from './bild.js';

const AUSHOLEN = 40, SCHLAG = 9, PAUSE = 32;         // Schritte
const ANFANGEN = 58, ARM = 104;                      // große Reichweite (Wunsch von Nadu). Lücke, ab der er ausholt, und die der Schlag überbrückt

function schlage(z, g, spieler) {
  for (const s of spieler) {
    if (abstand(g, s) > g.radius + s.radius + ARM) continue;
    const r = richtung(g, s);
    if (r.x * g.blick.x + r.y * g.blick.y < -0.1) continue;            // ein Halbkreis nach vorn
    if (schussFrei(z, g, s, 4)) verletze(z, s, g.schaden, g.id);
  }
}

const teile = (g, r, lauf, arm) => {
  const [kx, ky] = arm < 0 ? [-r * 0.5, r * 1.45] : arm > 0 ? [r * 1.7, -r * 0.3] : [r * 0.95, r * 0.95], ton = tonVon(g, 3);
  return [
    ...fuesse(r, lauf, 'metall', 3),
    linie(0, r * 0.6, kx, ky, r * 0.3, 'metall', 3), linie(r * 0.1, -r * 0.7, r * 0.8, -r * 0.75, r * 0.28, 'metall', 3),
    linie(kx * 0.8, ky * 0.8, kx * 1.75, ky * 1.75, r * 0.4, 'kiste', 2), kreis(kx * 1.75, ky * 1.75, r * 0.52, 'kiste', 3),
    ...[-0.28, 0.02, 0.32].map((a) => kreis(kx * 1.75 + a * r, ky * 1.75 - a * r, r * 0.12, 'metall', 5, FLACH)),
    kreis(r * 0.48, 0, r * 0.62, 'metall', 4), ...augen(r * 0.86, r * 0.26, Math.max(0.9, r * 0.13)),
    ...stacheln(g, r * 0.9), ...hut(-r * 0.15, r * 0.86, 'pink', ton, [[-0.35, -0.35, 0.2], [0.3, -0.5, 0.14], [0.05, 0.12, 0.22], [-0.4, 0.45, 0.16], [0.45, 0.4, 0.15]]),
  ];
};

art({
  name: 'pilzkrieger', tarnung: 'pilz',
  handle(z, g, lage) {
    if (g.zustand === 'jagen') {
      if (lage.frei && lage.weit < g.radius + lage.ziel.radius + ANFANGEN) { g.blick = richtung(g, lage.ziel); wechsle(z, g, 'ausholen', AUSHOLEN); } else jage(z, g, lage);
    } else if (z.schritt >= g.bis) {
      if (g.zustand === 'ausholen') { schlage(z, g, lage.spieler); wechsle(z, g, 'schlagen', SCHLAG); } else if (g.zustand === 'schlagen') wechsle(z, g, 'pause', PAUSE); else wechsle(z, g, 'jagen');
    }
  },
  warne(ctx, z, g, x, y) { if (g.zustand === 'ausholen' || g.zustand === 'schlagen') maleFaecher(ctx, g, x, y, g.radius + ARM + 12, 1.67, g.zustand === 'schlagen'); },
  male(ctx, z, g, x, y) {
    const arm = g.zustand === 'ausholen' ? -1 : g.zustand === 'schlagen' ? 1 : 0, lauf = arm ? 0 : schrittbild(z, g);
    maleKoerper(ctx, g, x, y, `${arm}/${lauf}`, (r) => teile(g, r, lauf, arm), { weit: 3.7, schein: 'pink' });
  },
});
