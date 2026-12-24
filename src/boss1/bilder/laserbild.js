// Rote Bahn am Boden, der Strahl bis zur Wand und der Schuss an die Decke. Gemalt wird in eine kleine Leinwand in
// Bildpunkten, damit auch schräge Strahlen Pixelgrafik bleiben.
import { SICHT_B, SICHT_H } from '../../kern/werte.js';
import { REIHEN, raster } from '../../kern/pixel/farben.js';
import { PIXEL, leinwand, maleSchein } from '../../kern/pixel/bilder.js';
import { maleExplosion } from '../../kern/pixel/explosion.js';
import { DECKE as OBERKANTE, LINKS, OBEN, RECHTS, UNTEN } from '../hangar.js';
import { DECKE, LASER } from '../zahlen.js';
import { kampf } from '../zustand.js';
import { einmal, legeAuf } from './hangarbild.js';

const HALB = Math.round(LASER.halb / PIXEL), AB = 48, LANG = 540, SAUM = 6, HOCH = 2 * (HALB + SAUM);

function warnung(px) {
  for (let y = -HALB; y < HALB; y++) {
    for (let x = AB; x < LANG; x++) {
      const rand = Math.abs(y + 0.5) > HALB - 1.6;
      if (rand ? Math.floor(x / 5) % 3 < 2 : raster(x, y + 99) < 0.32) px(x, y + HALB + SAUM, 1, 1, REIHEN.rot[rand ? 4 : 2]);
    }
  }
}
function strahl(px, takt) {
  for (let y = -HALB - SAUM; y < HALB + SAUM; y++) {
    for (let x = AB; x < LANG; x++) {
      const u = x + takt * 7, n = ((Math.abs(y + 0.5) + 2.8 * Math.sin(u * 0.3) * Math.sin(u * 0.11)) * 12) / HALB;
      const f = n < 4.5 ? '#ffffff' : n < 7 ? REIHEN.rot[5] : n < 10 ? REIHEN.rot[4] : n < 13 ? REIHEN.rot[3] : raster(x, y + 99) < 0.5 ? REIHEN.rot[2] : null;
      if (f) px(x, y + HALB + SAUM, 1, 1, f);
    }
  }
}

let klein = null;
function maleBahn(ctx, streifen, b, r) {
  klein ??= leinwand(SICHT_B / PIXEL, SICHT_H / PIXEL);
  const c = klein.getContext('2d'), rand = (LINKS / PIXEL);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, klein.width, klein.height);
  c.save();
  c.beginPath(); c.rect(rand, rand, klein.width - 2 * rand, klein.height - 2 * rand); c.clip();
  c.imageSmoothingEnabled = false;
  c.setTransform(r.x, r.y, -r.y, r.x, b.ort.x / PIXEL, (b.ort.y - OBEN) / PIXEL);
  c.drawImage(streifen, 0, -HOCH / 2);
  c.restore();
  legeAuf(ctx, klein, 0, OBEN);
}

export function maleWarnung(ctx, z) {
  const b = kampf(z);
  for (const l of b?.laser ?? []) {
    if (z.schritt >= l.feuerAb) continue;
    const fest = z.schritt >= l.feuerAb - LASER.fest;
    ctx.globalAlpha = fest && z.schritt % 8 < 4 ? 0.65 : 1;             // steht sie fest, flackert sie
    maleBahn(ctx, einmal('laserwarnung', LANG, HOCH, warnung), b, l.r);
    ctx.globalAlpha = 1;
  }
}

// Wo der Strahl auf die Wand trifft
function einschlag({ ort }, r) {
  const x = r.x > 0 ? (RECHTS - ort.x) / r.x : r.x < 0 ? (LINKS - ort.x) / r.x : Infinity;
  const y = r.y > 0 ? (UNTEN - ort.y) / r.y : r.y < 0 ? (OBERKANTE - ort.y) / r.y : Infinity, weit = Math.min(x, y) - 6;
  return { x: ort.x + r.x * weit, y: ort.y + r.y * weit };
}

export function maleStrahl(ctx, z) {
  const b = kampf(z);
  for (const l of b?.laser ?? []) {
    if (z.schritt < l.feuerAb) continue;
    const takt = Math.floor(z.schritt / 3) % 3, ende = einschlag(b, l.r);
    maleBahn(ctx, einmal(`laserstrahl/${takt}`, LANG, HOCH, (px) => strahl(px, takt)), b, l.r);
    maleSchein(ctx, b.ort.x + l.r.x * 134, b.ort.y + l.r.y * 134, 26, 'rot', 1);
    maleExplosion(ctx, ende.x, ende.y, 70, 6 + ((z.schritt - l.feuerAb) % 9));
  }
}

const RINGE = [[40, 2], [32, 3], [24, 4], [17, 5], [11, 6]];
function deckenstrahl(px, takt) {
  for (const [rad, ton] of RINGE) {
    for (let y = -rad; y <= rad; y++) {
      for (let x = -rad; x <= rad; x++) {
        const d = Math.hypot(x + 0.5, y + 0.5) / rad;
        if (d < 0.9 + 0.1 * Math.sin(Math.atan2(y, x) * 9 + takt * 2) && (rad < 38 || raster(x + 99, y + 99) > 0.45)) px(41 + x, 41 + y, 1, 1, REIHEN.rot[ton] ?? '#ffffff');
      }
    }
  }
}
export function maleDeckenstrahl(ctx, z) {
  const b = kampf(z), seit = b && z.schritt - b.seit;
  if (b?.zustand !== 'decke' || seit < DECKE.laden || seit >= DECKE.aufprall) return;
  const takt = Math.floor(z.schritt / 3) % 3, x = b.ort.x + b.blick.x * 122, y = b.ort.y + b.blick.y * 122;
  legeAuf(ctx, einmal(`deckenstrahl/${takt}`, 83, 83, (px) => deckenstrahl(px, takt)), x - 41.5 * PIXEL, y - 41.5 * PIXEL);
  maleSchein(ctx, x, y, 80, 'rot', 0.9);
}
