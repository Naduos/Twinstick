// Der Ring der Schockwelle in der Farbe des Spielers. Hinter Wänden sieht man ihn nicht.
// Mit Brennen züngeln Flammen darin, mit Frost glitzert Eis, mit Kettenblitz zucken Funken.
import { inWand } from '../../kern/kollision.js';
import { PIXEL, maleSchein } from '../../kern/pixel/bilder.js';
import { REIHEN, SPIELERREIHE, raster, streu } from '../../kern/pixel/farben.js';
import { ringweite } from './schockwelle.js';

export const STRAHLEN = 180;          // in so vielen Richtungen wird nach Wänden gesehen
const DICK = 15;                      // so dick ist der Ring mit seinem Schweif, in Bildpunkten
const TON = [5, 5, 4, 4, 4, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1];     // von der Vorderkante nach innen
const DICHT = [1, 1, 1, 1, 0.9, 0.85, 0.75, 0.65, 0.55, 0.5, 0.4, 0.35, 0.25, 0.2, 0.12];

// Wie weit die Welle in jeder Richtung kommt. Pro Welle nur einmal gerechnet.
const freiBis = new WeakMap();
export function freieWeiten(z, welle) {
  let weiten = freiBis.get(welle);
  if (!weiten) {
    weiten = Array.from({ length: STRAHLEN }, (_, i) => {
      const w = (i / STRAHLEN) * 2 * Math.PI, c = Math.cos(w), s = Math.sin(w);
      let d = 0;
      while (d < welle.radius && !inWand(z, welle.x + c * d, welle.y + s * d, 1)) d += 4;
      return d;
    });
    freiBis.set(welle, weiten);
  }
  return weiten;
}

function maleRing(ctx, z, s, welle) {
  const weiten = freieWeiten(z, welle), r = ringweite(z, welle) / PIXEL, takt = z.schritt >> 1;
  const mx = Math.round(welle.x / PIXEL), my = Math.round(welle.y / PIXEL), n = Math.ceil(r * 9);
  const { brennen, frost, blitz } = welle.wirkung, zusatz = [brennen && 'feuer', frost && 'blau', blitz && 'violett'].filter(Boolean);
  const verblasst = r * PIXEL > welle.radius * 0.8 ? 1 : 0;       // ganz außen wird er dunkler
  for (let i = 0; i < n; i++) {
    const w = (i / n) * 2 * Math.PI, frei = weiten[Math.floor((i / n) * STRAHLEN)] / PIXEL;
    const fleck = Math.floor((i / n) * r * 1.3), bunt = zusatz.length && streu(fleck, takt, s.id) < 0.45 ? zusatz[fleck % zusatz.length] : null;
    for (let t = 0; t < DICK; t++) {
      const d = r - t;
      if (d < 0 || d > frei) continue;
      const px = mx + Math.round(Math.cos(w) * d), py = my + Math.round(Math.sin(w) * d);
      if (raster(px, py) > DICHT[t]) continue;
      // Eis bleibt weiß, sonst geht es im blauen Ring unter
      const ton = bunt === 'blau' && t < 6 ? 5 : Math.max(1, TON[t] - (bunt && t < 2 ? 1 : verblasst));
      ctx.fillStyle = REIHEN[bunt ?? SPIELERREIHE[s.platz]][ton];
      ctx.fillRect(px * PIXEL, py * PIXEL, PIXEL, PIXEL);
    }
  }
  maleSchein(ctx, welle.x, welle.y, 40, SPIELERREIHE[s.platz], 0.5 * (1 - (r * PIXEL) / welle.radius));
}

export function maleSchockwellen(ctx, z) {
  for (const s of z.spieler) for (const welle of s.wellen ?? []) maleRing(ctx, z, s, welle);
}
