// Gemeinsames beim Malen der Gegner dieses Bioms. Alle Teile zeigen nach rechts, Maße in Bildpunkten.
import { PIXEL, gedreht, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { REIHEN } from '../../kern/pixel/farben.js';
import { rauschen } from '../rauschen.js';
import { FLACH, kreis, linie } from '../bilder/teile.js';

// aussehen gehört zum Namen des Bildes: Jedes Aussehen braucht einen eigenen.
export function maleGegner(ctx, g, x, y, aussehen, groesse, teile, { hoehe = 3, schein = g.wach ? 'rot' : null } = {}) {
  if (schein) maleSchein(ctx, x, y, Math.round((g.radius / PIXEL) * 1.8), schein, 0.2);
  maleFigur(ctx, gedreht(`${g.art}/${aussehen}`, groesse, g.blick, teile), x, y, hoehe);
}

export const auge = (x, y, r = 1.8) => [kreis(x, y, r + 1, 'kette', 0, FLACH), kreis(x, y, r, 'rot', 4, FLACH), kreis(x + 0.4, y, r * 0.45, 'rot', 5, FLACH)];
export const kabel = (x, y, x2, y2, farbe = 'orange') => linie(x, y, x2, y2, 1.1, farbe, 3, FLACH);
export const vieleckig = (r, x = 0, y = 0, n = 8) => Array.from({ length: n }, (_, i) => [x + Math.cos(((i + 0.5) * 2 * Math.PI) / n) * r, y + Math.sin(((i + 0.5) * 2 * Math.PI) / n) * r]);

// Einzelner Bildpunkt in der Welt, sauber im Raster
export function punkt(ctx, x, y, reihe, ton, b = 1, h = 1) {
  ctx.fillStyle = REIHEN[reihe][ton];
  ctx.fillRect(Math.round(x / PIXEL) * PIXEL, Math.round(y / PIXEL) * PIXEL, b * PIXEL, h * PIXEL);
}

// Zuckender Strom von a nach b. an: false malt nur das Kabel ohne Strom. adern: so viele Blitze laufen daran entlang
export function maleStrom(ctx, z, a, b, saat, { adern = 2, an = true } = {}) {
  const dx = b.x - a.x, dy = b.y - a.y, l = Math.sqrt(dx * dx + dy * dy), n = Math.max(1, Math.round(l / PIXEL)), nx = -dy / (l || 1), ny = dx / (l || 1);
  const takt = Math.floor(z.schritt / 3) + saat * 7;
  for (let i = 0; i <= n; i++) {
    const t = i / n, bauch = Math.sin(t * Math.PI), h = bauch * 9 * Math.sin(z.schritt / 17 + saat), x = a.x + dx * t, y = a.y + dy * t;
    punkt(ctx, x + nx * h, y + ny * h, 'kette', 1, 1, 2);
    if (!an) continue;
    for (let c = 0; c < adern; c++) {
      const q = h + (rauschen(i / 4, c * 9 + takt, 311) - 0.5) * 38 * Math.min(1, bauch * 3);
      punkt(ctx, x + nx * q, y + ny * q, 'blau', c ? 3 : 5);
    }
  }
  if (an) for (let d = 30; d < l; d += 60) maleSchein(ctx, a.x + (dx * d) / l, a.y + (dy * d) / l, 16, 'blau', 0.3);
}
