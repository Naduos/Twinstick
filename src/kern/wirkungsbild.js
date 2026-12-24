// Malt Flammen an allem, was brennt, und Schilde um alles, was einen hat.
import { system } from './systeme.js';
import { PIXEL, figur, figurAus, maleFigur, maleSchein } from './pixel/bilder.js';
import { REIHEN, raster } from './pixel/farben.js';

const BLITZ = 6;                      // Schritte, die ein Treffer am Schild aufleuchtet
const ENDE = 60;                      // so lange vorher blinkt ein Schild, der abläuft

const flamme = (n) => figur(`flamme/${n}`, 10, 12, () => {
  const s = [-1, 0, 1, 0][n];
  return [
    { form: 'vieleck', punkte: [[-3, 4], [-3.4, 0], [s, -5], [3.4, 0], [3, 4]], farbe: 'feuer', ton: 2, flach: true },
    { form: 'vieleck', punkte: [[-2, 4], [-2, 1], [s * 0.6, -2.4], [2, 1], [2, 4]], farbe: 'feuer', ton: 3, flach: true },
    { form: 'vieleck', punkte: [[-1, 4], [0, 1], [1, 4]], farbe: 'feuer', ton: 5, flach: true },
  ];
});

function maleFlammen(ctx, z, o, { x, y }) {
  maleSchein(ctx, x, y, 16, 'feuer', 0.4);
  [[-0.5, 0.1], [0.45, 0.3], [0, -0.35]].forEach(([dx, dy], i) => {
    maleFigur(ctx, flamme((Math.floor(z.schritt / 5) + i + o.id) % 4), x + dx * o.radius, y + dy * o.radius);
  });
}

// Kuppel aus gerasterten Punkten mit hellem Rand. voll: 0 bis 3, wie viel vom Schild noch da ist
function schildbild(r, voll, blitz) {
  const g = 2 * r + 2, farben = [];
  for (let n = 0; n < g * g; n++) {
    const px = n % g, py = Math.floor(n / g), u = px + 0.5 - g / 2, v = py + 0.5 - g / 2, d = Math.hypot(u, v) / r;
    if (d > 1) farben.push(null);
    else if (d > 1 - 1.4 / r) farben.push(raster(px, py) < 0.4 + voll * 0.2 ? REIHEN.mint[blitz ? 5 : 4] : null);
    else farben.push(raster(px, py) < (blitz ? 0.35 : 0.1) * d + (u + v < -r * 0.8 ? 0.12 : 0) ? REIHEN.mint[blitz ? 4 : 3] : null);
  }
  return { b: g, h: g, farben };
}

function maleSchild(ctx, z, o, { x, y }) {
  const { rest, voll, bis, getroffenAm } = o.schild, ende = bis - z.schritt;
  if (ende < ENDE && ende % 12 < 5) return;
  const r = Math.round((o.radius + 16) / PIXEL), stufe = Math.min(3, Math.floor((rest / voll) * 4));
  const blitz = getroffenAm !== null && z.schritt - getroffenAm < BLITZ;
  maleSchein(ctx, x, y, r + 5, 'mint', blitz ? 0.5 : 0.2);
  maleFigur(ctx, figurAus(`schild/${r}/${stufe}/${blitz}`, () => schildbild(r, stufe, blitz)), x, y);
}

const alle = (z) => [...z.gegner, ...z.spieler].filter((o) => !o.tot);

system({
  name: 'wirkungsbild',
  zeichnen: [
    { ebene: 44, male(ctx, z, bild) { for (const o of alle(z)) if (o.brennt) maleFlammen(ctx, z, o, bild.pos(o)); } },
    { ebene: 46, male(ctx, z, bild) { for (const o of alle(z)) if (o.schild) maleSchild(ctx, z, o, bild.pos(o)); } },
  ],
});
