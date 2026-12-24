// Kurzformen für Bildteile, siehe kern/pixel/figur.js. Farben dieses Bioms haben hier ihren kurzen Namen, zum Beispiel 'sand'.
import { FARBE } from '../farben.js';

const f = (farbe) => FARBE[farbe] ?? farbe;
export const FLACH = { flach: true };
export const RUND = { rund: true };
export const kasten = (x, y, b, h, farbe, ton, z) => ({ form: 'kasten', x, y, b, h, farbe: f(farbe), ton, ...z });
export const kreis = (x, y, r, farbe, ton, z) => ({ form: 'kreis', x, y, r, farbe: f(farbe), ton, ...z });
export const linie = (x, y, x2, y2, dick, farbe, ton, z) => ({ form: 'linie', x, y, x2, y2, dick, farbe: f(farbe), ton, ...z });
export const ring = (x, y, r, dick, farbe, ton, z) => ({ form: 'ring', x, y, r, dick, farbe: f(farbe), ton, ...z });
export const vieleck = (punkte, farbe, ton, z) => ({ form: 'vieleck', punkte, farbe: f(farbe), ton, ...z });
export const rundum = (n, mache) => Array.from({ length: n }, (_, i) => mache((i / n) * 2 * Math.PI, i)).flat();

// Dreht fertige Teile um die Mitte, damit gleiche Dinge verschieden daliegen
export function gedreht(teile, w) {
  const c = Math.cos(w), s = Math.sin(w), p = (x, y) => [x * c - y * s, x * s + y * c];
  return teile.map((t) => {
    if (t.form === 'vieleck') return { ...t, punkte: t.punkte.map(([x, y]) => p(x, y)) };
    const [x, y] = p(t.x ?? 0, t.y ?? 0);
    if (t.form === 'linie') { const [x2, y2] = p(t.x2, t.y2); return { ...t, x, y, x2, y2 }; }
    return { ...t, x, y, ...(t.form === 'kasten' && { dreh: (t.dreh ?? 0) + w }) };
  });
}
