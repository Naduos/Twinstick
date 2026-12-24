// Rote Bahn am Boden, der Strahl bis zur Wand und der Schuss an die Decke. Gemalt wird in eine kleine Leinwand in
// Bildpunkten, damit auch schräge Strahlen Pixelgrafik bleiben.
import { SICHT_B, SICHT_H } from '../../kern/werte.js';
import { REIHEN, raster } from '../../kern/pixel/farben.js';
import { PIXEL, leinwand, maleSchein } from '../../kern/pixel/bilder.js';
import { maleExplosion } from '../../kern/pixel/explosion.js';
import { DECKE as OBERKANTE, LINKS, OBEN, RECHTS, UNTEN } from '../hangar.js';
import { DECKE, DROHNENLASER, LASER } from '../zahlen.js';
import { drohnen, kampf } from '../zustand.js';
import { einmal, legeAuf } from './hangarbild.js';

const LANG = 540, SAUM = 6;
// halb: halbe Breite, ab: so weit vor der Mitte des Schützen beginnt der Strahl. Beides in Bildpunkten
const GROSS = { name: 'laser', halb: Math.round(LASER.halb / PIXEL), ab: 48 };
const SCHMAL = { name: 'drohnenlaser', halb: Math.round(DROHNENLASER.halb / PIXEL), ab: 9 };
const hoch = (art) => 2 * (art.halb + SAUM);

function warnung(px, { halb, ab }) {
  for (let y = -halb; y < halb; y++) {
    for (let x = ab; x < LANG; x++) {
      const rand = Math.abs(y + 0.5) > halb - Math.min(1.6, halb * 0.3);
      if (rand ? Math.floor(x / 5) % 3 < 2 : raster(x, y + 99) < 0.32) px(x, y + halb + SAUM, 1, 1, REIHEN.rot[rand ? 4 : 2]);
    }
  }
}
function strahl(px, { halb, ab }, takt) {
  const wellen = 2.8 * Math.min(1, halb / 12);
  for (let y = -halb - SAUM; y < halb + SAUM; y++) {
    for (let x = ab; x < LANG; x++) {
      const u = x + takt * 7, n = ((Math.abs(y + 0.5) + wellen * Math.sin(u * 0.3) * Math.sin(u * 0.11)) * 12) / halb;
      const f = n < 4.5 ? '#ffffff' : n < 7 ? REIHEN.rot[5] : n < 10 ? REIHEN.rot[4] : n < 13 ? REIHEN.rot[3] : raster(x, y + 99) < 0.5 ? REIHEN.rot[2] : null;
      if (f) px(x, y + halb + SAUM, 1, 1, f);
    }
  }
}

let klein = null;
function maleBahn(ctx, streifen, ort, r) {
  klein ??= leinwand(SICHT_B / PIXEL, SICHT_H / PIXEL);
  const c = klein.getContext('2d'), rand = (LINKS / PIXEL);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, klein.width, klein.height);
  c.save();
  c.beginPath(); c.rect(rand, rand, klein.width - 2 * rand, klein.height - 2 * rand); c.clip();
  c.imageSmoothingEnabled = false;
  c.setTransform(r.x, r.y, -r.y, r.x, ort.x / PIXEL, (ort.y - OBEN) / PIXEL);
  c.drawImage(streifen, 0, -streifen.height / 2);
  c.restore();
  legeAuf(ctx, klein, 0, OBEN);
}

// Alle Laser im Raum: die des Bosses und die der Drohnen
function alleLaser(z, bild) {
  const b = kampf(z);
  if (!b) return [];
  return [
    ...b.laser.map((l) => ({ l, ort: b.ort, art: GROSS, werte: LASER })),
    ...drohnen(z).filter((g) => g.laser).map((g) => ({ l: g.laser, ort: bild.pos(g), art: SCHMAL, werte: DROHNENLASER })),
  ];
}

export function maleWarnung(ctx, z, bild) {
  for (const { l, ort, art, werte } of alleLaser(z, bild)) {
    if (z.schritt >= l.feuerAb) continue;
    const fest = z.schritt >= l.feuerAb - werte.fest;
    ctx.globalAlpha = fest && z.schritt % 8 < 4 ? 0.65 : 1;             // steht sie fest, flackert sie
    maleBahn(ctx, einmal(`${art.name}warnung`, LANG, hoch(art), (px) => warnung(px, art)), ort, l.r);
    ctx.globalAlpha = 1;
  }
}

// Wo der Strahl auf die Wand trifft
function einschlag(ort, r) {
  const x = r.x > 0 ? (RECHTS - ort.x) / r.x : r.x < 0 ? (LINKS - ort.x) / r.x : Infinity;
  const y = r.y > 0 ? (UNTEN - ort.y) / r.y : r.y < 0 ? (OBERKANTE - ort.y) / r.y : Infinity, weit = Math.min(x, y) - 6;
  return { x: ort.x + r.x * weit, y: ort.y + r.y * weit };
}

export function maleStrahl(ctx, z, bild) {
  for (const { l, ort, art } of alleLaser(z, bild)) {
    if (z.schritt < l.feuerAb) continue;
    const takt = Math.floor(z.schritt / 3) % 3, ende = einschlag(ort, l.r), vorn = art.ab * PIXEL + 6;
    maleBahn(ctx, einmal(`${art.name}strahl/${takt}`, LANG, hoch(art), (px) => strahl(px, art, takt)), ort, l.r);
    maleSchein(ctx, ort.x + l.r.x * vorn, ort.y + l.r.y * vorn, art === GROSS ? 26 : 9, 'rot', 1);
    maleExplosion(ctx, ende.x, ende.y, art === GROSS ? 70 : 26, 6 + ((z.schritt - l.feuerAb) % 9));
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
