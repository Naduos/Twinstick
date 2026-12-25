// Baut Pixelbilder aus flachen 2D-Teilen und rechnet Licht und Umriss dazu.
// Alle Maße sind Pixel des Bildes, die Mitte ist (0, 0). Unbewegt zeigt eine Figur nach rechts.
//
// Ein Teil: { form, farbe, ton, ... }     spätere Teile liegen über früheren
//   form     kasten {x, y, b, h, ecke, dreh} (x/y = Mitte), kreis {x, y, r},
//            ring {x, y, r, dick}, linie {x, y, x2, y2, dick}, vieleck {punkte: [[x, y], ...]}
//   farbe    Name aus farben.js, ton = Helligkeit 0 bis 5
//   flach    true: ohne Licht und Schatten, für Lampen und Aufdrucke
//   rund     true: gewölbt wie eine Kuppel
//   rost     0 bis 1: wie abgenutzt die Fläche ist
import { REIHEN, UMRISS, raster, streu, stufe } from './farben.js';

const LICHT = { x: -0.6, y: -0.8 };                  // Licht kommt immer von links oben

const laenge = (a, b) => Math.sqrt(a * a + b * b);       // Math.hypot ist viel langsamer
const zurLinie = (x, y, ax, ay, bx, by) => {
  const a = bx - ax, b = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * a + (y - ay) * b) / (a * a + b * b)));
  return laenge(x - ax - k * a, y - ay - k * b);
};

const FORMEN = {                                     // Abstand zum Rand, innen negativ
  kasten(t, x, y) {
    let u = x - (t.x ?? 0), v = y - (t.y ?? 0);
    if (t.dreh) { const c = Math.cos(t.dreh), s = Math.sin(t.dreh); [u, v] = [u * c + v * s, v * c - u * s]; }
    const e = t.ecke ?? 0, a = Math.abs(u) - t.b / 2 + e, b = Math.abs(v) - t.h / 2 + e;
    return laenge(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - e;
  },
  kreis: (t, x, y) => laenge(x - (t.x ?? 0), y - (t.y ?? 0)) - t.r,
  ring: (t, x, y) => Math.abs(laenge(x - (t.x ?? 0), y - (t.y ?? 0)) - t.r) - t.dick / 2,
  linie: (t, x, y) => zurLinie(x, y, t.x, t.y, t.x2, t.y2) - t.dick / 2,
  vieleck({ punkte }, x, y) {
    let d = Infinity, innen = false;
    for (let i = 0, j = punkte.length - 1; i < punkte.length; j = i++) {
      const [ax, ay] = punkte[i], [bx, by] = punkte[j];
      d = Math.min(d, zurLinie(x, y, ax, ay, bx, by));
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) innen = !innen;
    }
    return innen ? -d : d;
  },
};

function farbeVon(t, x, y, d, cos, sin, px, py) {
  const reihe = REIHEN[t.farbe];
  if (t.flach) return reihe[t.ton];
  const f = FORMEN[t.form];
  let gx = f(t, x + 0.1, y) - f(t, x - 0.1, y), gy = f(t, x, y + 0.1) - f(t, x, y - 0.1);
  const l = laenge(gx, gy) || 1; gx /= l; gy /= l;
  const hell = (gx * cos - gy * sin) * LICHT.x + (gx * sin + gy * cos) * LICHT.y;
  let ton = t.ton;
  if (t.rund) {
    const r = t.r ?? Math.min(t.b, t.h) / 2;
    ton += hell * Math.min(1, Math.max(0, 1 + d / r)) * 2.4 + raster(px, py) - 0.5;
    ton = Math.round(ton);
  } else if (d > -1.05) ton += hell > 0.3 ? 1 : hell < -0.3 ? -1 : 0;
  if (t.rost && streu(Math.floor(x), Math.floor(y), 5) < t.rost * 0.35) ton += streu(Math.floor(x), Math.floor(y), 6) < 0.6 ? -1 : 1;
  return reihe[stufe(ton)];
}

// Kasten um ein Teil. Außerhalb muss man es nicht nachrechnen, das spart bei großen Bildern fast alles.
function umkasten(t) {
  if (t.form === 'vieleck') {
    const xs = t.punkte.map((p) => p[0]), ys = t.punkte.map((p) => p[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }
  const x = t.x ?? 0, y = t.y ?? 0;
  if (t.form === 'linie') { const d = t.dick / 2; return [Math.min(x, t.x2) - d, Math.min(y, t.y2) - d, Math.max(x, t.x2) + d, Math.max(y, t.y2) + d]; }
  const r = t.form === 'kreis' ? t.r : t.form === 'ring' ? t.r + t.dick / 2 : null;
  const u = r ?? (t.dreh ? Math.hypot(t.b, t.h) / 2 : t.b / 2), v = r ?? (t.dreh ? u : t.h / 2);
  return [x - u, y - v, x + u, y + v];
}

// Ergebnis: { b, h, farben } mit einer Farbe oder null pro Pixel.
export function baue(b, h, teile, winkel = 0, umriss = true) {
  const cos = Math.cos(winkel), sin = Math.sin(winkel);
  const farben = new Array(b * h).fill(null), kaesten = teile.map(umkasten);
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < b; px++) {
      const wx = px + 0.5 - b / 2, wy = py + 0.5 - h / 2;
      const x = wx * cos + wy * sin, y = wy * cos - wx * sin;
      for (let i = teile.length - 1; i >= 0; i--) {
        const k = kaesten[i];
        if (x < k[0] || y < k[1] || x > k[2] || y > k[3]) continue;
        const t = teile[i], d = FORMEN[t.form](t, x, y);
        if (d >= 0) continue;
        farben[py * b + px] = farbeVon(t, x, y, d, cos, sin, px, py);
        break;
      }
    }
  }
  if (umriss) {
    const voll = farben.map((f) => f !== null);
    for (let py = 0; py < h; py++) {
      for (let px = 0; px < b; px++) {
        const i = py * b + px;
        if (voll[i]) continue;
        if ((px && voll[i - 1]) || (px < b - 1 && voll[i + 1]) || (py && voll[i - b]) || (py < h - 1 && voll[i + b])) farben[i] = UMRISS;
      }
    }
  }
  return { b, h, farben };
}
