// Gang vor den Zellen: Wand, Boden, Rohre und die beiden Zellen von innen.
import { REIHEN, UMRISS, raster, streu, stufe } from '../../../kern/pixel/farben.js';
import { maleKlein } from '../../umbau/kleinschrift.js';
import { kasten, punkt, teile } from './hilfen.js';

export const ZELLE = { b: 136, oben: 64, unten: 206 };
export const ZELLE_X = [12, 332];
const FUGEN = [212, 221, 234, 252];    // Querfugen im Boden, nach vorn immer weiter auseinander

function wandpunkt(x, y) {
  const u = x % 40, v = y % 34;
  let t = 2.1 + (streu(Math.floor(x / 40), Math.floor(y / 34), 3) - 0.5) * 0.7 - (1 - y / ZELLE.unten) * 0.9;
  if (u === 0 || v === 0) t -= 1.6; else if (u === 1 || v === 1) t += 0.8;
  if ((u === 4 || u === 36) && (v === 4 || v === 30)) t += 1.2;
  if (streu(x >> 1, y >> 1, 6) > 0.93) t -= 0.7;
  return t;
}

function bodenpunkt(x, y) {
  const tief = (y - ZELLE.unten + 14) / 14, s = (x - 240) / tief / 38;
  let t = 1.5 + (y - ZELLE.unten) / 60 + (streu(Math.round(s - 0.5), FUGEN.filter((f) => f < y).length, 2) - 0.5) * 0.8;
  if (Math.abs(s - Math.round(s)) * 38 * tief < 0.6 || FUGEN.includes(y)) t -= 1.5;
  if (streu(x >> 1, y >> 1, 8) > 0.9) t -= 0.7;
  return t;
}

export function maleGang(c) {
  for (let y = 0; y < 270; y++) for (let x = 0; x < 480; x++) {
    const wand = y < ZELLE.unten, t = wand ? wandpunkt(x, y) : bodenpunkt(x, y);
    punkt(c, x, y, REIHEN[wand ? 'wand' : 'boden'][stufe(t + raster(x, y) - 0.5)]);
  }
  kasten(c, 0, ZELLE.unten - 3, 480, 3, REIHEN.wand[0]);
  kasten(c, 0, ZELLE.unten - 4, 480, 1, REIHEN.wand[4]);
  for (const [y, h] of [[3, 5], [11, 3]]) {          // Rohre
    kasten(c, 0, y, 480, h, REIHEN.metall[1]);
    kasten(c, 0, y, 480, 1, REIHEN.metall[3]);
    kasten(c, 0, y + h, 480, 1, UMRISS);
    for (let x = 30; x < 480; x += 70) { kasten(c, x, y - 1, 4, h + 2, REIHEN.metall[2]); kasten(c, x, y - 1, 1, h + 2, REIHEN.metall[4]); }
  }
}

function maleInnen(c, x0, licht) {
  const { b, oben, unten } = ZELLE, tief = 18;
  for (let y = oben; y < unten; y++) for (let x = x0; x < x0 + b; x++) {
    const o = y - oben, u = unten - 1 - y, m = Math.min(x - x0, x0 + b - 1 - x, o, u);
    let t;
    if (m >= tief) t = (x - x0) % 25 === 0 || o % 17 === 0 ? 0.45 : 1.25;           // Rückwand
    else if (u === m) t = 1.7 - m / 30 - (u === 6 || u === 12 ? 1 : 0);             // Boden
    else t = o === m ? 0.2 : 0.7 - m / 60;                                         // Decke und Seiten
    t += licht * Math.max(0, 1 - Math.hypot(x - (x0 + b / 2), y - 150) / 90) * 1.2;
    punkt(c, x, y, REIHEN.wand[stufe(t + raster(x, y) - 0.5)]);
  }
}

// licht: 1, wenn der Roboter draußen ist und seine Lampen hineinscheinen
export function maleZelle(c, platz, licht) {
  const { b, oben, unten } = ZELLE, h = unten - oben, x0 = ZELLE_X[platz];
  kasten(c, x0 - 6, oben - 6, b + 12, h + 6, UMRISS);                    // Rahmen
  kasten(c, x0 - 5, oben - 5, b + 10, h + 5, REIHEN.metall[2]);
  kasten(c, x0 - 5, oben - 5, b + 10, 1, REIHEN.metall[4]);
  kasten(c, x0 - 5, oben - 5, 1, h + 5, REIHEN.metall[4]);
  kasten(c, x0 + b + 4, oben - 4, 1, h + 4, REIHEN.metall[1]);
  for (let y = oben + 6; y < unten; y += 22) { punkt(c, x0 - 3, y, REIHEN.metall[5]); punkt(c, x0 + b + 2, y, REIHEN.metall[5]); }
  maleInnen(c, x0, licht);
  kasten(c, x0 + 48, oben + 22, 40, 9, UMRISS);                          // Fensterschlitz
  kasten(c, x0 + 49, oben + 23, 38, 7, REIHEN.blau[1]);
  for (let k = 1; k < 5; k++) kasten(c, x0 + 48 + k * 8, oben + 22, 2, 9, REIHEN.metall[1]);
  teile(c, 'pritsche', 60, 16, x0 + 42, unten - 22, [
    { form: 'kasten', b: 46, h: 5, farbe: 'metall', ton: 1 },
    { form: 'kasten', b: 44, h: 4, y: -3, farbe: 'oliv', ton: 1 },
    { form: 'kasten', x: -18, y: -6, b: 9, h: 4, ecke: 1, farbe: 'metall', ton: 2 },
  ]);
  kasten(c, x0 + b / 2 - 15, oben - 13, 30, 11, UMRISS);                 // Schild mit der Nummer
  kasten(c, x0 + b / 2 - 14, oben - 12, 28, 9, REIHEN.gelb[2]);
  maleKlein({ kasten: (...k) => kasten(c, ...k) }, `Z 0${platz + 1}`, x0 + b / 2 - 7, oben - 10, UMRISS);
}
