// Der Kerkermeister: am Boden, im Sprung und beim letzten Sprung an die Wand.
import { REIHEN, UMRISS, raster, streu } from '../../kern/pixel/farben.js';
import { PIXEL, gedreht, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { AN_DER_WAND, KOMMT, STERBEN } from '../kampf.js';
import { UNSICHTBAR_AB, absprung, sprungdauer } from '../sprung.js';
import { DECKE, LASER, SPRUNG } from '../zahlen.js';
import { kampf } from '../zustand.js';
import { maleDrohne } from './drohnenbild.js';
import { einmal, legeAuf } from './hangarbild.js';

const GROSS = 112;

// Rumpf mit den vier Sprungbeinen, schaut nach rechts
function rumpfteile(wut, aus) {
  const t = [], dazu = (x, y, b, h, farbe, ton, mehr) => t.push({ form: 'kasten', x, y, b, h, farbe, ton, ...mehr });
  for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const x = sx * 27 - 2, y = sy * 31;
    t.push({ form: 'linie', x: sx * 10 - 2, y: sy * 13, x2: x, y2: y, dick: 9, farbe: 'metall', ton: 1 });
    t.push({ form: 'linie', x: sx * 13 - 2, y: sy * 16, x2: sx * 23 - 2, y2: sy * 27, dick: 3, farbe: 'metall', ton: 4 });
    dazu(x, y, 17, 13, 'metall', 2, { ecke: 4, rost: 0.5 });
    dazu(x + 2, y, 9, 7, 'gegner', 3, { ecke: 2 });
    dazu(x + 7, y, 2, 9, 'gelb', 3, { flach: true });
  }
  dazu(-3, 0, 42, 42, 'metall', 1, { ecke: 10 });
  dazu(-3, 0, 38, 38, 'gegner', 2, { ecke: 9, rost: 0.5 });
  for (const s of [1, -1]) {                         // Schulterpanzer mit Lüftern
    dazu(2, s * 19, 27, 14, 'gegner', 3, { ecke: 5, rost: 0.4 });
    dazu(2, s * 19, 17, 5, 'metall', 1, { ecke: 1 });
    for (let i = 0; i < 4; i++) dazu(-4 + i * 4, s * 19, 2, 3, wut ? 'feuer' : 'metall', wut ? 4 : 3, { flach: true });
  }
  dazu(17, 0, 13, 26, 'metall', 2, { ecke: 4, rost: 0.3 });         // Kopf mit Augen
  for (const s of [1, -1]) dazu(21, s * 9.5, 3, 4, 'rot', aus ? 0 : wut ? 5 : 4, { flach: true });
  return t;
}

// Die Laserkanone dreht sich auf dem Rücken um ihren Kern in der Mitte. lad: wie weit sie geladen ist, 0 bis 3
function kanonenteile(lad, wut, aus) {
  const hell = aus ? 0 : [wut ? 3 : 1, 3, 4, 5][lad], t = [], dazu = (x, y, b, h, farbe, ton, mehr) => t.push({ form: 'kasten', x, y, b, h, farbe, ton, ...mehr });
  dazu(-15, 0, 15, 22, 'metall', 2, { ecke: 3, rost: 0.3 });
  for (const y of [-6, 0, 6]) dazu(-16, y, 10, 3, 'rot', Math.max(aus ? 0 : 1, hell - 1), { flach: true });
  t.push({ form: 'kreis', r: 13, farbe: 'metall', ton: 3, rost: 0.3 }, { form: 'kreis', r: 8, farbe: 'metall', ton: 1 });
  t.push({ form: 'kreis', r: 5, farbe: 'rot', ton: hell, rund: !lad });
  dazu(26, 0, 38, 13, 'metall', 2, { ecke: 2, rost: 0.2 });
  dazu(26, 0, 36, 5, 'kette', 1);
  for (let i = 0; i < 5; i++) dazu(12 + i * 7, 0, 3, 9, 'rot', aus ? 0 : lad * 2 > i ? hell : wut ? 2 : 1, { flach: true });
  for (const s of [1, -1]) dazu(26, s * 6, 36, 2, 'metall', 4);
  dazu(44, 0, 7, 17, 'metall', 3, { ecke: 2 });
  dazu(47, 0, 3, 7, lad ? 'rot' : 'kette', lad ? 5 : 0, { flach: true });
  return t;
}
const rumpf = (v, wut, aus = false) => gedreht(`kerkermeister/${wut}/${aus}`, GROSS, v, () => rumpfteile(wut, aus));
const kanone = (v, lad, wut, aus = false) => gedreht(`kerkerkanone/${lad}/${wut}/${aus}`, GROSS, v, () => kanonenteile(lad, wut, aus));

