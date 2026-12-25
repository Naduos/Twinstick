// Explosion als Pixelbild. Gedacht für alles, was explodiert.
import { REIHEN, raster, streu } from './farben.js';
import { EXPLOSIONSDAUER, SICHT_B, SICHT_H } from '../werte.js';
import { PIXEL, figurAus, maleFigur, maleSchein } from './bilder.js';

const BILDER = 12;
const VOLL = 104;                 // ab diesem Radius zählt eine Explosion ganz, so groß ist die vom Raketenwerfer
const VIELE = 2;                  // bis zu so vielen frischen Explosionen im Bild bleiben alle ganz deckend
const MINDESTENS = 0.5;           // durchsichtiger werden sie nie
export { EXPLOSIONSDAUER };

// r = Radius in Bildpunkten, t = Fortschritt von 0 bis 1
export function explosionsbild(r, t) {
  const g = 2 * Math.ceil(r * 1.15), farben = new Array(g * g).fill(null);
  const ballen = Array.from({ length: 14 }, (_, i) => {
    const w = (i / 14) * 2 * Math.PI + streu(i, 1), weg = r * (0.25 + 0.55 * streu(i, 2)) * Math.min(1, 0.35 + t * 1.6);
    return { x: Math.cos(w) * weg, y: Math.sin(w) * weg, r: r * (0.28 + 0.2 * streu(i, 3)) * Math.min(1, 0.5 + t * 3) * (1 - 0.45 * t), spaet: streu(i, 4) * 0.25 };
  });
  ballen.push({ x: 0, y: 0, r: r * 0.55 * Math.min(1, 0.5 + t * 3) * (1 - 0.3 * t), spaet: 0.1 });
  for (let n = 0; n < g * g; n++) {
    const px = n % g, py = Math.floor(n / g), x = px + 0.5 - g / 2, y = py + 0.5 - g / 2, zitter = raster(px, py);
    let heiss = -1;
    for (const b of ballen) {
      const u = x - b.x, v = y - b.y, q = u * u + v * v;
      if (q >= b.r * b.r) continue;
      const d = 1 - Math.sqrt(q) / b.r;
      if (d > 0) heiss = Math.max(heiss, d ** 0.6 * 1.25 + 0.55 - (t + b.spaet) * 1.55);
    }
    if (heiss > -1) {
      if (t > 0.6 && zitter < (t - 0.6) * 2.4) continue;           // Rauch löst sich auf
      const ton = heiss * 5 + zitter;
      farben[n] = ton >= 1.4 ? REIHEN.feuer[Math.min(5, Math.floor(ton))] : REIHEN.rauch[Math.max(1, Math.min(4, Math.floor(ton + 3)))];
    } else {
      const d = Math.hypot(x, y) / r, welle = 0.45 + t * 1.3;      // Druckwelle
      if (t < 0.45 && Math.abs(d - welle) < 0.05 && d < 1.1) farben[n] = REIHEN.feuer[4];
    }
  }
  return { b: g, h: g, farben };
}

// Wie deckend jede Explosion gemalt wird, 1 = ganz. Je mehr zugleich im Bild sind, desto durchsichtiger werden alle.
// Eine Explosion zählt mit ihrer Größe, ab der Hälfte ihrer Dauer immer weniger. So springt das Bild nicht, wenn sie verlischt.
export function deckkraftVon(z, { links, oben }) {
  let summe = 0;
  for (const { x, y, radius, ab, knall = true } of [...z.knalle, ...(z.explosionen ?? [])]) {
    const imBild = x > links - radius && x < links + SICHT_B + radius && y > oben - radius && y < oben + SICHT_H + radius;
    if (knall && imBild) summe += Math.min(1, (radius / VOLL) ** 2) * Math.max(0, Math.min(1, 2 - (2 * (z.schritt - ab)) / EXPLOSIONSDAUER));
  }
  return Math.max(MINDESTENS, Math.min(1, VIELE / summe));
}

// radius in Weltmaßen, alter = Schritte seit dem Knall. Malt nichts mehr, wenn sie vorbei ist.
export function maleExplosion(ctx, x, y, radius, alter, deckkraft = 1) {
  const n = Math.floor((alter / EXPLOSIONSDAUER) * BILDER), r = Math.round(radius / PIXEL);
  if (n < 0 || n >= BILDER) return;
  maleSchein(ctx, x, y, Math.round(r * 1.6), 'feuer', 0.55 * (1 - n / BILDER) * deckkraft);
  const vorher = ctx.globalAlpha;
  ctx.globalAlpha = vorher * deckkraft;
  maleFigur(ctx, figurAus(`explosion/${r}/${n}`, () => explosionsbild(r, n / BILDER)), x, y);
  ctx.globalAlpha = vorher;
}

// Gestrichelter Kreis am Boden mit gerasterter Fläche: So weit reicht die Explosion.
export function maleWarnkreis(ctx, x, y, radius) {
  const r = Math.round(radius / PIXEL), g = 2 * r + 2;
  maleFigur(ctx, figurAus(`warnkreis/${r}`, () => {
    const farben = [];
    for (let n = 0; n < g * g; n++) {
      const px = n % g, py = Math.floor(n / g), u = px + 0.5 - g / 2, v = py + 0.5 - g / 2, d = Math.hypot(u, v);
      const strich = Math.floor(((Math.atan2(v, u) / Math.PI + 1) / 2) * 48) % 3 < 2;
      if (d > r) farben.push(null);
      else if (d > r - 1.5) farben.push(strich ? REIHEN.rot[4] : null);
      else farben.push(raster(px, py) < 0.2 ? REIHEN.rot[2] : null);
    }
    return { b: g, h: g, farben };
  }), x, y);
}
