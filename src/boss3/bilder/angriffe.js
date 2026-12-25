// Warnungen am Boden, Schatten, Zunge, Schwänze, Parasiten, Säure, Schleim und Staub.
import { UMRISS, raster, streu } from '../../kern/pixel/farben.js';
import { PIXEL, gedreht, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { GRENZE, HALB, MITTE } from '../arena.js';
import { klebt } from '../bremse.js';
import { parasiten } from '../parasiten.js';
import { AUFTRITT, HAELFTE, SCHLAG, SCHWANZ } from '../zahlen.js';
import { kampf } from '../zustand.js';
import { mund } from '../zunge.js';
import { F, FLACH, R, RUND, TAU, beide, bild, blatt, bp, kreis, lege, linie, rauschen, stempel, vieleck } from './grundlage.js';
import { schwanzbild } from './wurmbild.js';

// Schraffur mit gestricheltem Rand. d: Abstand zum Rand, innen negativ
function rot(x, y, d) {
  if (d > 0) return null;
  const s = Math.floor(x + y);
  if (d > -2) return Math.floor(s / 7) % 3 < 2 ? R.rot[4] : null;
  return ((s % 14) + 14) % 14 < 5 ? (raster(x, y) < 0.62 ? R.rot[2] : null) : raster(x, y) < 0.2 ? R.rot[2] : null;
}
const flackert = (z, rest) => (rest < 18 && z.schritt % 8 < 4 ? 0.6 : 1);

function maleHaelfte(ctx, z, b) {
  const rest = HAELFTE.warnung - (z.schritt - b.seit), { oben } = b.haelfte;
  if (rest <= 0) return;
  ctx.globalAlpha = flackert(z, rest);
  const y0 = GRENZE - 270 * PIXEL * 0.5, mx = bp(MITTE.x), my = bp(MITTE.y);
  maleFigur(ctx, bild(`haelfte/${oben}`, 480, 270, (f) => f.male((x, y) => {
    const X = x + 240, Y = y + bp(GRENZE), u = Math.abs(X - mx) / bp(HALB.x), v = Math.abs(Y - my) / bp(HALB.y);
    return rot(X, Y, Math.max(((u ** 5 + v ** 5) ** 0.2 - 0.985) * bp(HALB.y), oben ? y : -y));
  })), 640, y0 + 135 * PIXEL);
  // Hier bricht er gleich hervor.
  maleBeben(ctx, z, { x: b.haelfte.rechts ? 1145 : 135, y: oben ? 212 : 522 }, 38);
}
function maleBahn(ctx, z, b) {
  const s = b.schlag, t = z.schritt - s.ab;
  if (t >= SCHLAG.warnung + 3) return;
  const lang = Math.round(bp(s.lang + 95)), halb = Math.round(bp(SCHLAG.halb)), c = blatt();
  const f = bild(`bahn/${lang}`, lang, 2 * halb, (q) => q.male((x, y) => rot(x + 300, y + 300, Math.max(Math.abs(x) - lang / 2, Math.abs(y) - halb))));
  c.setTransform(s.r.x, s.r.y, -s.r.y, s.r.x, bp(b.loch.x), bp(b.loch.y));
  c.drawImage(f.bild, 0, -halb);
  ctx.globalAlpha = flackert(z, SCHLAG.warnung - t);
  lege(ctx, c);
}

const schattenbild = (r, dunkel) => bild(`schatten/${r}/${dunkel}`, 2 * r + 20, 2 * r + 20, (f) => f.male((x, y) => {
  const d = Math.hypot(x / r, y / (r * 0.86)) + (rauschen(x / 8 + 50, y / 8 + 50, 7) - 0.5) * 0.12;
  return d < 0.8 || (d < 1 && raster(x + 200, y + 200) > (d - 0.8) * 5) ? (dunkel ? '#000000a8' : '#00000078') : null;
}));

// Der Boden bebt: dunkler Fleck, hüpfende Krümel. r in Bildpunkten
function maleBeben(ctx, z, p, r) {
  ctx.globalAlpha = 1;
  maleFigur(ctx, schattenbild(r, false), p.x + (z.schritt % 4 < 2 ? 2 : -2), p.y);
  const n = Math.round(r * 2.4), takt = Math.floor(z.schritt / 4);
  for (let i = 0; i < n; i++) {
    const w = streu(i, takt % 5) * TAU, d = Math.sqrt(streu(i, 81, takt % 5)) * r * PIXEL, huepft = streu(i, takt, 82) * 9;
    ctx.fillStyle = R.schleim[4 + (i % 2)];
    ctx.fillRect(Math.round((p.x + Math.cos(w) * d) / PIXEL) * PIXEL, Math.round((p.y + Math.sin(w) * d * 0.8 - huepft) / PIXEL) * PIXEL, PIXEL, PIXEL);
  }
}

export function maleWarnungen(ctx, z) {
  const b = kampf(z);
  if (!b) return;
  if (b.zustand === 'bebt') {
    const t = (z.schritt - b.seit) / AUFTRITT.bebt;
    maleBeben(ctx, z, z.gegner.find((g) => g.id === b.id) ?? b.nach, 12 + 8 * Math.floor(t * 7));
  }
  if (b.haelfte) maleHaelfte(ctx, z, b);
  if (b.schlag) maleBahn(ctx, z, b);
  ctx.globalAlpha = 1;
  if (b.zustand === 'grollt') maleBeben(ctx, z, b.nach, 46);
  for (const p of b.schwaenze) if (z.schritt < p.trifft) maleBeben(ctx, z, p, 19);
}

// Der Schatten des Sprungs liegt über den Löchern. Steht er still, wird er dunkler.
export function maleSprungschatten(ctx, z) {
  const b = kampf(z);
  if (b?.zustand !== 'sprung') return;
  const seit = z.schritt - b.seit, steht = seit >= 60;
  maleFigur(ctx, schattenbild(20 + 4 * Math.floor(Math.min(1, seit / 50) * 6), steht), b.nach.x, b.nach.y);
}

export function maleSchwaenze(ctx, z) {
  for (const p of kampf(z)?.schwaenze ?? []) {
    const seit = z.schritt - p.trifft;
    if (seit < 0) continue;
    const hoch = Math.max(1, Math.min(3, 1 + Math.floor(seit / 3), 1 + Math.floor((SCHWANZ.bleibt - seit) / 4)));
    maleFigur(ctx, schwanzbild(p.r.x < 0, hoch), p.x, p.y - 8, 6);
  }
}

const tropfen = (r, ton) => bild(`zunge/${r}/${ton}`, 11, 11, (f) => f.male((x, y) => { const d = Math.hypot(x, y); return d < r ? R.pink[d > r - 1 ? Math.max(0, ton - 2) : x + y < -1 ? ton + 1 : ton] : null; }));
export function maleZunge(ctx, z) {
  const b = kampf(z), l = b?.zunge;
  if (!l || !b.kopf || l.lang <= 0) return;
  const c = blatt(), m = mund(b), y0 = b.kopf.hoch * 0.6, lang = bp(l.lang), blitzt = l.getroffenAm !== null && z.schritt - l.getroffenAm < 3;
  const punkt = (a, q, r, ton) => stempel(c, tropfen(r, blitzt ? 4 : ton).bild, m.x + (l.r.x * a - l.r.y * q) * PIXEL, m.y - y0 + (l.r.y * a + l.r.x * q) * PIXEL);
  const wellt = l.tut === 'haelt' ? 2.5 : 4, takt = z.schritt * 0.22;
  for (let a = 0; a < lang; a += 1.5) {
    const q = Math.sin(a / 11 + takt) * wellt * Math.min(1, a / 20) * Math.min(1, (lang - a) / 14 + 0.1);
    punkt(a, q, a < lang * 0.5 ? 4.5 : 3.5, Math.floor((a + z.schritt) / 5) % 3 ? 4 : 3);
  }
  if (l.tut === 'fliegt') for (const [a, r] of [[0, 5], [3, 4], [6, 3]]) punkt(lang + a, 0, r, 4);
  if (l.tut === 'haelt') {
    const s = z.spieler.find((o) => o.id === l.wen);
    if (s) for (const e of [-7, 0, 7]) for (let w = 0; w < Math.PI; w += 0.14) stempel(c, tropfen(2.6, 4).bild, s.x + (l.r.x * e - l.r.y * Math.cos(w) * 13 - l.r.x * Math.sin(w) * 3) * PIXEL, s.y + (l.r.y * e + l.r.x * Math.cos(w) * 13 - l.r.y * Math.sin(w) * 3) * PIXEL);
  }
  ctx.globalAlpha = 0.35; ctx.filter = 'brightness(0)'; lege(ctx, c, 10, 18); ctx.filter = 'none'; ctx.globalAlpha = 1;
  lege(ctx, c);
  if (l.tut === 'haelt') maleRest(ctx, z, l);
}
// Kleiner Balken über dem Gefangenen: So viel hält die Zunge noch aus.
function maleRest(ctx, z, l) {
  const s = z.spieler.find((o) => o.id === l.wen);
  if (!s) return;
  const b = 26, x = Math.round(s.x / PIXEL - b / 2) * PIXEL, y = Math.round(s.y / PIXEL - 24) * PIXEL, k = (u, v, breit, hoch, f) => { ctx.fillStyle = f; ctx.fillRect(x + u * PIXEL, y + v * PIXEL, breit * PIXEL, hoch * PIXEL); };
  k(-1, -1, b + 2, 5, UMRISS); k(0, 0, b, 3, R.pink[1]); k(0, 0, Math.max(1, Math.round(b * Math.max(0, l.leben / l.voll))), 3, R.pink[4]);
}

const parasit = (n) => [
  ...[-6, -3, 0, 3].map((x, i) => kreis(x, Math.sin((n / 4) * TAU + i * 1.3) * 1.3, i === 1 || i === 2 ? 3.7 : 3, F.knochen, i % 2 ? 3 : 4, RUND)),
  ...[-4, -1, 2].map((x, i) => linie(x, -1.6 + Math.sin((n / 4) * TAU + i * 1.3), x, 1.6 + Math.sin((n / 4) * TAU + i * 1.3), 1, 'gruen', 4, FLACH)),
  vieleck([[4, -2.6], [6, -3.2], [10, 0], [6, 3.2], [4, 2.6]], 'gruen', 2), ...beide((s) => kreis(6.4, s * 2, 0.9, 'pink', 4, FLACH)),
];
export function maleParasiten(ctx, z, bildJetzt) {
  for (const g of parasiten(z)) {
    const p = bildJetzt.pos(g), n = Math.floor((z.schritt + g.id * 3) / 5) % 4;
    maleSchein(ctx, p.x, p.y, 13, 'gruen', 0.4);
    maleFigur(ctx, gedreht(`boss3/parasit/${n}`, 28, g.blick, () => parasit(n)), p.x, p.y, 5);
  }
}
export function maleSaeure(ctx, z, bildJetzt) {
  const b = kampf(z);
  if (!b) return;
  for (const k of b.saeure) {
    const p = bildJetzt.pos(k);
    maleSchein(ctx, p.x, p.y, 12, 'gruen', 0.45);
    maleFigur(ctx, bild('saeure', 14, 14, (f) => f.teil(14, [kreis(0, 0, 4.4, 'gruen', 3, RUND), kreis(-1.4, -1.4, 1.5, 'gruen', 5, FLACH)], 0, 0)), p.x, p.y, 4);
  }
  for (const s of z.spieler) {
    if (s.tot || !klebt(z, s)) continue;
    const p = bildJetzt.pos(s);
    ctx.fillStyle = R.gruen[3];
    for (let i = 0; i < 14; i++) ctx.fillRect(p.x + (streu(i, 91) - 0.5) * 46, p.y + (streu(i, 92) - 0.5) * 46, PIXEL * (1 + (i % 2)), PIXEL * (1 + (i % 3 ? 0 : 1)));
  }
}

const klotz = (ctx, x, y, s) => ctx.fillRect(Math.round(x / PIXEL) * PIXEL, Math.round(y / PIXEL) * PIXEL, s * PIXEL, s * PIXEL);
export function maleSpritzer(ctx, z) {
  for (const p of kampf(z)?.spritzer ?? []) {
    const t = (z.schritt - p.ab) / 40, n = p.gross ? 60 : 16, weit = p.gross ? 170 : 46, s0 = Math.round(p.x + p.y);
    for (let i = 0; i < n; i++) {
      const w = streu(i, s0) * TAU, d = weit * streu(i, s0, 2) * Math.sqrt(t), hoch = Math.sin(Math.min(1, t * 1.5) * Math.PI) * 34 * streu(i, s0, 3), gr = 1 + Math.floor(streu(i, s0, 4) * (p.gross ? 4 : 2.4));
      if (streu(i, s0, 5) < (t - 0.6) * 2.5) continue;
      ctx.fillStyle = i % 5 === 0 ? R.fleisch[4] : R.gruen[2 + (i % 3)];
      klotz(ctx, p.x + Math.cos(w) * d, p.y + Math.sin(w) * d * 0.8 - hoch, gr);
    }
  }
}
export function maleStaub(ctx, z) {
  for (const p of kampf(z)?.staub ?? []) {
    const t = (z.schritt - p.ab) / 50, s0 = Math.round(p.x * 3 + p.y);
    ctx.globalAlpha = 1 - t;
    for (let i = 0; i < p.radius * 0.7; i++) {
      const w = streu(i, s0) * TAU, d = p.radius * (0.7 + streu(i, s0, 4) * 0.45 + Math.sqrt(t) * 0.5);
      ctx.fillStyle = R.schleim[3 + Math.floor(streu(i, s0, 6) * 3)];
      klotz(ctx, p.x + Math.cos(w) * d, p.y + Math.sin(w) * d * 0.85 - t * 18 * streu(i, s0, 7), 1 + Math.floor(streu(i, s0, 5) * 4));
    }
  }
  ctx.globalAlpha = 1;
}
