// Trümmer aus der Decke: Warnkreis, der fallende Brocken und wie er daliegt.
import { einrichtungsbild } from '../../kern/einrichtungsbild.js';
import { REIHEN, UMRISS, raster, streu } from '../../kern/pixel/farben.js';
import { PIXEL, figur } from '../../kern/pixel/bilder.js';
import { DECKE as OBERKANTE, LINKS, RECHTS, UNTEN } from '../hangar.js';
import { DECKE } from '../zahlen.js';
import { TRUEMMER, kampf } from '../zustand.js';
import { maleInDerLuft } from './bossbild.js';
import { einmal, legeAuf } from './hangarbild.js';

const GROSS = 64, KREIS = 22;

function teile(k) {
  const n = 7 + (k % 3), q = 18 + (k % 3) * 2;
  const ecken = Array.from({ length: n }, (_, i) => { const w = (i / n) * 6.2832, d = q * (0.75 + streu(i, k, 7) * 0.35); return [Math.cos(w) * d, Math.sin(w) * d * 0.9]; });
  const w = streu(k, 1) * 3, c = Math.cos(w), s = Math.sin(w);
  return [
    { form: 'linie', x: -c * (q + 7), y: -s * (q + 5), x2: c * (q + 6), y2: s * (q + 5), dick: 5, farbe: 'gegner', ton: 2, rost: 0.5 },
    { form: 'vieleck', punkte: ecken, farbe: 'wand', ton: 4, rost: 0.5 },
    { form: 'vieleck', punkte: ecken.map(([a, b]) => [a * 0.62 - 2, b * 0.62 - 2]), farbe: 'metall', ton: 3, rost: 0.6 },
    { form: 'linie', x: -q * 0.5, y: -q * 0.1, x2: q * 0.2, y2: q * 0.4, dick: 1.3, farbe: 'wand', ton: 1, flach: true },
    { form: 'linie', x: q * 0.2, y: q * 0.4, x2: q * 0.6, y2: q * 0.1, dick: 1.3, farbe: 'wand', ton: 1, flach: true },
    { form: 'linie', x: s * q * 0.7, y: -c * q * 0.6, x2: s * (q + 7), y2: -c * (q + 6), dick: 2, farbe: 'metall', ton: 4 },
  ];
}
for (let k = 1; k <= DECKE.brocken[1]; k++) einrichtungsbild(`${TRUEMMER}${k}`, { b: GROSS, h: GROSS, teile: () => teile(k) });

function kreis(px) {
  for (let y = -KREIS; y <= KREIS; y++) {
    for (let x = -KREIS; x <= KREIS; x++) {
      const d = Math.hypot(x + 0.5, y + 0.5), w = Math.floor((Math.atan2(y, x) / Math.PI + 1) * 16), z = raster(x + 99, y + 99);
      if (d > KREIS) continue;
      if (d > KREIS - 1.6) { if (w % 4 < 3) px(KREIS + x, KREIS + y, 1, 1, REIHEN.rot[4]); }
      else if (d < KREIS * 0.6) px(KREIS + x, KREIS + y, 1, 1, z < 0.7 ? UMRISS : REIHEN.rot[1]);
      else if (z < 0.3) px(KREIS + x, KREIS + y, 1, 1, REIHEN.rot[2]);
    }
  }
}
export function maleKreise(ctx, z) {
  for (const p of kampf(z)?.brocken ?? []) legeAuf(ctx, einmal('truemmerkreis', 45, 45, kreis), p.x - KREIS * PIXEL, p.y - KREIS * PIXEL);
}

const FALL = 26;
export function maleFallende(ctx, z) {
  const b = kampf(z);
  if (!b) return;
  for (const p of b.brocken) {
    const t = 1 - (p.trifft - z.schritt) / FALL;
    if (t >= 0) maleInDerLuft(ctx, figur(`${TRUEMMER}/${p.sorte}`, GROSS, GROSS, () => teile(p.sorte)), p.x, p.y, 2.2 - t * 1.2, (1 - t) * 110, 0.3 + 0.7 * t);
  }
  // Staub und Funken rieseln von der Decke
  const seit = z.schritt - b.seit;
  if (b.zustand !== 'decke' || seit < DECKE.laden) return;
  ctx.globalAlpha = Math.min(1, (DECKE.dauer - seit) / 30);
  for (let i = 0; i < 90; i++) {
    const s = PIXEL * (1 + Math.floor(streu(i, 21) * 3)), t = (streu(i, 24) + seit / 50) % 1;
    ctx.fillStyle = REIHEN[i % 4 ? 'wand' : 'feuer'][i % 4 ? 5 : 3];
    ctx.fillRect(LINKS + streu(i, 22, Math.floor(streu(i, 24) + seit / 50)) * (RECHTS - LINKS), OBERKANTE + streu(i, 23) * (UNTEN - OBERKANTE - 90) + t * 80, s, s);
  }
  ctx.globalAlpha = 1;
}