// Ein Bild größer und durchsichtig, für alles, was fällt oder springt. hoch: so weit ist der Schatten entfernt
export function maleInDerLuft(ctx, f, x, y, gross, hoch, sichtbar) {
  const b = f.b * PIXEL, g = b * gross;
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = 0.4 * sichtbar;
  ctx.drawImage(f.schatten, x - b / 2 + hoch * 0.8, y - b / 2 + hoch, b, b);
  ctx.globalAlpha = sichtbar;
  ctx.drawImage(f.bild, x - g / 2, y - g / 2 - hoch * 0.6, g, g);
  ctx.globalAlpha = 1;
}

function umriss(px) {
  const r = SPRUNG.umriss / PIXEL;
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x + 0.5, y + 0.5), w = Math.floor((Math.atan2(y, x) / Math.PI + 1) * 20);
      if (d > r) continue;
      if (d > r - 2) px(r + x, r + y, 1, 1, REIHEN.rot[w % 4 < 3 ? 4 : 1]);
      else if (raster(x + 200, y + 200) < 0.34) px(r + x, r + y, 1, 1, REIHEN.rot[2]);
    }
  }
}
export function maleUmriss(ctx, z) {
  const b = kampf(z);
  if (!b?.nach) return;
  legeAuf(ctx, einmal('umriss', 90, 90, umriss), b.nach.x - SPRUNG.umriss, b.nach.y - SPRUNG.umriss);
  ctx.globalAlpha = 0.5;
  const f = rumpf(b.koerper, false);
  maleFigur(ctx, { ...f, bild: f.schatten }, b.nach.x, b.nach.y);
}

function maleStaub(ctx, x, y, alter) {
  const t = alter / 26;
  if (t >= 1) return;
  ctx.globalAlpha = 1 - t;
  for (let i = 0; i < 60; i++) {
    const w = streu(i, 3) * 6.283, d = SPRUNG.umriss * (0.75 + streu(i, 4) * 0.4 + t * 0.55), s = PIXEL * (1 + Math.floor(streu(i, 5) * 4));
    ctx.fillStyle = REIHEN.rauch[3 + Math.floor(streu(i, 6) * 3)];
    ctx.fillRect(x + Math.cos(w) * d, y + Math.sin(w) * d, s, s);
  }
  ctx.globalAlpha = 1;
}

// Risse im Boden, wo er gelandet ist. Sie verblassen, während er dort steht.
function risse(px) {
  for (let n = 0; n < 11; n++) {
    let w = (n / 11) * 6.283 + streu(n, 8) * 0.4, x = 60 + Math.cos(w) * 16, y = 60 + Math.sin(w) * 16;
    const lang = 26 + streu(n, 9) * 22;
    for (let i = 0; i < lang; i++) {
      if (i % 5 === 0) w += (streu(n, i, 10) - 0.5) * 1.1;
      x += Math.cos(w); y += Math.sin(w);
      px(x + 1, y + 1, 1, 1, REIHEN.boden[4]);
      px(x, y, i < lang * 0.45 ? 2 : 1, i < lang * 0.3 ? 2 : 1, UMRISS);
    }
  }
}
export function maleRisse(ctx, z) {
  const b = kampf(z);
  if (b?.zustand !== 'steht') return;
  ctx.globalAlpha = Math.max(0, Math.min(1, 1.6 - (z.schritt - b.seit) / 170));
  legeAuf(ctx, einmal('risse', 120, 120, risse), b.ort.x - 60 * PIXEL, b.ort.y - 60 * PIXEL);
}

const LADEN = 30;
const ladung = (z, b) => {
  if (b.zustand === 'decke') return Math.min(3, Math.floor((z.schritt - b.seit) / (DECKE.laden / 3)));
  const l = b.laser[0];
  return !l ? 0 : z.schritt >= l.feuerAb || l.nr > 1 ? 3 : Math.min(2, Math.floor((z.schritt - l.ab) / LADEN));
};

// Sein Gewicht: Er geht vor dem Sprung tief in die Knie und federt nach der Landung ein und wieder hoch.
function federung(b, seit) {
  if (b.zustand === 'springt') { const t = Math.min(1, seit / absprung(b)); return 1 - 0.13 * t * (2 - t); }
  if (b.zustand === 'stirbt') return seit < STERBEN.sprung ? 1 - 0.13 * (seit / STERBEN.sprung) : 1;
  if (b.zustand !== 'steht' || seit > 44) return 1;
  return 1 - 0.17 * Math.exp(-seit / 11) * Math.cos(seit / 6.5);
}

// Rückstoß der Kanone in Bildpunkten: Der Schuss drückt sie nach hinten, danach fährt sie langsam wieder vor.
function rueckstoss(z, b) {
  const l = b.laser.find((o) => z.schritt >= o.feuerAb);
  if (b.zustand === 'decke') return z.schritt - b.seit >= DECKE.laden && z.schritt - b.seit < DECKE.aufprall ? 5 : 0;
  if (l) return Math.min(7, 4 + (z.schritt - l.feuerAb)) - (z.schritt % 4 < 2 ? 1 : 0);
  const geladen = b.laser[0];
  return geladen && geladen.nr === 1 ? -2 * Math.min(1, (z.schritt - geladen.ab) / LASER.laden) : 0;
}

