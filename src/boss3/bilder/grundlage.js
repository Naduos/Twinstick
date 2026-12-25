// Farben, Rauschen und eine kleine Zeichenfläche für alle Bilder dieses Bosses. Maße in Bildpunkten.
import { REIHEN, raster, streu } from '../../kern/pixel/farben.js';
import { PIXEL, leinwand } from '../../kern/pixel/bilder.js';
import { baue } from '../../kern/pixel/figur.js';
import { SICHT_B, SICHT_H } from '../../kern/werte.js';

const EIGENE = {
  wurm: ['#1c1015', '#3b2327', '#6a443b', '#9b6f52', '#cba077', '#f2dab0'],
  fleisch: ['#10060e', '#230c1b', '#40172b', '#672a40', '#96505c', '#e0aaa0'],
  schleim: ['#140f1b', '#1e1728', '#2f253b', '#3c3148', '#54465f', '#86758f'],
  chitin: ['#08060d', '#110c18', '#1c1525', '#2a2035', '#3c2f49', '#55445f'],
  bau: ['#040308', '#0a0711', '#130e1c', '#201829', '#342740', '#54405c'],
  tuerkis: ['#04171c', '#08323a', '#0e5a62', '#1b9298', '#52dbd2', '#d2fff6'],
  knochen: ['#4a3f4c', '#7d6f72', '#a99a90', '#cfc2ad', '#e9e0ca', '#fffbea'],
};
// Mit Vorsilbe, damit ein anderer Bereich dieselben Namen benutzen kann. F.wurm ist der Name für Bildteile, R.wurm die Reihe.
export const F = Object.fromEntries(Object.keys(EIGENE).map((n) => [n, `boss3-${n}`]));
for (const [n, reihe] of Object.entries(EIGENE)) REIHEN[F[n]] = reihe;
export const R = { ...REIHEN, ...EIGENE };

export const TAU = 2 * Math.PI, FLACH = { flach: true }, RUND = { rund: true };
export const zit = (x, y) => raster(x, y) - 0.5;
export function rauschen(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (streu(i, j, s) * (1 - a) + streu(i + 1, j, s) * a) * (1 - b) + (streu(i, j + 1, s) * (1 - a) + streu(i + 1, j + 1, s) * a) * b;
}

export const kreis = (x, y, r, farbe, ton, mehr) => ({ form: 'kreis', x, y, r, farbe, ton, ...mehr });
export const linie = (x, y, x2, y2, dick, farbe, ton, mehr) => ({ form: 'linie', x, y, x2, y2, dick, farbe, ton, ...mehr });
export const vieleck = (punkte, farbe, ton, mehr) => ({ form: 'vieleck', punkte, farbe, ton, ...mehr });
export const kasten = (x, y, b, h, farbe, ton, mehr) => ({ form: 'kasten', x, y, b, h, farbe, ton, ...mehr });
export const beide = (f) => [-1, 1].flatMap(f);

// Die Mitte ist (0, 0)
export class Flaeche {
  constructor(b, h) { this.b = b; this.h = h; this.farben = new Array(b * h).fill(null); }

  setze(x, y, farbe) {
    const i = Math.floor(x + this.b / 2), j = Math.floor(y + this.h / 2);
    if (i >= 0 && j >= 0 && i < this.b && j < this.h) this.farben[j * this.b + i] = farbe;
  }

  // Ruft f(x, y) für jeden Bildpunkt auf und setzt die Farbe, wenn eine zurückkommt.
  male(f) {
    for (let n = 0; n < this.farben.length; n++) {
      const c = f((n % this.b) + 0.5 - this.b / 2, Math.floor(n / this.b) + 0.5 - this.h / 2);
      if (c) this.farben[n] = c;
    }
  }

  // Ein gedrehtes Bildteil, g ist seine Breite und Höhe
  teil(g, teile, x, y, winkel = 0) {
    const t = baue(g, g, teile, winkel);
    t.farben.forEach((c, n) => c && this.setze(x + (n % g) - g / 2 + 0.5, y + Math.floor(n / g) - g / 2 + 0.5, c));
  }
}

// Wie figurAus aus dem Kern, nur in einem Rutsch gefüllt: Der Wurm braucht große Bilder in vielen Drehungen.
const zahlen = new Map();
function rgba(f) {
  let n = zahlen.get(f);
  if (!n) zahlen.set(f, (n = [1, 3, 5, 7].map((i) => (i < f.length ? parseInt(f.slice(i, i + 2), 16) : 255))));
  return n;
}
export function alsLeinwand({ b, h, farben }, schwarz = false) {
  const c = leinwand(b, h), ctx = c.getContext('2d'), d = ctx.createImageData(b, h);
  for (let i = 0; i < farben.length; i++) {
    if (!farben[i]) continue;
    if (schwarz) { d.data[i * 4 + 3] = 255; continue; }
    const f = rgba(farben[i]);
    for (let k = 0; k < 4; k++) d.data[i * 4 + k] = f[k];
  }
  ctx.putImageData(d, 0, 0);
  return c;
}
const fertig = new Map();
export function bild(name, b, h, male) {
  let f = fertig.get(name);
  if (!f) {
    const flaeche = new Flaeche(b, h);
    male(flaeche);
    fertig.set(name, (f = { b, h, bild: alsLeinwand(flaeche), schatten: alsLeinwand(flaeche, true) }));
  }
  return f;
}

// Alles, was sich in jedem Bild ändert und trotzdem im Raster der Bildpunkte bleiben soll, entsteht auf einer Leinwand
// von der Größe des Bildschirms in Bildpunkten und wird dann vergrößert.
const blaetter = new Map();
export function blatt(name = 'blatt') {
  let c = blaetter.get(name);
  if (!c) blaetter.set(name, (c = leinwand(SICHT_B / PIXEL, SICHT_H / PIXEL)));
  const ctx = c.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.imageSmoothingEnabled = false;
  return ctx;
}
export function lege(ctx, b, x = 0, y = 0) {
  ctx.imageSmoothingEnabled = false;
  const c = b.canvas ?? b;
  ctx.drawImage(c, x, y, c.width * PIXEL, c.height * PIXEL);
}
// Ein fertiges Bild auf ein Blatt, Stelle in der Welt
export const stempel = (blattCtx, was, x, y) => blattCtx.drawImage(was, Math.round(x / PIXEL - was.width / 2), Math.round(y / PIXEL - was.height / 2));
export const winkelNr = (r, n) => ((Math.round((Math.atan2(r.y, r.x) / TAU) * n) % n) + n) % n;
export const bp = (n) => n / PIXEL;
