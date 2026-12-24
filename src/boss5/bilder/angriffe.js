// Warnungen am Boden und alles, was der Boss wirft, legt oder wachsen lässt.
import { REIHEN, raster, streu } from '../../kern/pixel/farben.js';
import { PIXEL, figur, figurAus, gedreht, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { maleWarnkreis } from '../../kern/pixel/explosion.js';
import { ARM, FAEDEN, GIFT, MINEN, RAKETEN, RAMM } from '../zahlen.js';
import { HEISS_AB } from '../pilz.js';
import { bossVonHier, kampf } from '../zustand.js';
import { FLACH, hut, imKreis, kasten, kreis } from './teile.js';

const punkt = (ctx, x, y, g = 1) => ctx.fillRect(Math.round(x / PIXEL) * PIXEL, Math.round(y / PIXEL) * PIXEL, PIXEL * g, PIXEL * g);

function maleBahn(ctx, z, b) {
  const { x, y, x2, y2, r, los } = b.bahn, lang = Math.sqrt((x2 - x) ** 2 + (y2 - y) ** 2) + RAMM.halb, fest = z.schritt >= los - RAMM.fest;
  ctx.save();
  ctx.transform(r.x, r.y, -r.y, r.x, x, y);
  ctx.globalAlpha = fest ? 0.3 : 0.16;
  ctx.fillStyle = REIHEN.rot[fest ? 3 : 2];
  ctx.fillRect(0, -RAMM.halb, lang, 2 * RAMM.halb);
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = REIHEN.rot[4];
  for (let d = 0; d < lang; d += 24) for (const s of [-1, 1]) ctx.fillRect(d, s * RAMM.halb - PIXEL / 2, Math.min(15, lang - d), PIXEL * 1.5);
  ctx.globalAlpha = fest ? 0.8 : 0.45;
  for (let d = (z.schritt * 5) % 90; d < lang - 30; d += 90) for (let i = 0; i < 9; i++) for (const s of [-1, 1]) ctx.fillRect(d + 27 - i * 3.4, s * i * 4, PIXEL * 2, PIXEL * 1.6);       // Pfeile in Fahrtrichtung
  ctx.restore();
}

// Halber Warnkreis vor ihm. Er füllt sich von innen, ist er voll, schlägt er zu.
function maleHieb(ctx, z, b, g) {
  const { r, ab, trifft } = b.hieb, t = (z.schritt - ab) / (trifft - ab);
  if (t > 1) return;
  const w = Math.atan2(r.y, r.x);
  ctx.save();
  ctx.beginPath(); ctx.arc(g.x, g.y, ARM.radius + 4, w - Math.PI / 2, w + Math.PI / 2); ctx.closePath(); ctx.clip();
  maleWarnkreis(ctx, g.x, g.y, ARM.radius);
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = REIHEN.rot[3];
  ctx.beginPath(); ctx.arc(g.x, g.y, ARM.radius * t, 0, 7); ctx.fill();
  ctx.restore();
  ctx.fillStyle = REIHEN.rot[4];
  for (let d = -ARM.radius; d < ARM.radius; d += 14) punkt(ctx, g.x - r.y * d, g.y + r.x * d, 2);
}

export function maleWarnungen(ctx, z) {
  const b = kampf(z), g = b && bossVonHier(z);
  if (!g) return;
  for (const p of b.einschlaege) if (z.schritt >= p.ab) maleWarnkreis(ctx, p.x, p.y, RAKETEN.radius);
  for (const m of b.minen) maleWarnkreis(ctx, m.x, m.y, MINEN.radius);
  for (const w of b.wuerfe) maleWarnkreis(ctx, w.x, w.y, GIFT.radius);
  if (b.bahn && z.schritt < b.bahn.los) maleBahn(ctx, z, b);
  if (b.hieb) maleHieb(ctx, z, b, g);
}

const mine = (hell) => () => [
  ...imKreis(6, (c, s) => kasten(c * 7.4, s * 7.4, 3.4, 3.4, 'metall', 3)), kreis(0, 0, 7.4, 'metall', 1, { rost: 0.7 }), kreis(0, 0, 5, 'gegner', 2, { rost: 0.6 }),
  kreis(0, 0, 2.6, 'rot', hell ? 5 : 1, FLACH), kreis(-5, 4, 2.4, 'gruen', 2), ...hut(5, -4, 2.4, 'violett'),
];
export function maleMinen(ctx, z) {
  for (const m of kampf(z)?.minen ?? []) {
    const rest = m.knallt - z.schritt, hell = rest > 45 ? rest % 20 < 10 : rest % 8 < 4;
    maleFigur(ctx, figur(`verpilzter/mine/${hell}`, 24, 24, mine(hell)), m.x, m.y, 1);
    if (hell) maleSchein(ctx, m.x, m.y, 16, 'rot', 0.7);
  }
}

// Weiße und pinke Fäden wachsen in einer Linie über den Boden, dann schießen Stacheln heraus.
const stachel = (n) => () => [
  ...[[-6, 3, 9], [5, 4, 8], [0, -1, 13]].map(([x, y, h]) => ({ form: 'vieleck', punkte: [[x - 3, y + 4], [x + 3, y + 4], [x + (n - 1), y + 4 - h]], farbe: 'pink', ton: 3 })),
  kreis(0, 4, 5, 'violett', 1), kreis(-4, 5, 2, 'pink', 2),
];
export function maleFaeden(ctx, z) {
  for (const f of kampf(z)?.faeden ?? []) {
    const n = z.schritt - f.ab, dx = f.x2 - f.x, dy = f.y2 - f.y, l = Math.sqrt(dx * dx + dy * dy) || 1, rx = dx / l, ry = dy / l, bis = l * Math.min(1, n / FAEDEN.waechst), heiss = n >= HEISS_AB;
    ctx.save();
    ctx.transform(rx, ry, -ry, rx, f.x, f.y);
    ctx.globalAlpha = heiss ? 0.4 : 0.2;
    ctx.fillStyle = REIHEN.rot[3];
    ctx.fillRect(0, -FAEDEN.halb, bis, 2 * FAEDEN.halb);
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = REIHEN.rot[4];
    for (let d = 0; d < bis; d += 20) for (const s of [-1, 1]) ctx.fillRect(d, s * FAEDEN.halb, Math.min(12, bis - d), PIXEL);
    ctx.restore();
    for (let d = 0; d < bis; d += 5) {
      for (let k = 0; k < 3; k++) {
        const q = Math.sin(d / (17 + k * 6) + k * 2 + f.x2) * (6 + k * 5);
        ctx.fillStyle = REIHEN[k === 1 ? 'pink' : 'violett'][k === 2 ? 3 : 4];
        punkt(ctx, f.x + rx * d - ry * q, f.y + ry * d + rx * q);
      }
    }
    if (heiss) for (let d = 70, i = 0; d < l; d += 27, i++) maleFigur(ctx, figur(`verpilzter/stachel/${i % 3}`, 26, 26, stachel(i % 3)), f.x + rx * d - ry * ((i % 2) * 16 - 8), f.y + ry * d + rx * ((i % 2) * 16 - 8), 2);
  }
}

// Die kleinen Giftwolken bleiben liegen: grün mit violetten Schwaden, damit man sie nicht mit denen der Sporenpilze verwechselt.
const BILDER = 6;
function wolke(n) {
  const r = Math.round(GIFT.radius / PIXEL), g = 2 * r + 4, farben = new Array(g * g).fill(null);
  const ballen = Array.from({ length: 15 }, (_, i) => {
    const w = i * 2.4 + Math.sin((n / BILDER) * 2 * Math.PI + i) * 0.16, a = Math.sqrt((i + 0.5) / 15) * r * 0.78;
    return { x: Math.cos(w) * a, y: Math.sin(w) * a, r: r * (0.32 + streu(i, 9) * 0.12) };
  });
  for (let k = 0; k < g * g; k++) {
    const px = k % g, py = Math.floor(k / g), x = px - g / 2, y = py - g / 2, d = Math.hypot(x, y);
    let dicht = 0, wer = 0;
    ballen.forEach((o, i) => { const e = 1 - Math.hypot(x - o.x, y - o.y) / o.r; if (e > dicht) { dicht = e; wer = i; } });
    if (d > r) continue;
    if (d > r - 1.4) farben[k] = REIHEN.gruen[4];
    else if (dicht * 1.7 > raster(px, py) * 0.9) farben[k] = REIHEN[wer % 4 === 1 ? 'violett' : 'gruen'][dicht > 0.5 ? 3 : 2];
  }
  return { b: g, h: g, farben };
}
export function maleWolken(ctx, z) {
  for (const w of kampf(z)?.wolken ?? []) {
    const t = Math.min(1, (z.schritt - w.ab) / 14), n = Math.floor((z.schritt + w.id * 11) / 11) % BILDER;
    ctx.globalAlpha = 0.5 * t;
    maleFigur(ctx, figurAus(`verpilzter/wolke/${n}`, () => wolke(n)), w.x, w.y);
    ctx.globalAlpha = 1;
    maleSchein(ctx, w.x, w.y, 30, 'gruen', 0.16 * t);
  }
}

const klumpen = () => [kreis(0, 0, 7, 'gruen', 2, { rund: true }), kreis(-2, -2, 2.6, 'gruen', 4, FLACH), kreis(3, 2, 2, 'violett', 3, FLACH), kreis(5, -5, 2, 'gruen', 3)];
export function maleWuerfe(ctx, z) {
  for (const w of kampf(z)?.wuerfe ?? []) {
    const t = (z.schritt - w.ab) / GIFT.flug, x = w.vonX + (w.x - w.vonX) * t, y = w.vonY + (w.y - w.vonY) * t, hoch = Math.sin(t * Math.PI) * 110;
    maleSchein(ctx, x, y - hoch, 16, 'gruen', 0.6);
    maleFigur(ctx, figur('verpilzter/klumpen', 20, 20, klumpen), x, y - hoch, 3 + hoch / 8);
  }
}

const rakete = () => [kasten(-1, 0, 15, 6, 'metall', 3, { ecke: 1, rost: 0.5 }), { form: 'vieleck', punkte: [[6, -3], [6, 3], [12, 0]], farbe: 'rot', ton: 3 }, kasten(-7, 0, 3, 11, 'gegner', 2), kreis(1, 1, 2, 'gruen', 2)];
const HOCH = 24, FALL = 22;
export function maleFallende(ctx, z, bild) {
  const b = kampf(z), g = b && bossVonHier(z);
  if (!g) return;
  b.einschlaege.forEach((p, i) => {
    const n = z.schritt - p.ab, rest = p.trifft - z.schritt, o = bild.pos(g);
    const eine = (x, y, v) => { maleSchein(ctx, x - v.x * 26, y - v.y * 26, 14, 'feuer', 0.9); maleFigur(ctx, gedreht('verpilzter/rakete', 30, v, rakete), x, y); };
    if (n >= 0 && n < HOCH) eine(o.x + (i % 2 ? 40 : -40), o.y - 20 - n * n * 1.4, { x: 0, y: -1 });      // steigt aus dem Werfer
    if (rest < FALL) eine(p.x, p.y - rest * 26, { x: 0, y: 1 });
  });
}
