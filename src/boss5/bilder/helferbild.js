// Verpilzte Mini-Bots und Pilzlinge, dazu der Boden, der vorher aufbricht.
import { LEBENSREIHE, REIHEN, UMRISS, streu } from '../../kern/pixel/farben.js';
import { PIXEL, figur, gedreht, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { HELFER } from '../zahlen.js';
import { BOT, helfer, kampf } from '../zustand.js';
import { FLACH, hut, imKreis, kasten, kreis, linie, moos } from './teile.js';

const bot = (lauf) => () => [
  ...[-1, 1].flatMap((s) => [kasten(0, s * 6, 15, 4.4, 'kette', 3, { ecke: 1 }), ...[-6, -3, 0, 3, 6].map((x) => kasten(x + lauf, s * 6, 1, 3.6, 'kette', 5, FLACH))]),
  kasten(0, 0, 13, 9, 'metall', 2, { ecke: 2, rost: 0.9 }), kasten(7, 0, 4, 7, 'metall', 3, { ecke: 1 }), kasten(6, 0, 2, 3, 'rot', 4, FLACH),
  linie(-1, 0, -7, -6, 1.2, 'metall', 3), ...moos(-4, 3, 2.6), ...hut(-2, -1.5, 3.8, 'pink'), ...hut(-6, 2.6, 2.2, 'violett'),
];
// hoch: 0 geduckt, 1 normal, 2 im Sprung
const pilzling = (hoch) => () => [
  ...imKreis(5, (c, s) => linie(c * 3, s * 3, c * (7 + hoch), s * (7 + hoch), 2.2, 'violett', 2), 0.6),
  kreis(0, 0, 6.6, 'rauch', 4), ...hut(-1, 0, 5.4 + hoch * 0.8, 'pink'), kreis(5.4, -2.2, 1.1, 'mint', 5, FLACH), kreis(5.4, 2.2, 1.1, 'mint', 5, FLACH),
];

export function maleHelfer(ctx, z, bild) {
  if (!kampf(z)) return;
  for (const g of helfer(z)) {
    const { x, y } = bild.pos(g), springt = g.zustand === 'springt', hoch = springt ? Math.sin(((g.bis - z.schritt) / HELFER.pilzling.springt) * Math.PI) * 26 : 0;
    const lauf = g.zustand === 'geht' ? (z.schritt >> 2) % 3 : 0, stufe = springt ? 2 : g.zustand === 'duckt' ? 0 : 1;
    if (g.zustand === 'duckt') maleSchein(ctx, x, y, 18, 'rot', 0.6);
    const f = g.art === BOT ? gedreht(`verpilzter/bot/${lauf}`, 26, g.r, bot(lauf)) : gedreht(`verpilzter/pilzling/${stufe}`, 26, g.r, pilzling(stufe));
    maleFigur(ctx, f, x, y - hoch, 2 + hoch / 5);
    if (g.getroffenAm !== null && z.schritt - g.getroffenAm < 4) maleSchein(ctx, x, y - hoch, 14, 'metall', 0.8);
    if (g.leben >= g.maxLeben) continue;
    const b = 14, voll = Math.max(1, Math.round(b * (g.leben / g.maxLeben))), px = x - (b / 2) * PIXEL, py = y - 16 * PIXEL;
    ctx.fillStyle = UMRISS; ctx.fillRect(px - PIXEL, py - PIXEL, (b + 2) * PIXEL, 4 * PIXEL);
    ctx.fillStyle = LEBENSREIHE[Math.min(5, Math.floor((g.leben / g.maxLeben) * 6))]; ctx.fillRect(px, py, voll * PIXEL, 2 * PIXEL);
  }
}

const loch = (n) => () => [
  ...imKreis(7, (c, s, i) => linie(c * 3, s * 3, c * (5 + n * 2 + (i % 3) * 2), s * (5 + n * 2 + (i % 2) * 3), 1.4, 'rauch', 0, FLACH)),
  ...imKreis(8, (c, s, i) => kreis(c * (3 + n * 1.5), s * (3 + n * 1.5), 1.6 + (i % 3) * 0.6, 'kiste', 1 + (i % 2))), kreis(0, 0, 2 + n * 1.3, 'rauch', 0, FLACH),
];
export function maleKeime(ctx, z) {
  for (const k of kampf(z)?.keime ?? []) {
    const t = (z.schritt - k.ab) / HELFER.warnung, n = Math.min(3, Math.floor(t * 4)), zittern = ((z.schritt >> 1) % 2) * PIXEL;
    maleFigur(ctx, figur(`verpilzter/loch/${n}`, 36, 36, loch(n)), k.x + zittern, k.y);
    maleSchein(ctx, k.x, k.y, 20, k.art === BOT ? 'rot' : 'pink', 0.25 + t * 0.4);
    ctx.fillStyle = REIHEN.kiste[3];
    for (let i = 0; i < 8; i++) { const u = (t * 3 + streu(i, 7)) % 1; ctx.fillRect(k.x + (streu(i, 8) - 0.5) * 60 * (0.5 + u), k.y - Math.sin(u * Math.PI) * 26, PIXEL, PIXEL); }
  }
}
