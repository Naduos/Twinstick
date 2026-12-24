// Tankbot: fährt auf die Spieler zu. Besiegt bleibt er liegen, ein roter Kreis warnt eine Sekunde, dann explodiert er
// und trifft auch Gegner. Kommt er ganz heran, geht er von selbst kaputt, mit derselben Warnung.
// z.biom1.tanks: { x, y, blick, ab, radius, schaden, von }
import { gedreht, maleFigur, maleSchein } from '../../../kern/pixel/bilder.js';
import { maleWarnkreis } from '../../../kern/pixel/explosion.js';
import { explodiere } from '../../../kern/einrichtung.js';
import { jage } from '../../../kern/gegner/verhalten.js';
import { verletze } from '../../../kern/schaden.js';
import { bebe } from '../../../kern/kamera.js';
import { melde } from '../../../kern/systeme.js';
import { FLACH, RUND, kasten, kreis, linie } from '../../bilder/teile.js';
import { auge, maleGegner } from '../bild.js';
import { eigenerGegner } from '../werte.js';

export const LUNTE = 60;               // Schritte vom Ende bis zur Explosion
const REICHWEITE = 135, NAH = 14;

const teile = (kaputt, hell) => [
  linie(-3, -5, -9, -10, 2.4, 'kette', 3), ...(kaputt ? [] : [linie(4, -5, 8, -10, 2.4, 'kette', 3)]), linie(-3, 5, -9, 10, 2.4, 'kette', 3), linie(4, 5, 8, 9, 2.4, 'kette', 3),
  kasten(1, 0, 14, 12, 'gegner', kaputt ? 2 : 3, { ecke: 3, rost: 0.6 }), kasten(-4, 0, 11, 15, 'rot', hell ? 4 : 2, { ecke: 4, ...RUND }),
  kasten(-4, -3.5, 11, 1.4, 'metall', 3), kasten(-4, 3.5, 11, 1.4, 'metall', 3), linie(-7, -1, -4, 1, 1, 'kette', 0, FLACH), linie(-4, 1, -2, -1, 1, 'kette', 0, FLACH),
  kreis(-5, 0, hell ? 2.4 : 1.3, 'feuer', hell ? 5 : 4, FLACH), kasten(6, 0, 3, 7, 'gelb', kaputt ? 1 : 3, FLACH), ...(kaputt ? [kreis(6, 0, 1.8, 'kette', 0, FLACH)] : auge(6, 0, 1.2)),
];

eigenerGegner({
  name: 'biom1-tankbot', level: 1, leben: 55, schaden: 35, tempo: 285, radius: 23,
  neu() {},
  handle(z, g, lage) {
    if (lage.weit < g.radius + lage.ziel.radius + NAH) verletze(z, g, g.leben + (g.schild?.rest ?? 0), g.id);
    else jage(z, g, lage);
  },
  malePixel(ctx, z, g, x, y) { maleGegner(ctx, g, x, y, 'steht', 40, () => teile(false, false)); },
});

export function legeTankHin(z, g) {
  if (g.art !== 'biom1-tankbot') return;
  z.biom1.tanks.push({ x: g.x, y: g.y, blick: g.blick, ab: z.schritt, radius: REICHWEITE, schaden: g.schaden, von: g.id });
  melde(z, 'geraeusch', { name: 'biom1-lunte', x: g.x, y: g.y });
}

export function rechneTanks(z) {
  const b = z.biom1, jetzt = b.tanks.filter((t) => z.schritt >= t.ab + LUNTE);
  if (!jetzt.length) return;
  b.tanks = b.tanks.filter((t) => !jetzt.includes(t));
  for (const { x, y, radius, schaden, von } of jetzt) { bebe(z, 6, 16); explodiere(z, { x, y, radius, schaden, von }); }
}

export function maleTanks(ctx, z) {
  for (const t of z.biom1.tanks) {
    const alter = z.schritt - t.ab, takt = alter < LUNTE / 2 ? 12 : 6, hell = alter % takt < takt / 2;
    maleWarnkreis(ctx, t.x, t.y, t.radius);
    if (hell) maleSchein(ctx, t.x, t.y, 22, 'rot', 0.7);
    maleFigur(ctx, gedreht(`biom1-tankbot/kaputt/${hell}`, 40, t.blick, () => teile(true, hell)), t.x, t.y, 2);
  }
}
