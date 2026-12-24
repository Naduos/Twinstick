// Malhilfen für das Bild im Startmenü. c ist immer die kleine Fläche mit 480 x 270 Bildpunkten.
import { figur, leinwand } from '../../../kern/pixel/bilder.js';
import { REIHEN, raster } from '../../../kern/pixel/farben.js';

const fertig = new Map();              // nur Zwischenspeicher, gehört nicht zum Spielstand

// Malt einmal mit male(c) und gibt danach immer dasselbe Bild zurück.
export function vorrat(name, b, h, male) {
  let f = fertig.get(name);
  if (!f) { fertig.set(name, (f = leinwand(b, h))); male(f.getContext('2d')); }
  return f;
}

export function kasten(c, x, y, b, h, farbe) { c.fillStyle = farbe; c.fillRect(x, y, b, h); }
export const punkt = (c, x, y, farbe) => kasten(c, x, y, 1, 1, farbe);

// Figur aus Teilen wie in figur.js, mit der Mitte bei (x, y)
export function teile(c, name, b, h, x, y, liste) {
  c.drawImage(figur(`szene/${name}`, b, h, () => liste).bild, Math.round(x - b / 2), Math.round(y - h / 2));
}

// Gerasterter Lichtschein, staerke etwa 0 bis 1.5
const STUFEN = 12;
export function schein(c, x, y, r, reihe, staerke) {
  const n = Math.round(staerke * STUFEN);
  if (n <= 0) return;
  c.drawImage(vorrat(`schein/${r}/${reihe}/${n}`, 2 * r, 2 * r, (s) => {
    s.globalAlpha = 0.3;
    for (let j = 0; j < 2 * r; j++) for (let i = 0; i < 2 * r; i++) {
      if ((1 - Math.hypot(i - r, j - r) / r) * (n / STUFEN) > raster(i, j)) punkt(s, i, j, REIHEN[reihe][3]);
    }
  }), Math.round(x) - r, Math.round(y) - r);
}

// Weich von a nach b, t von 0 bis 1
export function glatt(a, b, t) {
  const u = Math.max(0, Math.min(1, t));
  return a + (b - a) * u * u * (3 - 2 * u);
}
