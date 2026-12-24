// Malt Flammen an allem, was brennt, Eis an allem, was friert, Kettenblitze und Schilde um alles, was einen hat.
import { system } from './systeme.js';
import { PIXEL, figur, figurAus, maleFigur, maleSchein } from './pixel/bilder.js';
import { REIHEN, raster, streu } from './pixel/farben.js';
import { BLITZDAUER } from './wirkungen.js';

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

const eiskristall = (n) => figur(`eiskristall/${n}`, 10, 10, () => [
  { form: 'vieleck', punkte: [[-1.8, 3.6], [-2.4, -0.4], [n - 0.5, -4.2], [2.2, 0.2], [1.8, 3.6]], farbe: 'blau', ton: 4, flach: true },
  { form: 'vieleck', punkte: [[-1.2, 3], [-1.4, 0], [n - 0.5, -3], [0, 1]], farbe: 'blau', ton: 5, flach: true },
]);

// Eiskristalle am unteren Rand, darüber glitzert es
function maleFrost(ctx, z, o, { x, y }) {
  maleSchein(ctx, x, y, Math.round(o.radius / PIXEL) + 6, 'blau', 0.45);
  [[-0.75, 0.5], [-0.2, 0.85], [0.4, 0.75], [0.85, 0.3]].forEach(([dx, dy], i) => maleFigur(ctx, eiskristall(i % 2), x + dx * o.radius, y + dy * o.radius));
  const takt = Math.floor(z.schritt / 8);
  ctx.fillStyle = REIHEN.blau[5];
  for (let i = 0; i < 3; i++) {
    const dx = streu(takt, o.id, i) * 2 - 1, dy = streu(takt, o.id, i + 9) * 2 - 1;
    ctx.fillRect(x + Math.round((dx * o.radius) / PIXEL) * PIXEL, y + Math.round((dy * o.radius) / PIXEL) * PIXEL, PIXEL, PIXEL);
  }
}

// Gezackte Linie, die ihre Form alle paar Schritte ändert
function maleBlitz(ctx, z, b) {
  const alter = z.schritt - b.ab, dx = b.x2 - b.x, dy = b.y2 - b.y, l = Math.hypot(dx, dy) || 1;
  const stuecke = Math.max(2, Math.round(l / 26)), form = Math.floor(alter / 3), hell = alter < BLITZDAUER / 2, punkte = [];
  for (let i = 0; i <= stuecke; i++) {
    const quer = i === 0 || i === stuecke ? 0 : (streu(i, b.id, form) * 2 - 1) * 16;
    punkte.push([b.x + (dx * i) / stuecke - (dy / l) * quer, b.y + (dy * i) / stuecke + (dx / l) * quer]);
  }
  const strich = (dick, farbe) => {
    ctx.fillStyle = farbe;
    for (let i = 0; i < stuecke; i++) {
      const [ax, ay] = punkte[i], [bx, by] = punkte[i + 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) / PIXEL));
      for (let k = 0; k < n; k++) {
        const px = Math.round((ax + ((bx - ax) * k) / n) / PIXEL) * PIXEL, py = Math.round((ay + ((by - ay) * k) / n) / PIXEL) * PIXEL;
        ctx.fillRect(px - ((dick - 1) / 2) * PIXEL, py - ((dick - 1) / 2) * PIXEL, dick * PIXEL, dick * PIXEL);
      }
    }
  };
  maleSchein(ctx, b.x2, b.y2, 14, 'violett', hell ? 0.7 : 0.35);
  if (hell) strich(3, REIHEN.violett[3]);
  strich(1, REIHEN.violett[hell ? 5 : 4]);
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
    { ebene: 43, male(ctx, z, bild) { for (const o of alle(z)) if (o.frost) maleFrost(ctx, z, o, bild.pos(o)); } },
    { ebene: 44, male(ctx, z, bild) { for (const o of alle(z)) if (o.brennt) maleFlammen(ctx, z, o, bild.pos(o)); } },
    { ebene: 46, male(ctx, z, bild) { for (const o of alle(z)) if (o.schild) maleSchild(ctx, z, o, bild.pos(o)); } },
    { ebene: 51, male(ctx, z) { for (const b of z.blitze) maleBlitz(ctx, z, b); } },
  ],
});
