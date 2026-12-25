// Die Kammer: Boden, fleischige Wände, türkise Pilze, pulsierende Adern, Tunnel, Haut und das Loch in der Ecke.
import { BASIS, biomVon } from '../../kern/biome.js';
import { naechsteStation } from '../../kern/run.js';
import { raster, streu, stufe } from '../../kern/pixel/farben.js';
import { PIXEL, leinwand, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { ECKE, HALB, HAUT, MITTE, TUNNEL } from '../arena.js';
import { kampf } from '../zustand.js';
import { F, FLACH, Flaeche, R, RUND, TAU, bild, bp, kreis, lege, rauschen, vieleck, zit } from './grundlage.js';

const B = 480, H = 345, S = 8, BB = B + 2 * S, HH = H + 2 * S;
const M = { x: bp(MITTE.x), y: bp(MITTE.y) }, RX = bp(HALB.x), RY = bp(HALB.y);
const T = { l: bp(TUNNEL.x), r: bp(TUNNEL.x + TUNNEL.b), y: bp(TUNNEL.y), u: bp(TUNNEL.y + TUNNEL.h) };
const idx = (x, y) => (y + S) * BB + x + S;

// Kleiner als 0 ist Boden
function form(x, y) {
  const u = Math.abs(x - M.x) / RX, v = Math.abs(y - M.y) / RY, wackelt = (rauschen(x / 30, y / 30, 301) - 0.5) * 11 + (rauschen(x / 11, y / 11, 302) - 0.5) * 5;
  const kammer = ((u ** 5 + v ** 5) ** 0.2 - 1) * RY, tunnel = Math.max(Math.abs(x - (T.l + T.r) / 2) - (T.r - T.l) / 2, T.y - 14 - y, y - T.u);
  return Math.min(kammer + wackelt, tunnel + wackelt * 0.5);
}
function abstaende(m, zu) {
  const d = new Float32Array(BB * HH).fill(999);
  for (let i = 0; i < d.length; i++) if (m[i] === zu) d[i] = 0;
  const p = (i, x, y, dx, dy, k) => { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < BB && b < HH) d[i] = Math.min(d[i], d[b * BB + a] + k); };
  for (let y = 0; y < HH; y++) for (let x = 0; x < BB; x++) { const i = y * BB + x; p(i, x, y, -1, 0, 1); p(i, x, y, 0, -1, 1); p(i, x, y, -1, -1, 1.41); p(i, x, y, 1, -1, 1.41); }
  for (let y = HH - 1; y >= 0; y--) for (let x = BB - 1; x >= 0; x--) { const i = y * BB + x; p(i, x, y, 1, 0, 1); p(i, x, y, 0, 1, 1); p(i, x, y, 1, 1, 1.41); p(i, x, y, -1, 1, 1.41); }
  return d;
}
function neueAdern() {
  const f = new Float32Array(B * H).fill(99);
  const ader = (x, y, w, lang, s, dick, tief = 0) => {
    for (let i = 0; i < lang; i++) {
      w += (rauschen(i / 7, s, 211) - 0.5) * 0.3; x += Math.cos(w) * 2.2; y += Math.sin(w) * 2.2;
      const r = dick * (1 - (i / lang) * 0.75);
      for (let j = Math.max(0, Math.floor(y - 9)); j < Math.min(H, y + 9); j++) for (let k = Math.max(0, Math.floor(x - 9)); k < Math.min(B, x + 9); k++) f[j * B + k] = Math.min(f[j * B + k], Math.hypot(k - x, j - y) / r);
      if (tief < 1 && i % 24 === 17) ader(x, y, w + (streu(i, s, 212) < 0.5 ? 0.8 : -0.8), Math.floor(lang * 0.36), s * 7 + i, r * 0.62, tief + 1);
    }
  };
  ader(10, 70, 0.4, 60, 3, 2.1); ader(472, 60, 2.8, 62, 4, 2.1); ader(20, 230, -0.3, 56, 8, 2.1); ader(466, 222, 3.4, 60, 9, 2.1);
  return f;
}
const pilz = (g) => [
  kreis(0, 0, g, F.tuerkis, 2), kreis(0, 0, g - 1, F.tuerkis, 3, RUND), kreis(-g * 0.25, -g * 0.25, g * 0.42, F.tuerkis, 5, FLACH),
  ...(g > 5 ? Array.from({ length: 6 }, (_, i) => kreis(Math.cos((i / 6) * TAU) * g * 0.68, Math.sin((i / 6) * TAU) * g * 0.68, 1.1, F.tuerkis, 5, FLACH)) : []),
];

