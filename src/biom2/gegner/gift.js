// Gift der Gegner: Wolken vom Sporenwerfer und die Spur der Giftschlange. Es trifft nur Spieler, anders als die gelben Sporenpilze.
// z.giftflecken = [{ id, x, y, radius, ab, bis, schaden, art }]   schaden pro Sekunde, art 'wolke' oder 'spur'
// z.sporenkugeln = [{ id, x0, y0, x, y, ab, bis, schaden }]       fliegt von (x0, y0) nach (x, y)
import { kreiseTreffen } from '../../kern/kollision.js';
import { lebende, neueId, verletze } from '../../kern/schaden.js';
import { melde } from '../../kern/systeme.js';
import { REIHEN, raster, streu } from '../../kern/pixel/farben.js';
import { PIXEL, figur, figurAus, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { maleWarnkreis } from '../../kern/pixel/explosion.js';
import { FLACH, RUND, imKreis, kreis } from '../formteile.js';
import { imBild } from './bild.js';

export const WOLKE = 125, SPUR = 24;                  // Radius
export const WOLKE_LIEGT = 180, SPUR_LIEGT = 110, FLUG = 54;         // Schritte
const TAKT = 30, HOCH = 90;

export const legeGift = (z, x, y, art, schaden) => z.giftflecken.push({
  id: neueId(z), x, y, radius: art === 'spur' ? SPUR : WOLKE, ab: z.schritt, bis: z.schritt + (art === 'spur' ? SPUR_LIEGT : WOLKE_LIEGT), schaden, art,
});
export const wirfSporen = (z, g, ziel) => z.sporenkugeln.push({ id: neueId(z), x0: g.x, y0: g.y, x: ziel.x, y: ziel.y, ab: z.schritt, bis: z.schritt + FLUG, schaden: g.schaden });

export function rechneGift(z) {
  for (const k of z.sporenkugeln) {
    if (z.schritt < k.bis) continue;
    legeGift(z, k.x, k.y, 'wolke', k.schaden);
    melde(z, 'geraeusch', { name: 'sporenplatzt', x: k.x, y: k.y });
  }
  if (z.sporenkugeln.length) z.sporenkugeln = z.sporenkugeln.filter((k) => z.schritt < k.bis);
  if (!z.giftflecken.length) return;
  z.giftflecken = z.giftflecken.filter((w) => z.schritt < w.bis);
  if (z.schritt % TAKT) return;
  for (const s of lebende(z.spieler)) {              // liegt mehreres übereinander, zählt nur das stärkste
    const stark = z.giftflecken.filter((w) => kreiseTreffen(w, s)).reduce((a, w) => Math.max(a, w.schaden), 0), vorher = s.schonBis;
    // Das Gift schützt nicht vor anderem Schaden, wie es ein normaler Treffer tut.
    if (stark && verletze(z, s, (stark * TAKT) / 60)) s.schonBis = vorher;
  }
}

const BILDER = 5;
// Violett und pink statt gelb, damit man es nicht mit den Sporenpilzen verwechselt
function wolke(n) {
  const r = Math.round(WOLKE / PIXEL), g = 2 * r + 4, farben = new Array(g * g).fill(null);
  const ballen = Array.from({ length: 20 }, (_, i) => {
    const w = i * 2.4 + Math.sin((n / BILDER) * 2 * Math.PI + i) * 0.16, a = Math.sqrt((i + 0.5) / 20) * r * 0.82;
    return { x: Math.cos(w) * a, y: Math.sin(w) * a, r: r * (0.28 + streu(i, 3) * 0.14) };
  });
  for (let k = 0; k < g * g; k++) {
    const px = k % g, py = Math.floor(k / g), x = px - g / 2, y = py - g / 2;
    let dicht = 0;
    for (const b of ballen) dicht = Math.max(dicht, 1 - Math.hypot(x - b.x, y - b.y) / b.r);
    if (Math.hypot(x, y) > r || dicht * 1.5 < raster(px, py) * 0.9) continue;
    farben[k] = REIHEN[dicht > 0.4 ? 'pink' : 'violett'][dicht > 0.62 ? 4 : 3];
  }
  return { b: g, h: g, farben };
}
const pfuetze = (n) => () => [
  kreis(0, 0, 7, 'violett', 1, FLACH), ...imKreis(5, (c, s, i) => kreis(c * 5, s * 5, 2.4 + ((i + n) % 3) * 0.7, 'violett', 2, FLACH), n),
  kreis(-1, 0, 4.6, 'violett', 3, FLACH), kreis(n % 2 ? 2 : -3, n > 1 ? 2 : -2, 1.6, 'pink', 4, FLACH), kreis(n % 2 ? -3 : 2, 3, 1, 'pink', 5, FLACH),
];

export function maleGiftAmBoden(ctx, z, bild) {
  for (const w of z.giftflecken) {
    if (w.art !== 'spur' || !imBild(w, bild)) continue;
    ctx.globalAlpha = 0.85 * Math.min(1, (w.bis - z.schritt) / 30);
    const n = (w.id + Math.floor(z.schritt / 14)) % 4;
    maleFigur(ctx, figur(`giftspur/${n}`, 22, 22, pfuetze(n)), w.x, w.y);
    ctx.globalAlpha = 1;
  }
  for (const k of z.sporenkugeln) if (imBild(k, bild)) maleWarnkreis(ctx, k.x, k.y, WOLKE);
}

export function maleGiftOben(ctx, z, bild) {
  for (const w of z.giftflecken) {
    if (w.art !== 'wolke' || !imBild(w, bild)) continue;
    const staerke = Math.min(1, (z.schritt - w.ab) / 8, (w.bis - z.schritt) / 35), n = Math.floor((z.schritt + w.id * 7) / 9) % BILDER;
    ctx.globalAlpha = 0.5 * staerke;
    maleFigur(ctx, figurAus(`gegnerwolke/${n}`, () => wolke(n)), w.x, w.y);
    ctx.globalAlpha = 1;
  }
  for (const k of z.sporenkugeln) {
    const t = Math.min(1, (z.schritt - k.ab) / FLUG), x = k.x0 + (k.x - k.x0) * t, y = k.y0 + (k.y - k.y0) * t, hoch = 4 * t * (1 - t) * HOCH;
    if (!imBild({ x, y }, bild)) continue;
    ctx.globalAlpha = 0.4; ctx.fillStyle = '#000'; ctx.fillRect(x - 8, y - 4, 16, 8); ctx.globalAlpha = 1;
    maleSchein(ctx, x, y - hoch, 14, 'pink', 0.5);
    maleFigur(ctx, figur('sporenkugel', 16, 16, () => [kreis(0, 0, 5.5, 'violett', 1), kreis(0, 0, 4.6, 'pink', 3, RUND), ...imKreis(5, (c, s) => kreis(c * 3, s * 3, 0.9, 'violett', 1, FLACH))]), x, y - hoch);
  }
}