function maleTeil(ctx, f, x, y, gross, hoch) {
  const b = f.b * PIXEL * gross;
  ctx.imageSmoothingEnabled = false;
  if (hoch) {
    const vorher = ctx.globalAlpha;
    ctx.globalAlpha = vorher * 0.45;
    ctx.drawImage(f.schatten, x - b / 2 + hoch * PIXEL * 0.75, y - b / 2 + hoch * PIXEL, b, b);
    ctx.globalAlpha = vorher;
  }
  ctx.drawImage(f.bild, x - b / 2, y - b / 2, b, b);
}

function maleAmBoden(ctx, z, b, x, y) {
  const lad = ladung(z, b), aus = b.zustand === 'stirbt', { x: vx, y: vy } = b.blick, seit = z.schritt - b.seit;
  const g = federung(b, seit), stoss = rueckstoss(z, b) * PIXEL;
  const rx = x - vx * Math.max(0, stoss) * 0.3, ry = y - vy * Math.max(0, stoss) * 0.3, kx = x - vx * stoss, ky = y - vy * stoss;
  const unten = rumpf(b.koerper, b.wut, aus), oben = kanone(b.blick, lad, b.wut, aus);
  const beide = (schatten) => { maleTeil(ctx, unten, rx, ry, g, schatten ? 5 * g : 0); maleTeil(ctx, oben, kx, ky, g, schatten ? 3 : 0); };
  beide(true);
  if (b.getroffenAm !== null && z.schritt - b.getroffenAm < 4 && !aus) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.22; beide(false); ctx.restore();
  }
  if (lad) maleSchein(ctx, kx + vx * 125, ky + vy * 125, 8 + lad * 4, 'rot', 0.9);
  if (!b.wut || aus) return;
  maleSchein(ctx, x, y, 46, 'feuer', 0.35 + 0.1 * Math.sin(z.schritt / 9));
  for (const s of [1, -1]) maleSchein(ctx, x + (b.koerper.x * 2 - b.koerper.y * s * 19) * PIXEL, y + (b.koerper.y * 2 + b.koerper.x * s * 19) * PIXEL, 12, 'feuer', 0.7);
}

export function maleBoss(ctx, z) {
  const b = kampf(z);
  if (!b || ['wartet', 'tot', 'kommt'].includes(b.zustand)) return;
  const seit = z.schritt - b.seit, { x, y } = b.ort;
  if (b.zustand === 'steht') maleStaub(ctx, x, y, seit);
  if (b.zustand === 'springt' && seit >= absprung(b)) { maleStaub(ctx, x, y, seit - absprung(b)); return; }
  if (b.zustand === 'stirbt' && seit >= STERBEN.sprung && seit < STERBEN.landung) return;
  const zittern = b.zustand === 'stirbt' ? (seit % 4 < 2 ? 3 : -3) : 0;
  maleAmBoden(ctx, z, b, x + zittern, y);
}

const AUF = UNSICHTBAR_AB, AB = 9;

// Er springt schnell ab, wird größer und verschwindet, die Drohnen mit ihm. Kurz vor der Landung kommt er wieder.
export function maleSprung(ctx, z, bild) {
  const b = kampf(z);
  if (!b) return;
  const seit = z.schritt - b.seit + (z.phase === 'laeuft' && !z.pause ? bild.zeit * 60 - z.schritt : 0), aus = b.zustand === 'stirbt';
  const teile = [rumpf(b.koerper, b.wut, aus), kanone(b.blick, 0, b.wut, aus)];
  const auf = (o, t) => { if (t >= 0 && t < 1) for (const f of teile) maleInDerLuft(ctx, f, o.x, o.y, 0.87 + t * 1.05, t * 90, 1 - t * t); };
  const ab = (o, t) => { if (t >= 0 && t < 1) for (const f of teile) maleInDerLuft(ctx, f, o.x, o.y, 2.2 - t * 1.2, (1 - t) * 130, 0.25 + 0.75 * t); };
  if (b.zustand === 'kommt') ab(b.nach, 1 - (KOMMT - seit) / (AB + 6));
  if (b.zustand === 'stirbt') {
    auf(b.ort, (seit - STERBEN.sprung) / AUF);
    ab(AN_DER_WAND, 1 - (STERBEN.landung - seit) / AB);
  }
  if (b.zustand !== 'springt') return;
  const t = (seit - absprung(b)) / AUF;
  auf(b.ort, t);
  if (t >= 0 && t < 1) {
    const n = z.gegner.filter((g) => g.art === 'wachdrohne' && !g.geht).length;
    for (let i = 0; i < n; i++) {
      const w = (i / n) * 6.283, weit = 180 * (1 + t * 0.4);
      maleDrohne(ctx, { x: b.ort.x + Math.cos(w) * weit, y: b.ort.y + Math.sin(w) * weit }, b.blick, false, { gross: 1 + t * 0.7, hoch: t * 60, sichtbar: 1 - t * t });
    }
  }
  ab(b.nach, 1 - (sprungdauer(b) - seit) / AB);
}
