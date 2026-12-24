// Rechnet ein Stück der Map als Pixelbild aus: Bodenplatten, Wände, Wandlampen, Licht und Schatten.
// Es richtet sich nur nach welt.waende, also passt es zu jeder Map.
import { REIHEN, raster, streu, stufe } from './farben.js';
import { PIXEL } from './bilder.js';

const SAUM = 26;                                     // so weit schaut ein Stück über seinen Rand
const LAMPE = 62;                                    // Reichweite einer Wandlampe
const ecken = (w) => w.ecken ?? [{ x: w.x, y: w.y }, { x: w.x + w.b, y: w.y }, { x: w.x + w.b, y: w.y + w.h }, { x: w.x, y: w.y + w.h }];

function inEcken(p, x, y) {
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    if ((b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) < 0) return false;
  }
  return true;
}

function rauschen(x, y, s) {                         // weiche Flecken, 0 bis 1
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (streu(i, j, s) * (1 - a) + streu(i + 1, j, s) * a) * (1 - b) + (streu(i, j + 1, s) * (1 - a) + streu(i + 1, j + 1, s) * a) * b;
}

// Wandlampen sitzen in festen Abständen an langen Wandkanten, die an einen Raum grenzen.
export function lampenVon(welt) {
  const lampen = [];
  const frei = (x, y) => x > 0 && y > 0 && x < welt.breite && y < welt.hoehe
    && !welt.waende.some((w) => x >= w.x && y >= w.y && x <= w.x + w.b && y <= w.y + w.h && inEcken(ecken(w), x, y));
  for (const w of welt.waende) {
    const p = ecken(w);
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], l = Math.hypot(b.x - a.x, b.y - a.y);
      if (l < 110) return;
      const nx = (b.y - a.y) / l, ny = (a.x - b.x) / l, anzahl = Math.max(1, Math.floor(l / 330));
      for (let k = 0; k < anzahl; k++) {
        const t = (k + 0.5) / anzahl, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
        if (!frei(x + nx * 14, y + ny * 14)) continue;
        if (streu(x, y, 11) < 0.2) continue;        // manche sind kaputt
        lampen.push({ x: x / PIXEL, y: y / PIXEL, nx, ny });
      }
    });
  }
  return lampen;
}

function wandmaske(welt, x0, y0, g) {
  const m = new Uint8Array(g * g);
  const rand = [Math.floor(welt.breite / PIXEL), Math.floor(welt.hoehe / PIXEL)];
  const nah = welt.waende.filter((w) => w.x < (x0 + g) * PIXEL && w.x + w.b > x0 * PIXEL && w.y < (y0 + g) * PIXEL && w.y + w.h > y0 * PIXEL);
  for (const w of nah) {
    const von = (a, o) => Math.max(0, Math.ceil(a / PIXEL - 0.5) - o), bis = (a, o) => Math.min(g, Math.ceil(a / PIXEL - 0.5) - o);
    for (let j = von(w.y, y0); j < bis(w.y + w.h, y0); j++) {
      for (let i = von(w.x, x0); i < bis(w.x + w.b, x0); i++) {
        if (!w.ecken || inEcken(w.ecken, (x0 + i + 0.5) * PIXEL, (y0 + j + 0.5) * PIXEL)) m[j * g + i] = 1;
      }
    }
  }
  for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) if (x0 + i < 0 || y0 + j < 0 || x0 + i >= rand[0] || y0 + j >= rand[1]) m[j * g + i] = 1;
  return m;
}

function abstaende(m, g, zu) {                       // Pixel bis zum nächsten Feld mit Wert zu
  const d = new Uint8Array(g * g);
  for (let i = 0; i < g * g; i++) d[i] = m[i] === zu ? 0 : 99;
  const pruefe = (i, j) => { if (d[j] + 1 < d[i]) d[i] = d[j] + 1; };
  for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) { const i = y * g + x; if (x) pruefe(i, i - 1); if (y) pruefe(i, i - g); }
  for (let y = g - 1; y >= 0; y--) for (let x = g - 1; x >= 0; x--) { const i = y * g + x; if (x < g - 1) pruefe(i, i + 1); if (y < g - 1) pruefe(i, i + g); }
  return d;
}

const mod = (a, n) => ((a % n) + n) % n;

