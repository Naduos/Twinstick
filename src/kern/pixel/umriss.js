// Findet heraus, welche Bildpunkte eine Figur gerade bedeckt, damit Feuer und Eis genau an ihr sitzen.
import { PIXEL, leinwand } from './bilder.js';

const LUFT = 8;                                      // so viel Platz bleibt rundum, in Bildpunkten
const DECKEND = 215;                                 // Schatten und Lichtschein sind durchsichtiger und zählen nicht
const flaechen = new Map();

// Aus Deckkraft pro Punkt: { n, drin(a, b), rand: [[u, v], ...] }, rand von der Mitte aus. null, wenn nichts zu sehen ist
export function umrissAus(n, deckt) {
  const drin = (a, b) => a >= 0 && b >= 0 && a < n && b < n && deckt[b * n + a] === 1, rand = [];
  for (let b = 0; b < n; b++) {
    for (let a = 0; a < n; a++) {
      if (drin(a, b) && !(drin(a - 1, b) && drin(a + 1, b) && drin(a, b - 1) && drin(a, b + 1))) rand.push([a - n / 2, b - n / 2]);
    }
  }
  return rand.length ? { n, drin, rand } : null;
}

// male(ctx) malt die Figur mit der Mitte bei (x, y) in der Welt
export function umrissVon(male, x, y, radius) {
  const n = 2 * (Math.ceil(radius / PIXEL) + LUFT);
  let ctx = flaechen.get(n);
  if (!ctx) flaechen.set(n, (ctx = leinwand(n, n).getContext('2d', { willReadFrequently: true })));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, n, n);
  ctx.save();
  ctx.setTransform(1 / PIXEL, 0, 0, 1 / PIXEL, n / 2 - x / PIXEL, n / 2 - y / PIXEL);
  male(ctx);
  ctx.restore();
  const { data } = ctx.getImageData(0, 0, n, n), deckt = new Uint8Array(n * n);
  for (let i = 0; i < deckt.length; i++) deckt[i] = data[i * 4 + 3] > DECKEND ? 1 : 0;
  return umrissAus(n, deckt);
}

// Kreis als Ersatz für alles, was sich nicht einzeln malen lässt, zum Beispiel Spieler, Bosse und Zielpuppen
const kreise = new Map();
export function kreisumriss(radius) {
  const r = Math.round(radius / PIXEL), n = 2 * (r + LUFT);
  if (!kreise.has(r)) kreise.set(r, umrissAus(n, Uint8Array.from({ length: n * n }, (_, i) => (Math.hypot((i % n) - n / 2, Math.floor(i / n) - n / 2) <= r ? 1 : 0))));
  return kreise.get(r);
}
