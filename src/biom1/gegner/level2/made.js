// Made: wenig Leben, kommt in großer Zahl und kreist die Spieler ein. Fünf zählen wie ein Gegner.
// "biom1-maden" ist ein Fünferpack: Auf der Karte ist es ein einziger Gegner, beim Aufstellen werden fünf Maden daraus.
import { bewegeKreis, kreiseTreffen } from '../../../kern/kollision.js';
import { fahre, jage } from '../../../kern/gegner/verhalten.js';
import { richtung } from '../../../kern/gegner/wegsuche.js';
import { verletze } from '../../../kern/schaden.js';
import { melde } from '../../../kern/systeme.js';
import { FLACH, kreis, linie, vieleck } from '../../bilder/teile.js';
import { maleGegner } from '../bild.js';
import { normiert } from '../hilfen.js';
import { beide, wurm } from '../rasse.js';
import { eigenerGegner } from '../werte.js';

export const PACK = 5;
export const HEILUNG = 1 / 18 / PACK;  // Chance auf Heilung, bei normalen Gegnern ist es 1 / 18
const VERTEILT = [[0, 0], [30, 8], [-28, 14], [10, -30], [-8, 34]];
const BILDER = 6;

const teile = (n) => {
  const w = (n / BILDER) * 2 * Math.PI, y = (i) => Math.sin(w + i);
  return [
    ...wurm(w, [-6, -3, 0, 3], 3.4, 'knochen', 4), ...[-4, -1, 2].map((x, i) => linie(x, y(i) - 1.6, x, y(i) + 1.6, 1, 'violett', 4, FLACH)),
    vieleck([[4, -2.6], [6, -3.2], [10, 0], [6, 3.2], [4, 2.6]], 'violett', 3), ...beide((s) => [kreis(6.4, s * 2, 0.9, 'pink', 4, FLACH)]),
  ];
};

// Ein Bruchteil eines Gegners: Nur die erste von fünf kann etwas fallen lassen, und für die Reparatur zählt jede ein Fünftel
export function zaehltWenig(g, erste) {
  g.anteil = 1 / PACK;
  g.heilungschance = HEILUNG;
  if (!erste) g.staerke = 'klein';
}

const made = {
  level: 2, leben: 15, schaden: 5, tempo: 185, radius: 11, zaehlt: 'mittel',
  handle(z, g, lage) {
    const r = richtung(g, lage.ziel), opfer = lage.spieler.find((s) => kreiseTreffen(g, s));
    if (opfer) verletze(z, opfer, g.schaden, g.id);
    if (!lage.frei) { jage(z, g, lage); return; }
    // Von weitem fährt jede einen anderen Bogen, so kommen sie von allen Seiten
    const quer = lage.weit > 110 ? (((g.id * 2) % 5) - 2) * 0.62 : 0;
    g.blick = normiert(r.x - r.y * quer, r.y + r.x * quer);
    fahre(z, g, g.blick, g.tempo);
  },
  malePixel(ctx, z, g, x, y) {
    const n = Math.floor(z.schritt / 5 + g.id) % BILDER;
    maleGegner(ctx, g, x, y, n, 24, () => teile(n), { hoehe: 2, schein: g.wach ? 'violett' : null });
  },
};

eigenerGegner({ ...made, name: 'biom1-made', neu(z, g) { zaehltWenig(g, false); } });

eigenerGegner({
  ...made, name: 'biom1-maden',
  neu(z, g) {
    g.art = 'biom1-made';
    zaehltWenig(g, true);
    for (const [a, b] of VERTEILT.slice(1)) {
      const p = { x: g.x, y: g.y, radius: g.radius };
      bewegeKreis(z, p, a, b);
      melde(z, 'stelleGegnerAuf', { x: p.x, y: p.y, art: 'biom1-made', staerke: 'schwach' });
    }
  },
});
