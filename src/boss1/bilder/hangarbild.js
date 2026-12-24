// Der Hangar: Landemarkierung, Warnstreifen, Rolltore, Aufzugtür und das Loch in der oberen Wand.
import { BASIS, biomVon } from '../../kern/biome.js';
import { naechsteStation } from '../../kern/run.js';
import { SICHT_B, SICHT_H } from '../../kern/werte.js';
import { REIHEN, UMRISS, raster, streu } from '../../kern/pixel/farben.js';
import { PIXEL, figur, leinwand, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { bodenstueck, lampenVon } from '../../kern/pixel/boden.js';
import { LOCH, MITTE, OBEN, TORE, WAND } from '../hangar.js';
import { kampf } from '../zustand.js';

const B = SICHT_B / PIXEL, H = SICHT_H / PIXEL, D = WAND / PIXEL;      // in Bildpunkten: 480, 270, 15

// Malt einmal in eine kleine Leinwand und behält sie.
const fertig = new Map();
export function einmal(name, b, h, male) {
  let c = fertig.get(name);
  if (!c) {
    c = leinwand(b, h);
    const ctx = c.getContext('2d');
    male((x, y, breit, hoch, farbe) => { ctx.fillStyle = farbe; ctx.fillRect(Math.round(x), Math.round(y), breit, hoch); });
    fertig.set(name, c);
  }
  return c;
}
export function legeAuf(ctx, c, x, y) {
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, x, y, c.width * PIXEL, c.height * PIXEL);
}

function markierung(px) {
  const gelb = REIHEN.gelb, punkt = (x, y, f, s = 1) => { if (streu(x, y, s) > 0.24) px(x, y, 1, 1, f); };       // abgenutzt
  for (let y = D; y < H - D; y++) {
    for (let x = D; x < B - D; x++) {
      const u = x - B / 2 + 0.5, v = y - H / 2 + 0.5, d = Math.hypot(u, v);
      if (Math.abs(d - 74) < 2 || Math.abs(d - 66) < 0.7) punkt(x, y, gelb[2]);
      if ((Math.abs(Math.abs(u) - 19) < 4.5 && Math.abs(v) < 32) || (Math.abs(v) < 4.5 && Math.abs(u) < 19)) punkt(x, y, gelb[2], 2);
      if (Math.abs(v) < 1 && d > 82 && (x >> 3) % 2) punkt(x, y, gelb[1]);
      const ex = Math.min(x - D, B - D - 1 - x), ey = Math.min(y - D, H - D - 1 - y);
      if ((ex >= 14 && ex < 17 && ey >= 14 && ey < 44) || (ey >= 14 && ey < 17 && ex >= 14 && ex < 44)) punkt(x, y, REIHEN.metall[3], 3);
      if (ex < 7 && Math.abs(v) < 42) punkt(x, y, ((x + y) >> 2) % 2 ? gelb[3] : REIHEN.wand[1], 4);
    }
  }
}

function maleTor(ctx, { x, y }) {
  maleFigur(ctx, figur('hangartor', 13, 90, () => [
    { form: 'kasten', b: 11, h: 86, farbe: 'metall', ton: 1 },
    ...Array.from({ length: 16 }, (_, i) => ({ form: 'kasten', y: -37.5 + i * 5, b: 11, h: 4, farbe: 'metall', ton: 2 })),
    ...[-42, 42].map((v) => ({ form: 'kasten', y: v, b: 11, h: 3, farbe: 'gelb', ton: 3 })),
  ]), x, y);
}

// Der Kern malt die Öffnung von Anfang an als Boden. Bis zum großen Knall liegt darüber ein Stück heile Wand.
const STUECK = 96, STUECK_X = 192;
let heil = null;
function maleHeileWand(ctx, z) {
  if (heil?.waende !== z.welt.aufzuege) {
    const welt = { ...z.welt, waende: [...z.welt.waende.filter((w) => !w.ecken), LOCH, LOCH.tuer] };
    const farben = bodenstueck(welt, lampenVon(welt), STUECK_X, 0, STUECK), c = leinwand(STUECK, STUECK), cx = c.getContext('2d');
    farben.forEach((f, n) => { cx.fillStyle = f; cx.fillRect(n % STUECK, Math.floor(n / STUECK), 1, 1); });
    heil = { waende: z.welt.aufzuege, c };
  }
  legeAuf(ctx, heil.c, STUECK_X * PIXEL, 0);
}

export function maleHangar(ctx, z) {
  const b = kampf(z);
  if (!b) return;
  if (b.zustand === 'tot') maleLoch(ctx, z); else maleHeileWand(ctx, z);
  legeAuf(ctx, einmal('markierung', B, H, markierung), 0, OBEN);
  for (const t of TORE) maleTor(ctx, t);
}

