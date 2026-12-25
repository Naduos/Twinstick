// Loderndes Feuer. Jeder Bildpunkt hat eine Wärme. Sie steigt auf und kühlt ab, daraus werden von selbst Flammenzungen.
//
// maleFeuer(ctx, z, bild, name, stellen) in jedem Bild aufrufen, auch mit leerer Liste, damit das Feuer ausgehen kann.
//   name      für jede Ebene ein eigener, zum Beispiel 'brandspur'
//   stellen   was gerade brennt: { x, y, radius, staerke } in Weltmaßen. staerke geht von 0 (fast aus) bis 1 (sehr stark).
//             Mit umriss: [[u, v], ...] brennt nur diese Kante, in Bildpunkten von (x, y) aus. Sonst brennt die Fläche am Boden.
//             Mit frei: { x, y, b, h } bleibt ein Rechteck ohne Flammen, zum Beispiel für den Lebensbalken.
// maleBrandfleck(ctx, x, y, staerke, nr) malt verkohlten Boden mit Glut darunter, nr macht jeden etwas anders.
import { PIXEL, figurAus, maleFigur, maleSchein } from './bilder.js';
import { REIHEN, raster, streu } from './farben.js';
import { BREIT, HOCH, bewegeTeile, dehne, maleSchicht, neueSchicht, neuesTeil, zahlen, zwischen, zz } from './schicht.js';

const KUEHL = 0.15;                                  // so viel Wärme geht höchstens pro Bildpunkt verloren
const F = zahlen('feuer');

// Alles rückt einen Bildpunkt nach oben, zufällig etwas zur Seite, und wird kühler.
export function lodere(s, schritt) {
  const { feld, warm } = s;
  if (warm.x1 < 0) return;
  const x0 = Math.max(1, warm.x0 - 1), x1 = Math.min(BREIT - 2, warm.x1 + 1), y0 = Math.max(0, warm.y0 - 1), y1 = warm.y1;
  s.warm = { x0: BREIT, y0: HOCH, x1: -1, y1: -1 };
  for (let y = y0; y <= y1; y++) {
    const wind = Math.sin((y + s.oy) * 0.35 + schritt * 0.16) * 0.22;
    for (let x = x0; x <= x1; x++) {
      const i = y * BREIT + x, n = zz();
      const von = y + 1 < HOCH ? feld[i + BREIT + (n < 0.22 - wind ? -1 : n > 0.78 - wind ? 1 : 0)] : 0;
      const w = von > 0 ? Math.max(0, von - zz() * KUEHL) : 0;
      feld[i] = w;
      if (w > 0) dehne(s.warm, x, y);
    }
    // Ganz am Rand bleibt nichts liegen
    feld[y * BREIT] = 0; feld[y * BREIT + BREIT - 1] = 0;
  }
}

function heize(s, wx, wy, w) {
  const x = wx - s.ox, y = wy - s.oy;
  if (x < 1 || y < 0 || x >= BREIT - 1 || y >= HOCH) return;
  const i = y * BREIT + x;
  if (w > s.feld[i]) { s.feld[i] = w; dehne(s.warm, x, y); }
}

// Fläche am Boden: flache Flecken, die alle paar Schritte wandern
function heizeBoden(s, o, schritt) {
  const cx = Math.round(o.x / PIXEL), cy = Math.round(o.y / PIXEL) + 2, rx = o.radius / PIXEL, ry = rx * 0.7;
  for (let v = -Math.floor(ry); v <= ry; v++) {
    for (let u = -Math.floor(rx); u <= rx; u++) {
      const d = Math.hypot(u / rx, v / ry);
      if (d > 1) continue;
      const fleck = streu((cx + u) >> 1, (cy + v) >> 1, schritt >> 3);
      if (fleck < 0.5 * o.staerke * (1.25 - d * 0.6)) heize(s, cx + u, cy + v, (0.5 + fleck) * (0.4 + 0.5 * o.staerke));
    }
  }
}