// Adern leuchten in PULSE verschiedenen Bildern, die nacheinander gezeigt werden.
const PULSE = 8;
let fertig = null;
function baueKammer() {
  const m = new Uint8Array(BB * HH);
  for (let y = -S; y < H + S; y++) for (let x = -S; x < B + S; x++) m[idx(x, y)] = form(x + 0.5, y + 0.5) > 0 ? 1 : 0;
  const d = abstaende(m, 0), zuWand = abstaende(m, 1), adern = neueAdern(), pilze = [];
  for (let y = 3; y < H - 3; y += 2) {
    for (let x = 3; x < B - 3; x += 2) {
      const i = idx(x, y), g = 2.5 + streu(x, y, 223) ** 2 * 5;
      if (d[i] > 1 && d[i] < 9 && streu(x, y, 221) < 0.05 && rauschen(x / 34, y / 34, 322) > 0.56 && !pilze.some((p) => Math.hypot(p.x - x, p.y - y) < p.g + 7)) pilze.push({ x, y, g });
    }
  }
  const licht = (x, y) => { let s = 0; for (const p of pilze) { const r = 12 + p.g * 4, q = Math.hypot(x - p.x, y - p.y); if (q < r) s += (1 - q / r) ** 1.6; } return Math.min(1, s); };
  const f = new Flaeche(B, H), pulse = Array.from({ length: PULSE }, () => new Flaeche(B, H));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < B; x++) {
      const i = idx(x, y), n = y * B + x, s = licht(x, y), z = zit(x, y);
      if (m[i]) {
        const h = d[i], gx = d[i + 2] - d[i - 2], gy = d[i + 2 * BB] - d[i - 2 * BB], hell = (gx * 0.6 + gy * 0.8) / (Math.hypot(gx, gy) || 1);
        const wulst = 7 + (rauschen(x / 14, y / 14, 241) - 0.5) * 5, u = (h / wulst) * 2 - 1;
        const t = h <= 1 ? 1.2 : h < wulst ? 3 - u * hell * 1.6 + (1 - u * u) * 1.1 : 0.75 + Math.max(0, 1 - (h - wulst) / 15) * 0.6;
        const falte = h < wulst && rauschen(x / 4, y / 6, 243) > 0.74 && h > 1.5 && h < 5 ? 2 : 0;
        f.farben[n] = s > 0.4 + z * 0.35 ? R.tuerkis[stufe(t * 0.5 + s * 1.1 - 0.3 + z * 0.7)] : R.fleisch[stufe(t + falte + z * 0.5)];
        continue;
      }
      let schatten = 0;
      for (let k = 1; k <= 6 && !schatten; k++) if (m[idx(x - Math.round(k * 0.75), y - k)]) schatten = 0.9;
      const tief = Math.max(0, (y - T.y) / 40), t = 2.75 + (rauschen(x / 55, y / 55, 272) - 0.5) * 1.1 - Math.max(0, 7 - zuWand[i]) * 0.2 - schatten - tief;
      f.farben[n] = s > 0.3 + z * 0.4 ? R.tuerkis[stufe(t * 0.35 + s * 1.6 + z * 0.7)] : R.chitin[stufe(t + z * 0.45)];
      const q = adern[n];
      if (q >= 2.6) continue;
      for (let k = 0; k < PULSE; k++) {
        const p = 0.5 + 0.5 * Math.sin(Math.hypot(x - 240, y - 135) / 13 - (k / PULSE) * TAU);
        if (q < 1) pulse[k].farben[n] = R.violett[stufe(1.9 + p * 1.3 + (q < 0.45 ? 0.8 : 0))];
        else if (1 - (q - 1) / 1.6 > 0.45 - p * 0.3 + z * 0.5) pulse[k].farben[n] = R.violett[stufe(1.2 + z * 0.5)];
      }
    }
  }
  for (const p of pilze) f.teil(Math.ceil(p.g) * 2 + 4, pilz(p.g), p.x - B / 2, p.y - H / 2);
  return { boden: alsLeinwand(f), pulse: pulse.map(alsLeinwand) };
}
function alsLeinwand({ b, h, farben }) {
  const c = leinwand(b, h), ctx = c.getContext('2d'), daten = ctx.createImageData(b, h);
  farben.forEach((f, i) => {
    if (!f) return;
    const n = parseInt(f.slice(1), 16);
    daten.data.set([n >> 16, (n >> 8) & 255, n & 255, 255], i * 4);
  });
  ctx.putImageData(daten, 0, 0);
  return c;
}

export function maleKammer(ctx, z) {
  if (!kampf(z)) return;
  fertig ??= baueKammer();
  lege(ctx, fertig.boden);
  lege(ctx, fertig.pulse[Math.floor(z.schritt / 9) % PULSE]);
}

