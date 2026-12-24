// Macht aus einem fertigen Pixelbild { b, h, farben } ein beschädigtes. Gleiches Bild ergibt immer dasselbe.
import { REIHEN, UMRISS, streu } from './farben.js';

// Dieselbe Farbe, stufen dunkler
const PLATZ = new Map(Object.values(REIHEN).flatMap((reihe) => reihe.map((f, ton) => [f, { reihe, ton }])));
function dunkler(f, stufen) {
  const p = PLATZ.get(f);
  return p ? p.reihe[Math.max(0, p.ton - stufen)] : f;
}

// Alles in einer Farbe, nur der Umriss bleibt.
export const gefaerbt = ({ b, h, farben }, farbe) => ({ b, h, farben: farben.map((f) => (f && f !== UMRISS ? farbe : f)) });

// Gezackte Risse von der Mitte nach außen, dazu ein paar Rußflecken.
export function mitRissen({ b, h, farben }) {
  const neu = farben.map((f, i) => (f && streu((i % b) >> 1, Math.floor(i / b) >> 1, 21) < 0.16 ? dunkler(f, 1) : f));
  const anzahl = 4 + Math.floor((b * h) / 700);
  for (let n = 0; n < anzahl; n++) {
    let x = b * (0.3 + 0.4 * streu(n, b, 22)), y = h * (0.3 + 0.4 * streu(n, h, 23));
    let w = (n / anzahl + streu(n, 1, 24) * 0.15) * 2 * Math.PI;
    for (let s = 0; s < (b + h) / 3; s++) {
      if (s % 3 === 0) w += (streu(n, s, 25) - 0.5) * 1.8;
      x += Math.cos(w); y += Math.sin(w);
      const i = Math.floor(y) * b + Math.floor(x);
      if (x < 0 || y < 0 || x >= b || y >= h || !farben[i]) break;
      neu[i] = UMRISS;
    }
  }
  return { b, h, farben: neu };
}

// Bruchstücke des Bildes liegen verstreut auf einem Rußfleck.
export function alsTruemmer({ b, h, farben }) {
  const neu = new Array(b * h).fill(null);
  for (let i = 0; i < neu.length; i++) {
    const x = ((i % b) + 0.5) / b - 0.5, y = (Math.floor(i / b) + 0.5) / h - 0.5;
    const rand = Math.hypot(x, y) * 2 + streu(i % b, Math.floor(i / b), 31) * 0.5;
    if (rand < 0.95) neu[i] = REIHEN.rauch[rand < 0.6 ? 0 : 1];
  }
  const G = 5;                                       // Kantenlänge eines Bruchstücks
  for (let gy = 0; gy * G < h; gy++) {
    for (let gx = 0; gx * G < b; gx++) {
      if (streu(gx, gy, 32) > 0.55) continue;
      const vx = Math.round((streu(gx, gy, 33) - 0.5) * 7), vy = Math.round((streu(gx, gy, 34) - 0.5) * 7);
      const schraeg = streu(gx, gy, 35) < 0.5 ? 1 : -1, gross = 2 + Math.floor(streu(gx, gy, 36) * 3);
      for (let v = 0; v < gross; v++) {
        for (let u = 0; u < gross + 1; u++) {
          const f = farben[Math.min(h - 1, gy * G + v) * b + Math.min(b - 1, gx * G + u)];
          const x = gx * G + u + vx + (v > 1 ? schraeg : 0), y = gy * G + v + vy;
          if (!f || f === UMRISS || x < 0 || y < 0 || x >= b || y >= h) continue;
          neu[y * b + x] = dunkler(f, 1);
          if (y + 1 < h && v === gross - 1) neu[(y + 1) * b + x] = UMRISS;     // Schattenkante
        }
      }
    }
  }
  return { b, h, farben: neu };
}
