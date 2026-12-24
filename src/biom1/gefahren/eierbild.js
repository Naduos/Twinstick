// Malt anschwellende Eier, das Platzen, den Fleck danach und verschleimte Roboter.
import { PIXEL, figur, figurAus, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { REIHEN, raster, streu, stufe } from '../../kern/pixel/farben.js';
import { EIGROESSE, eiteile } from '../bilder/bau.js';
import { FLACH, RUND, kreis } from '../bilder/teile.js';
import { rauschen } from '../rauschen.js';
import { imBild } from '../zustand.js';
import { NACHSPIEL, RADIUS, WARNEN } from './eier.js';

const R = Math.round(RADIUS / PIXEL), SPRITZEN = 26, BILDER = 9;

// Grünes Gebiet am Boden: So weit reicht es.
function gebiet() {
  const g = 2 * R + 2, farben = [];
  for (let n = 0; n < g * g; n++) {
    const x = n % g, y = Math.floor(n / g), u = x + 0.5 - g / 2, v = y + 0.5 - g / 2, d = Math.sqrt(u * u + v * v);
    farben.push(d > R ? null : d > R - 1.5 ? REIHEN.gruen[4] : raster(x, y) < 0.2 + (d / R) * 0.12 ? REIHEN.gruen[2] : null);
  }
  return { b: g, h: g, farben };
}

// Zäher Fleck mit Fransen, t von 0 (frisch) bis 1 (fast weg)
function fleck(n, t) {
  const g = 2 * R, farben = [];
  for (let i = 0; i < g * g; i++) {
    const x = i % g, y = Math.floor(i / g), u = x + 0.5 - R, v = y + 0.5 - R, d = Math.sqrt(u * u + v * v) / R, w = Math.atan2(v, u);
    const rand = 0.5 + rauschen(Math.cos(w) * 3 + 9, Math.sin(w) * 3 + 9, 301 + n) * 0.55 - t * 0.25, tief = rand - d + (rauschen(x / 5, y / 5, 302 + n) - 0.5) * 0.12;
    if (tief < 0 || raster(x, y) < (t - 0.45) * 1.9) { farben.push(null); continue; }
    const hell = (rauschen((x - 1) / 6, (y - 1) / 6, 303 + n) - rauschen((x + 1) / 6, (y + 1) / 6, 303 + n)) * 6;
    farben.push(REIHEN.gruen[stufe(tief < 0.05 ? 1 : 2.3 + hell + raster(x, y) - 0.5)]);
  }
  return { b: g, h: g, farben };
}

// Schale und Batzen fliegen nach außen
function spritzer(t) {
  const teile = [];
  for (let i = 0; i < 16; i++) {
    const w = (i / 16) * 6.283 + streu(i, 1, 310) * 0.5, weg = R * (0.25 + 0.75 * streu(i, 2, 310)) * Math.sqrt(t), r = (2 + streu(i, 3, 310) * 4) * (1 - t * 0.7);
    if (r > 0.8) teile.push(kreis(Math.cos(w) * weg, Math.sin(w) * weg, r, i % 5 === 0 ? 'knochen' : 'gruen', 3, RUND), kreis(Math.cos(w) * weg - r * 0.3, Math.sin(w) * weg - r * 0.3, r * 0.3, 'gruen', 5, FLACH));
  }
  if (t < 0.35) teile.push(kreis(0, 0, 9 + t * 30, 'gruen', 4, RUND), kreis(-3, -3, 4 + t * 8, 'gruen', 5, FLACH));
  return teile;
}

export function maleEierUnten(ctx, z, bild) {
  const { platzend, geplatzt } = z.biom1;
  for (const e of geplatzt) {
    if (!imBild(bild, e)) continue;
    const n = Math.floor(streu(e.x, e.y, 311) * 3), t = Math.floor(((z.schritt - e.ab) / NACHSPIEL) * 6) / 6;
    maleFigur(ctx, figurAus(`biom1/fleck/${n}/${t}`, () => fleck(n, t)), e.x, e.y);
  }
  for (const e of platzend) if (imBild(bild, e)) maleFigur(ctx, figurAus('biom1/eigebiet', gebiet), e.x, e.y);
}

export function maleEierOben(ctx, z, bild) {
  const { platzend, geplatzt } = z.biom1;
  for (const e of platzend) {
    if (!imBild(bild, e)) continue;
    const alter = z.schritt - e.ab, puls = alter % 10 < 5 ? 0 : 1, n = Math.min(4, Math.floor((alter / WARNEN) * 4) + puls), wackel = (alter % 4 < 2 ? 1 : -1) * PIXEL * (alter > WARNEN / 2 ? 0.7 : 0.35);
    maleSchein(ctx, e.x, e.y, 20, 'gruen', 0.3 + 0.12 * n);
    maleFigur(ctx, figur(`biom1/reif/${e.gross}/${n}`, 32, 32, () => eiteile(EIGROESSE[e.gross], e.gross * 2.1 + 0.6, 0.2 + n * 0.2)), e.x + wackel, e.y, 2);
  }
  for (const e of geplatzt) {
    const n = Math.floor(((z.schritt - e.ab) / SPRITZEN) * BILDER);
    if (n >= BILDER || !imBild(bild, e)) continue;
    maleSchein(ctx, e.x, e.y, R, 'gruen', 0.5 * (1 - n / BILDER));
    maleFigur(ctx, figur(`biom1/spritzer/${n}`, 2 * R + 12, 2 * R + 12, () => spritzer((n + 0.5) / BILDER)), e.x, e.y, 3);
  }
}

// Schleim klebt am Roboter und tropft herunter.
const batzen = (r, n) => Array.from({ length: 7 }, (_, i) => {
  const w = i * 0.9 + streu(i, 4, 312), weg = r * (0.35 + 0.5 * streu(i, 5, 312)), g = r * (0.16 + 0.16 * streu(i, 6, 312)), x = Math.cos(w) * weg, y = Math.sin(w) * weg + (i % 3 === n % 3 ? 1.5 : 0);
  return [kreis(x, y, g, 'gruen', 3, RUND), kreis(x - g * 0.3, y - g * 0.3, g * 0.35, 'gruen', 5, FLACH)];
}).flat();
export function maleVerschleimte(ctx, z, bild) {
  for (const o of [...z.spieler, ...z.gegner]) {
    if (!o.verschleimt || o.tot || !imBild(bild, o)) continue;
    const { x, y } = bild.pos(o), r = Math.round(o.radius / PIXEL) + 1, n = Math.floor(z.schritt / 10) % 3;
    maleSchein(ctx, x, y, r * 2, 'gruen', 0.3);
    maleFigur(ctx, figur(`biom1/batzen/${r}/${n}`, 2 * r + 6, 2 * r + 8, () => batzen(r, n)), x, y);
  }
}