// Hinter den Spielern wächst die Haut zu.
export function maleHaut(ctx, z) {
  const b = kampf(z), seit = !b || b.ab === null ? 0 : z.schritt - b.ab, n = Math.min(7, Math.floor(seit / 4));
  if (!n) return;
  const lang = Math.round(bp(HAUT.b)) + 10, dick = 30, zu = n / 7;
  maleFigur(ctx, bild(`haut/${n}`, lang, dick, (f) => f.male((x, y) => {
    const v = (Math.abs(x) / lang) * 2, w = y / dick, rand = 1 - zu * 1.04 + (rauschen(y / 4 + 9, x < 0 ? 3 : 8, 401) - 0.5) * 0.16 * (zu < 1 ? 1 : 0);
    const breit = 0.34 + 0.14 * v + (rauschen(x / 5 + 40, 1, 402) - 0.5) * 0.14, rund = w / breit;
    if (v < rand || Math.abs(rund) > 1) return null;
    if (Math.abs(rauschen(x / 11 + 40, y / 7 + 9, 404) - 0.5) < 0.05) return R.fleisch[5];
    return R.fleisch[stufe((Math.abs(rund) > 0.88 || v - rand < 0.03 ? 1 : 3 - rund * 1.5 + Math.sin(x * 0.55 + rauschen(x / 6 + 40, y / 6 + 9, 403) * 5) * 0.5) + zit(x + 99, y + 99) * 0.7)];
  })), HAUT.x + HAUT.b / 2, HAUT.y + 14, 3);
}

// Was man durch das Loch in der Ecke sieht: das nächste Biom, wenn es einen ausblick hat, sonst einen dunklen Gang.
const LOCH = 100;
function dahinter(z) {
  const biom = naechsteStation(z)?.biom;
  return biom && biom !== BASIS && biomVon(biom).ausblick ? biom : null;
}
function eckloch(f, biom) {
  const draussen = new Array(LOCH * LOCH).fill(null);
  if (biom) {
    biomVon(biom).ausblick((x, y, breit, hoch, farbe) => {
      for (let j = Math.max(0, Math.round(y)); j < Math.min(LOCH, Math.round(y) + hoch); j++) for (let i = Math.max(0, Math.round(x)); i < Math.min(LOCH, Math.round(x) + breit); i++) draussen[j * LOCH + i] = farbe;
    }, LOCH, LOCH);
  }
  f.male((x, y) => {
    const w = Math.atan2(y, x), d = Math.hypot(x, y) + (rauschen(w * 4 + 20, 3, 91) - 0.5) * 13 + (streu(Math.floor((w + 4) * 6), 3, 92) - 0.5) * 5, h = Math.cos(w) * 0.6 + Math.sin(w) * 0.8;
    if (d < 38) {
      if (draussen[0]) return draussen[Math.floor(y + LOCH / 2) * LOCH + Math.floor(x + LOCH / 2)];
      return R.bau[stufe(2 - (38 - d) * 0.05 + zit(x + 99, y + 99))];
    }
    if (d < 46) return R.fleisch[stufe(3.2 + h * (d < 41 ? 1.7 : -1.2) + zit(x + 99, y + 99) * 0.9)];
    return d < 48 ? '#00000080' : null;
  });
}

// Was von ihm übrig bleibt, klebt flach am Boden. Es versperrt keinen Weg.
function reste(f) {
  const lache = (cx, cy, r, s) => {
    for (let j = -r; j <= r; j++) {
      for (let i = -r; i <= r; i++) {
        const w = Math.atan2(j, i), d = Math.hypot(i, j * 1.25) / r + (rauschen(w * 3 + 9, s, s) - 0.5) * 0.75 + (rauschen((i + 60) / 4, (j + 60) / 4, s) - 0.5) * 0.3;
        if (d < 0.8) f.setze(cx + i, cy + j, R.gruen[d > 0.7 ? 1 : i + j < -r * 0.5 && d > 0.55 ? 4 : raster(i + 99, j + 99) < 0.4 ? 3 : 2]);
      }
    }
  };
  for (const [x, y, r, s] of [[-90, -10, 40, 1], [-140, 30, 24, 2], [-20, -40, 28, 3], [-36, 44, 24, 4], [28, 14, 17, 5], [-98, 74, 13, 6], [-64, -82, 18, 7], [72, -32, 11, 8], [10, 78, 9, 9]]) lache(x, y, r, s);
  for (let n = 0; n < 70; n++) {
    const w = streu(n, 51) * TAU, r = 24 + streu(n, 52) * 120, g = 1.5 + streu(n, 53) * 4.5, x = -66 + Math.cos(w) * r * 1.1, y = Math.sin(w) * r * 0.72;
    f.teil(24, n % 4 === 0 ? [vieleck([[-g * 1.6, -g], [g * 2, 0], [-g * 1.6, g]], F.knochen, 4)]
      : n % 4 === 3 ? [vieleck([[-g, -g], [g * 1.8, -g * 0.4], [g * 1.2, g], [-g * 0.7, g * 0.8]], F.wurm, 3)] : [kreis(0, 0, g, n % 4 === 1 ? F.fleisch : 'gruen', 3, RUND)], x, y, w);
  }
}
export function maleEcke(ctx, z) {
  const b = kampf(z);
  if (!b || b.wandAufAm === null) return;
  const biom = dahinter(z);
  if (b.zustand === 'tot') maleFigur(ctx, bild('reste', 320, 230, reste), 640, 340);
  maleFigur(ctx, bild(`ecke/${biom}`, LOCH, LOCH, (f) => eckloch(f, biom)), ECKE.x, ECKE.y);
  maleSchein(ctx, ECKE.x, ECKE.y, 60, biom ? 'gelb' : 'violett', 0.18);
}
