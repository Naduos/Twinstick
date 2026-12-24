// Der Verpilzte: erst ein großer, rostiger Bruder der Spieler-Roboter, dann der Pilz, der ihn aufgesprengt hat.
import { streu } from '../../kern/pixel/farben.js';
import { PIXEL, figur, gedreht, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { ANFANG, ARM, GIFT, RAKETEN, STERBEN, WANDEL } from '../zahlen.js';
import { bossVonHier, drehe, kampf } from '../zustand.js';
import { FLACH, hut, imKreis, kasten, kreis, linie, moos } from './teile.js';

const GROSS = 84, PILZ = 124, ARMBILD = 230;

// Dasselbe Fahrwerk wie bei den Spielern, nur doppelt so groß. lauf: 0 bis 5, bewegt die Ketten
function fahrwerk(lauf) {
  const teile = [];
  for (const s of [-1, 1]) {
    teile.push(kasten(0, s * 17, 46, 13, 'kette', 3, { ecke: 3 }));
    for (let x = -20 + lauf; x < 22; x += 6) teile.push(kasten(x, s * 17, 2.2, 11, 'kette', 5, FLACH));
  }
  return [
    ...teile, kasten(0, 0, 40, 26, 'metall', 1, { ecke: 4, rost: 0.9 }), kasten(17, 0, 4, 15, 'blau', 1, FLACH), kasten(-15, 0, 4, 15, 'metall', 0, FLACH),
    kasten(8, -9, 9, 5, 'gegner', 2, { rost: 0.9 }), ...moos(-14, 15, 5), ...moos(15, -16, 4), ...hut(-18, -14, 4, 'violett'), ...hut(12, 18, 3, 'mint'),
  ];
}
// augen: 0 aus, 1 an, 2 wütend. risse: 0 bis 3, so weit drückt der Pilz schon heraus
function oberkoerper(augen, risse) {
  const licht = [['blau', 0, 0], ['blau', 2, 4], ['pink', 3, 5]][augen], r = risse;
  return [
    ...[-1, 1].flatMap((s) => [                      // Raketenwerfer auf beiden Schultern
      kasten(-1, s * (15 + r), 21, 11, 'metall', 2, { ecke: 2, rost: 0.8 }), kasten(-3, s * (15 + r), 13, 7, 'gegner', 2, { ecke: 1, rost: 0.8 }),
      ...[-2.4, 2.4].map((y) => kreis(8, s * (15 + r) + y, 1.9, 'kette', 0, FLACH)),
    ]),
    kasten(21, 1, 23, 10, 'metall', 2, { ecke: 1, rost: 0.7 }), kasten(31, 1, 5, 12, 'metall', 3, { ecke: 1 }), kasten(33, 1, 3, 5, 'kette', 0, FLACH),
    kreis(0, 0, 13.5, 'metall', 2, { rund: true, rost: 0.8 }), kasten(6, 0, 8, 10, 'metall', 1, { ecke: 2 }),
    kreis(0.5, 0, 6.2, licht[0], licht[1], FLACH), kreis(0.5, 0, 3.6, licht[0], licht[2], FLACH),
    ...moos(-9, -7, 5), ...moos(4, 14, 4), ...hut(-9, 6, 6.5 + r * 1.6, 'violett'), ...hut(-3, 11, 3.6 + r, 'pink'), ...hut(-10, -10, 4 + r * 1.4, 'pink'), ...hut(13, -4, 2.8 + r * 0.6, 'mint'), ...hut(0, -17, 3 + r, 'violett'),
    ...(r ? imKreis(3 + r, (c, s) => [linie(c * 5, s * 5, c * (11 + r), s * (11 + r), 1.6, 'pink', 3 + (r > 1), FLACH), kreis(c * 12, s * 12, 1.4 + r, 'pink', 4, { rund: true })], 0.4) : []),
  ];
}

// Der Pilz: Wurzelbeine, ein Körper aus Geflecht mit Metallresten und darauf der große Hut. t: 0 bis 5, die Beine schreiten
function pilzkoerper(t) {
  const schritt = (i) => Math.sin((t / 6) * 2 * Math.PI + i * 2.1) * 4;
  return [
    ...imKreis(9, (c, s, i) => {                     // Wurzelbeine
      const l = 45 + schritt(i) + (i % 2) * 4, k = 26, q = i % 2 ? 5 : -5;
      return [linie(c * 14, s * 14, c * k - s * q, s * k + c * q, 9, 'violett', 1), linie(c * k - s * q, s * k + c * q, c * l, s * l, 5, 'violett', 1), kreis(c * l, s * l, 3, 'violett', 2)];
    }, 0.3),
    ...[-1, 1].flatMap((s) => [kasten(-6, s * 31, 25, 9, 'kette', 2, { ecke: 2, dreh: s * 0.35 }), kasten(-6, s * 31, 2, 8, 'kette', 4, FLACH), kasten(1, s * 32, 2, 8, 'kette', 4, FLACH)]),
    kreis(0, 0, 30, 'violett', 1), kreis(1, 0, 27, 'rauch', 4, { rost: 0.7 }),
    ...imKreis(20, (c, s) => linie(c * 20, s * 20, c * 28, s * 28, 1, 'rauch', 2, FLACH)),
    kasten(23, -13, 13, 9, 'metall', 2, { ecke: 2, dreh: -0.6, rost: 0.9 }), kasten(20, 17, 12, 8, 'gegner', 2, { ecke: 1, dreh: 0.8, rost: 0.9 }), kasten(-24, 12, 10, 13, 'metall', 2, { ecke: 2, dreh: 0.4, rost: 0.9 }),
    ...hut(-28, -17, 8, 'mint'), ...hut(-19, -27, 5, 'mint'), ...hut(-30, 24, 6, 'pink'),
  ];
}
// Der Hut mit dem Rest des Roboterkopfs. wut: 0 bis 2, so stark glüht er vor einem Angriff
function pilzhut(wut) {
  return [
    kreis(-3, 0, 25, 'violett', 0), kreis(-3, 0, 24, 'violett', 2, { rund: true }),
    ...imKreis(13, (c, s, i) => linie(-3 + c * 17, s * 17, -3 + c * 22, s * 22, 1.5, 'pink', i % 2 ? 2 : 1 + wut, FLACH)),
    ...[[-14, -9, 4.5], [-15, 7, 3.6], [-3, 14, 4.6], [-5, -16, 3.4], [8, -13, 3], [7, 13, 2.6], [-8, 0, 3]].flatMap(([x, y, r]) => [kreis(x, y, r, 'pink', 1), kreis(x, y, r - 1, 'pink', 3 + (wut > 0), { rund: true })]),
    kreis(11, 0, 9.4, 'metall', 1, { rost: 0.8 }), kreis(11, 0, 7.6, 'metall', 2, { rund: true, rost: 0.8 }), kasten(16, 0, 5, 8, 'metall', 1, { ecke: 1 }),
    kreis(11, 0, 3.8, 'pink', 2 + wut, FLACH), kreis(11, 0, 2.1, 'pink', 5, FLACH), linie(4, -6, 9, -3, 1, 'kette', 0, FLACH), linie(8, 7, 10, 3, 1, 'kette', 0, FLACH),
  ];
}
// Der Pilzarm nach rechts: dicke Ranke mit einer Keule aus Hüten und Metall. lang: 0 bis 1
function armteile(lang) {
  const teile = [], bis = 26 + 58 * lang;
  for (let x = 16; x < bis; x += 5) teile.push(kreis(x, Math.sin(x / 9) * 4, 7.5 - x * 0.02, 'violett', x % 2 ? 2 : 1), kreis(x, Math.sin(x / 9) * 4 - 2, 2, 'pink', 2, FLACH));
  const y = Math.sin(bis / 9) * 4;
  return [...teile, kasten(bis - 3, y + 7, 17, 8, 'metall', 2, { ecke: 2, dreh: 0.3, rost: 0.8 }), ...hut(bis + 1, y, 13, 'pink'), ...hut(bis - 6, y - 11, 6, 'violett'),
    ...imKreis(7, (c, s) => ({ form: 'vieleck', punkte: [[bis + 1 + c * 12 - s * 2.6, y + s * 12 + c * 2.6], [bis + 1 + c * 18, y + s * 18], [bis + 1 + c * 12 + s * 2.6, y + s * 12 - c * 2.6]], farbe: 'metall', ton: 4 }))];
}

// Wie maleFigur, nur etwas größer oder kleiner
function maleAls(ctx, f, x, y, gross, hoehe = 0) {
  const b = f.b * PIXEL * gross, vorher = ctx.globalAlpha;
  ctx.imageSmoothingEnabled = false;
  if (hoehe) {
    ctx.globalAlpha = vorher * 0.45;
    ctx.drawImage(f.schatten, x - b / 2 + hoehe * PIXEL * 0.75, y - b / 2 + hoehe * PIXEL, b, b);
    ctx.globalAlpha = vorher;
  }
  ctx.drawImage(f.bild, x - b / 2, y - b / 2, b, b);
}

// Körper und Arm sind so groß, dass 64 fertige Drehungen beim Spielen ruckeln würden. Darum dreht hier der Bildschirm das Bild.
function maleGedreht(ctx, f, v, x, y, gross, hoehe) {
  const b = f.b * PIXEL * gross, h = f.h * PIXEL * gross, vorher = ctx.globalAlpha;
  const eins = (was, dx, dy) => { ctx.save(); ctx.transform(v.x, v.y, -v.y, v.x, x + dx, y + dy); ctx.drawImage(was, -b / 2, -h / 2, b, h); ctx.restore(); };
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = vorher * 0.45;
  eins(f.schatten, hoehe * PIXEL * 0.75, hoehe * PIXEL);
  ctx.globalAlpha = vorher;
  eins(f.bild, 0, 0);
}
const LAENGEN = 6;                                   // so viele Bilder hat der Arm beim Strecken
const koerperbild = (t) => figur(`verpilzter/pilz/${t}`, PILZ, PILZ, () => pilzkoerper(t));
const armbild = (n) => figur(`verpilzter/arm/${n}`, ARMBILD, 64, () => armteile(n / LAENGEN));
// Während der Roboter aufreißt, entsteht pro Bild schon eines von denen, die der Pilz gleich braucht.
const bereiteVor = (n) => { if (n < 6) koerperbild(n); else if (n < 7 + LAENGEN) armbild(n - 6); };

function maleRoboter(ctx, z, b, x, y) {
  const seit = z.schritt - b.seit, liegt = b.zustand === 'wartet' || (b.zustand === 'erwacht' && seit < ANFANG.liegt);
  const flackert = b.zustand === 'erwacht' && !liegt && seit < ANFANG.liegt + 50 && streu(seit >> 2, 3) < 0.5;
  const augen = liegt || flackert ? 0 : ['ramm', 'wandel'].includes(b.zustand) ? 2 : 1;
  const risse = b.zustand === 'wandel' ? Math.min(3, 1 + Math.floor((seit / WANDEL.platzt) * 3)) : 0;
  const lauf = Math.floor(b.weg / PIXEL) % 6, steht = b.zustand === 'erwacht' && !liegt ? Math.min(1, (seit - ANFANG.liegt) / 60) : liegt ? 0 : 1;
  const stoss = b.zustand === 'raketen' && seit % RAKETEN.takt >= 20 && seit % RAKETEN.takt < 40 && seit < RAKETEN.salven * RAKETEN.takt ? 5 : 0;
  maleAls(ctx, gedreht(`verpilzter/fahrwerk/${lauf}`, GROSS, b.koerper, () => fahrwerk(lauf)), x, y, 1, 2 + 2 * steht);
  maleAls(ctx, gedreht(`verpilzter/oben/${augen}/${risse}`, GROSS, b.blick, () => oberkoerper(augen, risse)), x - b.blick.x * stoss, y - b.blick.y * stoss, 0.92 + 0.08 * steht + risse * 0.02, 1 + 3 * steht);
  if (b.zustand === 'wandel') bereiteVor(seit >> 2);
  if (augen) maleSchein(ctx, x, y, 30, augen > 1 ? 'pink' : 'blau', 0.3 + 0.1 * Math.sin(z.schritt / 10));
  if (risse) maleSchein(ctx, x, y, 46, 'pink', 0.15 + risse * 0.15);
  if (b.zustand === 'ramm' && b.bahn) {              // Qualm und Funken hinter den Ketten
    for (let i = 0; i < 12; i++) {
      const t = ((z.schritt + i * 5) % 20) / 20, d = 60 + t * 70, q = (streu(i, z.schritt >> 2) - 0.5) * 100;
      ctx.globalAlpha = 0.7 * (1 - t);
      ctx.fillStyle = i % 3 ? '#454e4e' : '#ff9420';
      const g = PIXEL * (i % 3 ? 3 + Math.round(t * 3) : 1);
      ctx.fillRect(x - b.koerper.x * d - b.koerper.y * q, y - b.koerper.y * d + b.koerper.x * q, g, g);
    }
    ctx.globalAlpha = 1;
  }
}

function malePilz(ctx, z, b, x, y) {
  const seit = z.schritt - b.seit, stirbt = b.zustand === 'stirbt', wuchs = b.zustand === 'wandel' ? Math.min(1, 0.7 + (seit - WANDEL.platzt) / 40) : 1;
  const atmet = 1 + Math.sin(z.schritt / 16) * 0.015, gross = wuchs * (stirbt ? 1 + (seit / STERBEN) * 0.22 : atmet);
  const t = Math.floor(b.weg / 14) % 6, droht = b.zustand === 'faeden' || (b.zustand === 'gift' && seit < GIFT.laden) || b.hieb, wut = stirbt ? 2 : droht ? 1 + ((z.schritt >> 3) % 2) : 0;
  maleGedreht(ctx, koerperbild(t), b.koerper, x, y, gross, 4);
  const { hieb: h } = b;
  if (h) {                                           // holt zur Seite aus und fegt dann durch den Halbkreis
    const rechts = h.nr % 2 ? -1 : 1, seite = { x: -h.r.y * rechts, y: h.r.x * rechts }, n = z.schritt - h.trifft;
    const u = n < 0 ? -1 : Math.min(1, -1 + ((n + 1) / ARM.schlag) * 2), v = { x: h.r.x * Math.sqrt(Math.max(0, 1 - u * u)) + seite.x * u, y: h.r.y * Math.sqrt(Math.max(0, 1 - u * u)) + seite.y * u };
    const lang = Math.round((n < 0 ? 0.35 + 0.65 * Math.min(1, (z.schritt - h.ab) / (ARM.zielen - 10)) : Math.min(1, 1.6 - n / 40)) * LAENGEN), zittert = n < 0 && n > -ARM.fest ? ((z.schritt >> 1) % 2) * PIXEL : 0;
    maleGedreht(ctx, armbild(lang), v, x + zittert, y, 1, 7);
  } else maleGedreht(ctx, armbild(0), drehe(b.blick, { x: -b.blick.y, y: b.blick.x }, 0.6), x, y, gross, 5);
  const beben = stirbt ? (seit % 4 < 2 ? 4 : -4) : 0;
  maleAls(ctx, gedreht(`verpilzter/hut/${wut}`, 64, b.blick, () => pilzhut(wut)), x + beben, y, gross * (wut && !stirbt ? 1.04 : 1), 5);
  maleSchein(ctx, x, y, 62, stirbt ? 'pink' : 'violett', stirbt ? 0.3 + 0.5 * (seit / STERBEN) : 0.22 + wut * 0.12);
}

export function maleBoss(ctx, z, bild) {
  const b = kampf(z), g = b && bossVonHier(z);
  if (!g) return;
  const { x, y } = bild.pos(g), pilz = b.phase === 2, seit = z.schritt - b.seit;
  const male = () => (pilz ? malePilz : maleRoboter)(ctx, z, b, x + (b.zustand === 'wandel' && !pilz && seit > 30 ? (seit % 4 < 2 ? 3 : -3) : 0), y);
  male();
  if (b.getroffenAm !== null && z.schritt - b.getroffenAm < 4 && !['wartet', 'wandel', 'stirbt'].includes(b.zustand)) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18;
    const f = pilz ? gedreht('verpilzter/hut/0', 64, b.blick, () => pilzhut(0)) : gedreht('verpilzter/oben/1/0', GROSS, b.blick, () => oberkoerper(1, 0));
    ctx.drawImage(f.bild, x - (f.b * PIXEL) / 2, y - (f.b * PIXEL) / 2, f.b * PIXEL, f.b * PIXEL);
    ctx.restore();
  }
  if (b.zustand === 'wandel' && pilz) malePlatten(ctx, b, x, y, seit - WANDEL.platzt);
}

// Seine Panzerung fliegt in alle Richtungen davon.
const platte = (i) => () => [kasten(0, 0, 12 + (i % 3) * 4, 9 + (i % 2) * 3, i % 2 ? 'metall' : 'gegner', 2, { ecke: 2, rost: 0.9 }), kasten(0, 0, 4, 3, 'kette', 1, FLACH)];
function malePlatten(ctx, b, x, y, n) {
  const t = n / (WANDEL.dauer - WANDEL.platzt);
  for (let i = 0; i < 14; i++) {
    const w = (i / 14) * 6.28 + streu(i, 41), d = 40 + t * (170 + streu(i, 42) * 170), v = { x: Math.cos(w + t * 9), y: Math.sin(w + t * 9) };
    ctx.globalAlpha = Math.min(1, (1 - t) * 3);
    maleFigur(ctx, gedreht(`verpilzter/platte/${i % 6}`, 30, v, platte(i % 6)), x + Math.cos(w) * d, y + Math.sin(w) * d, 4 + Math.sin(t * Math.PI) * 14);
  }
  ctx.globalAlpha = 1;
}
