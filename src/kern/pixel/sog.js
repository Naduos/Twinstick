// Zwei Bilder zu Explosionen: Risse am Boden, bevor es nachbebt, und Ringe, die sich beim Sog zur Mitte zusammenziehen.
import { REIHEN, raster, streu } from './farben.js';
import { PIXEL, figurAus, maleFigur } from './bilder.js';

const SOGDAUER = 22, SOGBILDER = 11, STUFEN = 6, RISSE = 7;

// r = Radius in Bildpunkten, t von 0 bis 1
function sogbild(r, t) {
  const g = 2 * r + 4, farben = new Array(g * g).fill(null);
  const ringe = [1 - t, 1.45 - t * 1.45, 1.9 - t * 1.9].filter((w) => w <= 1);
  for (let n = 0; n < g * g; n++) {
    const px = n % g, py = Math.floor(n / g), x = px + 0.5 - g / 2, y = py + 0.5 - g / 2, d = Math.hypot(x, y) / r;
    const arm = Math.atan2(y, x) + d * 2.2;           // leicht verdreht, wie ein Strudel
    ringe.forEach((w, i) => {
      if (Math.abs(d - w) * r > 1.3 - i * 0.3 || Math.sin(arm * 5 + i * 2) < -0.35) return;
      farben[n] = REIHEN.violett[i ? 4 : 5];
    });
    if (!farben[n] && d < 1 - t && Math.sin(arm * 9) > 0.86 && raster(px, py) < 0.6 - t * 0.3) farben[n] = REIHEN.violett[3];
  }
  return { b: g, h: g, farben };
}

export function maleSog(ctx, x, y, radius, alter) {
  const n = Math.floor((alter / SOGDAUER) * SOGBILDER), r = Math.round(radius / PIXEL);
  if (n < 0 || n >= SOGBILDER) return;
  maleFigur(ctx, figurAus(`sog/${r}/${n}`, () => sogbild(r, n / SOGBILDER)), x, y);
}

// Gezackte Risse laufen nach außen und glühen immer heller
function rissbild(r, stufe) {
  const g = 2 * r + 2, farben = new Array(g * g).fill(null), weit = r * (0.35 + (0.6 * stufe) / (STUFEN - 1));
  const punkt = (x, y, farbe) => {
    const px = Math.floor(x + g / 2), py = Math.floor(y + g / 2);
    if (px >= 0 && py >= 0 && px < g && py < g) farben[py * g + px] = farbe;
  };
  for (let i = 0; i < RISSE; i++) {
    const w = ((i + streu(i, 7) * 0.7) / RISSE) * 2 * Math.PI, lang = weit * (0.7 + 0.3 * streu(i, 8));
    for (let d = 2; d < lang; d += 0.5) {
      const n = Math.floor(d / 5), quer = (k) => (streu(i, k + 20) - 0.5) * 7, ab = quer(n) + (quer(n + 1) - quer(n)) * (d / 5 - n);
      const x = Math.cos(w) * d - Math.sin(w) * ab, y = Math.sin(w) * d + Math.cos(w) * ab;
      punkt(x, y + 1, REIHEN.kette[0]);
      punkt(x, y, REIHEN.feuer[Math.max(1, Math.min(5, Math.round(stufe + 1 - (d / lang) * 2)))]);
    }
  }
  return { b: g, h: g, farben };
}

// t: 0 = gerade explodiert, 1 = gleich bebt es nach
export function maleBeben(ctx, x, y, radius, t) {
  const stufe = Math.max(0, Math.min(STUFEN - 1, Math.floor(t * STUFEN))), r = Math.round(radius / PIXEL);
  maleFigur(ctx, figurAus(`beben/${r}/${stufe}`, () => rissbild(r, stufe)), x, y);
}
