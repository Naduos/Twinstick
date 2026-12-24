// Funken, fliegende Stäbe, Qualm und Blitz. t ist immer die Zeit in Sekunden seit dem Ereignis, nr macht jeden anders.
import { REIHEN, UMRISS, raster, streu } from '../../../kern/pixel/farben.js';
import { kasten, punkt } from './hilfen.js';

const UNTEN = 268;

export function maleFunken(c, x, y, t, nr, { anzahl, kraft, dauer }) {
  if (t < 0 || t > dauer) return;
  for (let i = 0; i < anzahl; i++) {
    const leben = dauer * (0.4 + streu(i, nr, 1) * 0.6), w = streu(i, nr, 2) * 6.283, v = kraft * (0.3 + streu(i, nr, 3) * 0.7);
    const px = Math.floor(x + Math.cos(w) * v * t), py = Math.floor(y + Math.sin(w) * v * t * 0.8 + 150 * t * t);
    if (t > leben || py > UNTEN - 6) continue;
    const farbe = REIHEN.feuer[t < leben * 0.35 ? 5 : t < leben * 0.7 ? 4 : 3];
    punkt(c, px, py, farbe);
    if (i % 2) punkt(c, px - Math.sign(Math.cos(w)), py, farbe);
  }
}

export function maleFliegendeStaebe(c, x, t, nr) {
  if (t < 0 || t > 0.8) return;
  for (let i = 0; i < 9; i++) {
    const px = x + (i - 4) * 9 + ((i - 4) * 34 + (streu(i, nr, 1) - 0.5) * 30) * t, py = 135 - (60 + streu(i, nr, 2) * 80) * t + 430 * t * t;
    const w = streu(i, nr, 3) * 3 + t * (8 + i) * (i % 2 ? 1 : -1), l = Math.round(7 + streu(i, nr, 4) * 6), heiss = t < 0.5;
    const stelle = (q) => [Math.round(px + Math.cos(w) * q), Math.round(py + Math.sin(w) * q)];
    for (let q = -l; q <= l; q++) { const [a, b] = stelle(q); kasten(c, a - 1, b - 1, 3, 3, UMRISS); }
    for (let q = -l; q <= l; q++) { const [a, b] = stelle(q); punkt(c, a, b, q > l - 3 && heiss ? REIHEN.feuer[4] : REIHEN.metall[4]); }
  }
}

export function maleQualm(c, x, t, nr) {
  const dauer = 1.3;
  if (t < 0 || t > dauer) return;
  c.globalAlpha = 0.55;
  for (let i = 0; i < 13; i++) {
    const mx = Math.floor(x + (streu(i, nr, 1) - 0.5) * (60 + t * 110)), my = Math.floor(205 - streu(i, nr, 2) * 50 - t * 26), r = Math.round(5 + streu(i, nr, 3) * 8 + t * 10);
    for (let j = -r; j < Math.min(r, UNTEN - my); j++) for (let k = -r; k < r; k++) {
      if ((1 - Math.hypot(k, j) / r) * (1 - t / dauer) * 1.5 > raster(mx + k, my + j)) punkt(c, mx + k, my + j, REIHEN.rauch[j < -r / 4 ? 5 : 4]);
    }
  }
  c.globalAlpha = 1;
}

export function maleBlitz(c, x, y, t) {
  if (t < 0 || t > 0.16) return;
  const r = Math.round(26 + t * 260);
  for (let j = -r; j < r; j++) for (let i = -r; i < r; i++) {
    const d = Math.hypot(i, j) / r;
    if ((1 - d) * (1.9 - t * 9) > raster(x + i, y + j)) punkt(c, x + i, y + j, REIHEN.feuer[d < 0.45 ? 5 : d < 0.7 ? 4 : 3]);
  }
}