// Muster der Bodenplatten: Helligkeit an dieser Stelle
function platte(x, y) {
  const X = Math.floor(x / 48), Y = Math.floor(y / 48), art = streu(X, Y, 1);
  let u = mod(x, 48), v = mod(y, 48), b = 48, h = 48;
  if (art < 0.045) {                                  // Gitter
    const rand = Math.min(u, v, 47 - u, 47 - v);
    if (rand < 1) return -2;
    if (rand < 4) return rand === 1 ? 0.8 : 0;
    return u % 4 === 0 ? 0.7 : v % 12 === 0 ? 0.3 : -2.4;
  }
  if (art > 0.3) { if (art < 0.75 || art > 0.92) b = 24; if (art < 0.92) h = 24; }
  const nr = streu(X * 2 + Math.floor(u / b), Y * 2 + Math.floor(v / h), 2);
  u %= b; v %= h;
  if (u === 0 || v === 0) return -1.6;
  let hell = (nr - 0.5) * 0.9 + (u === 1 || v === 1 ? 0.55 : 0);
  if (b === 48 && h === 48) {                        // Schrauben
    const a = Math.min(u, 48 - u), c = Math.min(v, 48 - v);
    if (a >= 4 && a <= 5 && c >= 4 && c <= 5) hell += a === 4 && c === 4 ? 1.4 : -0.9;
  }
  if (nr > 0.9 && u > 5 && u < b - 5 && v > 6 && v < 17 && v % 3 === 0) hell -= 1.4;   // Lüftungsschlitze
  return hell;
}

function deckel(x, y) {                              // Oberseite der Wände
  const X = Math.floor(x / 24), Y = Math.floor(y / 24), u = mod(x, 24), v = mod(y, 24), art = streu(X, Y, 3);
  if (u === 0 || v === 0) return -1.1;
  if (u === 1 || v === 1) return 0.5;
  if (art < 0.16 && u > 6 && u < 19 && v > 6 && v < 19) return u === 7 || v === 7 ? 1.5 : u === 18 || v === 18 ? -0.8 : 0.7;
  if (art > 0.88 && u > 5 && u < 20 && v > 7 && v < 18) return v % 3 === 0 ? -1.2 : 0.2;
  return (art - 0.5) * 0.5;
}

// Farben von g x g Bildpunkten ab (x0, y0), beides in Bildpunkten der Welt.
export function bodenstueck(welt, lampen, x0, y0, g) {
  const s = g + 2 * SAUM, ox = x0 - SAUM, oy = y0 - SAUM;
  const m = wandmaske(welt, ox, oy, s), zumRaum = abstaende(m, s, 0), zurWand = abstaende(m, s, 1);
  const nah = lampen.filter((l) => l.x > x0 - LAMPE && l.x < x0 + g + LAMPE && l.y > y0 - LAMPE && l.y < y0 + g + LAMPE);
  const farben = new Array(g * g);
  for (let j = 0; j < g; j++) {
    for (let i = 0; i < g; i++) {
      const x = x0 + i, y = y0 + j, k = (j + SAUM) * s + i + SAUM, zitter = raster(x, y) - 0.5;
      let warm = 0, lampe = null;
      for (const l of nah) {
        const dx = x + 0.5 - l.x, dy = y + 0.5 - l.y, vor = dx * l.nx + dy * l.ny;
        if (vor > -3.2 && vor <= -0.5 && Math.abs(dx * l.ny - dy * l.nx) < 4) lampe = vor > -2.4 ? 5 : 3;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (vor > -1 && d < LAMPE) warm += (1 - d / LAMPE) ** 2 * (0.45 + 0.55 * Math.max(0, vor / (d + 1)));
      }
      if (m[k]) {
        const d = zumRaum[k];
        if (lampe && d < 5) { farben[j * g + i] = REIHEN.gelb[lampe]; continue; }
        let ton;
        if (d <= 2) ton = !m[k - s] || !m[k - 1] || !m[k - 2 * s] || !m[k - 2] ? 5.3 - d * 0.7 : 4.3 - d * 0.6;
        else if (d === 3) ton = 0.4;
        else ton = 2.8 + deckel(x, y) + (rauschen(x / 40, y / 40, 4) - 0.5) - Math.max(0, d - 12) * 0.09;
        farben[j * g + i] = REIHEN.wand[stufe(ton + zitter * 0.6)];
        continue;
      }
      let ton = 2.95 + platte(x, y) + (rauschen(x / 70, y / 70, 7) - 0.5) * 1.5;
      const dreck = rauschen(x / 13, y / 13, 8) * 0.65 + rauschen(x / 4, y / 4, 9) * 0.35;
      if (dreck > 0.66) ton -= (dreck - 0.66) * 7;
      let schatten = 0;                              // Wände werfen Schatten nach rechts unten
      for (let n = 1; n <= 7 && !schatten; n++) if (m[k - n * s - Math.round(n * 0.75)]) schatten = 1.5 - n * 0.08;
      if (zurWand[k] < 5) ton -= (5 - zurWand[k]) * 0.16;
      ton += warm * 2.6 - schatten * (1 - Math.min(0.8, warm * 1.2));
      const reihe = warm > 0.16 + zitter * 0.3 || (dreck > 0.72 && streu(Math.floor(x / 90), Math.floor(y / 90), 10) < 0.4) ? REIHEN.bodenWarm : REIHEN.boden;
      farben[j * g + i] = reihe[stufe(ton + zitter * 0.95)];
    }
  }
  return farben;
}
