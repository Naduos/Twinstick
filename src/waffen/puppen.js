// Zielpuppen für die beiden Testräume. Sie stehen nach kurzer Zeit immer wieder auf.
import { neuerGegner } from '../kern/schaden.js';
import { PIXEL, figur, maleFigur } from '../kern/pixel/bilder.js';
import { LEBENSREIHE } from '../kern/pixel/farben.js';
import { tempofaktor } from '../kern/wirkungen.js';

const LEBEN = 100, PAUSE = 90, TEMPO = 2;

// platz: [x, y, faehrt], vom Start aus gemessen
export function stelleAuf(z, plaetze, nr) {
  const [dx, dy, faehrt] = plaetze[nr], { x, y } = z.welt.start;
  neuerGegner(z, { art: 'waffenpuppe', nr, faehrt: faehrt ? TEMPO : 0, x: x + dx, y: y + dy, radius: 26, leben: LEBEN, friert: true });
}

export function merkePuppe(z, { ziel }) {
  if (ziel.art === 'waffenpuppe') z.puppenZurueck.push({ nr: ziel.nr, ab: z.schritt + PAUSE });
}

export function rechnePuppen(z, plaetze) {
  for (const p of z.puppenZurueck) if (z.schritt >= p.ab) stelleAuf(z, plaetze, p.nr);
  z.puppenZurueck = z.puppenZurueck.filter((p) => z.schritt < p.ab);
  for (const g of z.gegner) {
    if (!g.faehrt) continue;
    g.x += g.faehrt * tempofaktor(z, g);
    if (Math.abs(g.x - z.welt.start.x) > 300) g.faehrt = g.x > z.welt.start.x ? -TEMPO : TEMPO;
  }
}

const puppe = () => figur('waffenpuppe', 24, 24, () => [
  { form: 'kreis', r: 9.6, farbe: 'kiste', ton: 3, rost: 0.3 },
  { form: 'ring', r: 6.4, dick: 1.8, farbe: 'rot', ton: 3, flach: true },
  { form: 'kreis', r: 2.4, farbe: 'rot', ton: 4, flach: true },
]);

export function malePuppen(ctx, z, bild) {
  for (const g of z.gegner) {
    if (g.art !== 'waffenpuppe') continue;
    const { x, y } = bild.pos(g), anteil = g.leben / g.maxLeben, b = 20 * PIXEL;
    maleFigur(ctx, puppe(), x, y, 2);
    ctx.fillStyle = '#05070b';
    ctx.fillRect(x - b / 2 - PIXEL, y - 48, b + 2 * PIXEL, 4 * PIXEL);
    ctx.fillStyle = LEBENSREIHE[Math.min(5, Math.floor(anteil * 6))];
    ctx.fillRect(x - b / 2, y - 48 + PIXEL, b * anteil, 2 * PIXEL);
  }
}