// Loch mit ausgefranstem, glühendem Rand, davor Schutt und Ruß. Dahinter sieht man das nächste Biom, wenn es einen
// ausblick(px, breite, hoehe) hat, sonst einen dunklen Gang. px(x, y, b, h, farbe) malt ein Rechteck in Bildpunkten.
const AUSBLICK = { b: 68, h: (OBEN + WAND) / PIXEL };
export function rechneAusblick(ausblick) {
  const { b, h } = AUSBLICK, farben = new Array(b * h).fill(null);
  ausblick((x, y, breit, hoch, farbe) => {
    const x0 = Math.round(x), y0 = Math.round(y);
    for (let j = Math.max(0, y0); j < Math.min(h, y0 + hoch); j++) for (let i = Math.max(0, x0); i < Math.min(b, x0 + breit); i++) farben[j * b + i] = farbe;
  }, b, h);
  return farben;
}

// Name des Bioms, das man durch das Loch sieht, oder null für den dunklen Gang
export function dahinter(z) {
  const biom = naechsteStation(z)?.biom;
  return biom && biom !== BASIS && biomVon(biom).ausblick ? biom : null;
}

const LB = 160, LH = 160;
function loch(px, draussen) {
  const m = LB / 2, wand = (OBEN + WAND) / PIXEL;           // bis hier reicht die Wand
  for (let y = 0; y < wand + 3; y++) {
    for (let x = -40; x < 40; x++) {
      const rand = 28 + Math.floor(streu(Math.floor(y / 3) + (x < 0 ? 100 : 0), 9) * 6), tief = y / wand;
      if (Math.abs(x) > rand) continue;
      const vorn = y > wand - 18;
      if (vorn && Math.abs(x) > rand - 3) { const s = streu(x, y, 2); px(m + x, y, 1, 1, REIHEN.feuer[s > 0.7 ? 3 : s > 0.35 ? 2 : 1]); continue; }
      if (Math.abs(x) > rand - 2) { px(m + x, y, 1, 1, REIHEN.wand[4]); continue; }
      const farbe = draussen?.[y * AUSBLICK.b + x + AUSBLICK.b / 2];
      if (farbe) { px(m + x, y, 1, 1, farbe); continue; }
      px(m + x, y, 1, 1, raster(x + 99, y) < tief * tief * 0.9 ? REIHEN.boden[2] : raster(x + 99, y) < tief * 1.4 ? REIHEN.boden[0] : UMRISS);
    }
  }
  for (let y = wand; y < wand + 58; y++) {
    for (let x = -70; x < 70; x++) {
      const d = Math.hypot(x, (y - wand) * 1.3) / 70;
      if (d < 1 && raster(x + 99, y) > 0.35 + d * 0.7) px(m + x, y, 1, 1, REIHEN.boden[0]);
    }
  }
  for (let i = 0; i < 46; i++) {
    const x = m + (streu(i, 1) - 0.5) * 120, y = wand + 2 + streu(i, 2) ** 2 * 46, s = 2 + Math.floor(streu(i, 3) * 6), rost = i % 3 === 0;
    px(x - 1, y - 1, s + 2, s + 1, UMRISS);
    px(x, y, s, s - 1, REIHEN[rost ? 'gegner' : 'wand'][rost ? 3 : 4]);
    px(x, y, s, 1, REIHEN[rost ? 'gegner' : 'wand'][rost ? 4 : 5]);
  }
}
function maleLoch(ctx, z) {
  const biom = dahinter(z);
  legeAuf(ctx, einmal(`loch/${biom}`, LB, LH, (px) => loch(px, biom && rechneAusblick(biomVon(biom).ausblick))), MITTE.x - (LB / 2) * PIXEL, 0);
  for (const s of [-1, 1]) maleSchein(ctx, MITTE.x + s * 80, OBEN + 32, 16, 'feuer', 0.6);
}

// Aufzugtür: geht hinter den Spielern zu
const TUER_ZU = 16;
export function maleTuer(ctx, z) {
  const b = kampf(z), t = z.welt.aufzuege?.find((a) => a.zweck === 'start')?.tuer;
  if (!b || !t || b.ab === null) return;
  const zu = Math.min(1, (z.schritt - b.ab) / TUER_ZU), halb = t.b / 2, weg = (1 - zu) * halb;
  const fluegel = figur('hangartuer', halb / PIXEL + 1, t.h / PIXEL + 1, () => [
    { form: 'kasten', b: halb / PIXEL, h: t.h / PIXEL, farbe: 'metall', ton: 2, rost: 0.2 },
    { form: 'kasten', b: 7, h: 3, farbe: 'gelb', ton: 3, flach: true },
  ]);
  ctx.beginPath(); ctx.rect(t.x, t.y, t.b, t.h); ctx.clip();
  for (const s of [-1, 1]) maleFigur(ctx, fluegel, t.x + halb + s * (halb / 2 + weg), t.y + t.h / 2);
}