// Kante einer Figur: oben hohe Zungen, unten nur kleine, damit man die Figur noch erkennt
function heizeUmriss(s, o, schritt) {
  const cx = Math.round(o.x / PIXEL), cy = Math.round(o.y / PIXEL), r = o.radius / PIXEL, k = o.staerke;
  for (const [u, v] of o.umriss) {
    const oben = v < r * 0.15, zunge = streu((u + 40) >> 1, oben ? 0 : 1, (schritt >> 3) + (o.nr ?? 0));
    if (zunge > (oben ? 0.45 + 0.4 * k : 0.2 + 0.25 * k)) continue;
    const dick = oben ? 2 + Math.round(k * 2) : 1;
    for (let i = 0; i < dick; i++) heize(s, cx + Math.round(u), cy + Math.round(v) + (v < 0 ? i : -i), oben ? 0.62 + 0.28 * k + 0.22 * zunge : 0.45 + 0.15 * k);
  }
}

export function speise(s, stellen, schritt) {
  for (const o of stellen) {
    if (!(o.staerke > 0)) continue;
    (o.umriss ? heizeUmriss : heizeBoden)(s, o, schritt);
    if (zz() < (o.umriss ? 0.2 + 0.35 * o.staerke : 0.04 * o.staerke)) {
      const r = o.radius / PIXEL;
      neuesTeil(s, { x: o.x / PIXEL + zwischen(-r, r), y: o.y / PIXEL - zwischen(0, r), vx: zwischen(-0.25, 0.25), vy: zwischen(-1.1, -0.5), dauer: zwischen(24, 44) });
    }
  }
}

const schichten = new Map();

export function maleFeuer(ctx, z, bild, name, stellen) {
  let s = schichten.get(name);
  if (!s) schichten.set(name, (s = neueSchicht()));
  for (const o of stellen) {
    const flackern = 0.8 + 0.2 * streu(z.schritt >> 2, o.nr ?? Math.round(o.x), 77);
    maleSchein(ctx, o.x, o.y, Math.round(o.radius / PIXEL) + (o.umriss ? 9 : 6), 'feuer', (o.umriss ? 0.22 + 0.25 * o.staerke : 0.2 * o.staerke) * flackern);
  }
  maleSchicht(ctx, z, bild, s, (_, n) => {
    bewegeTeile(s);
    if (n % 2) return false;                         // 30 Mal pro Sekunde, sonst steigt es zu schnell
    lodere(s, n);
    speise(s, stellen, n);
    return true;
  }, (_, male) => {
    const frei = stellen.filter((o) => o.frei).map(({ frei: f }) => [f.x / PIXEL, f.y / PIXEL, (f.x + f.b) / PIXEL, (f.y + f.h) / PIXEL].map(Math.round));
    const setze = (x, y, f) => { if (!frei.some((k) => x >= k[0] && y >= k[1] && x < k[2] && y < k[3])) male(x, y, f); };
    const { x0, y0, x1, y1 } = s.warm;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const w = s.feld[y * BREIT + x];
        if (w < 0.1) continue;
        const wx = x + s.ox, wy = y + s.oy, ton = w * 5.1 + (raster(wx, wy) - 0.5) * 0.55 + 0.2;
        if (ton >= 0.95) setze(wx, wy, F[Math.min(5, Math.max(1, Math.floor(ton)))]);
      }
    }
    for (const p of s.teile) {
      const t = p.alter / p.dauer;
      if (t < 0.7 || p.alter % 6 < 4) setze(p.x + Math.sin(p.alter * 0.24 + p.dauer) * 0.7, p.y, F[t < 0.3 ? 5 : t < 0.6 ? 4 : t < 0.85 ? 3 : 2]);
    }
  });
}

export function maleBrandfleck(ctx, x, y, staerke, nr = 0) {
  const stufe = Math.ceil(Math.max(0, Math.min(1, staerke)) * 4), art = nr & 3;
  if (!stufe) return;
  maleFigur(ctx, figurAus(`brandfleck/${art}/${stufe}`, () => {
    const b = 17, h = 13, farben = [];
    for (let i = 0; i < b * h; i++) {
      const u = (i % b) - 8, v = Math.floor(i / b) - 6, d = Math.hypot(u / 8, v / 6), n = streu(u, v, art);
      farben.push(d >= 1 || raster(u + 8, v + 8) >= ((1.35 - d) * 0.75 * stufe) / 4 ? null : n < 0.05 && d < 0.7 ? REIHEN.feuer[2] : n < 0.12 ? REIHEN.feuer[1] : REIHEN.rauch[0]);
    }
    return { b, h, farben };
  }), x, y + PIXEL);
}
