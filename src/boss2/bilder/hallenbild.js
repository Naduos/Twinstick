// Leuchtplatten, Monitore an den Wänden und die Tür zum Aufzug.
import { SICHT_B, SICHT_H } from '../../kern/werte.js';
import { PIXEL, figur, figurAus, gedreht, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { REIHEN, UMRISS, raster, streu, stufe } from '../../kern/pixel/farben.js';
import { ACHTECK, BREITE, HOEHE, PLATTE, PLATTEN, SCHRAEG, WAND, plattenmitte } from '../halle.js';
import { trifftPlatte, zustandVon } from '../muster.js';
import { stoert } from './stoerbotbild.js';

const G = PLATTE / PIXEL;                             // 30 Bildpunkte
const STUFEN = 15;                                    // so fein wächst das Rot

// Ruhige Platte: dunkles Glas, am Rand leuchtet eine dünne Linie.
function ruhig(reihe, art, an) {
  return figurAus(`sendeplatte/${reihe}/${art}/${an}`, () => {
    const farben = [];
    for (let n = 0; n < G * G; n++) {
      const x = n % G, y = Math.floor(n / G), rand = Math.min(x, y, G - 1 - x, G - 1 - y), z = raster(x, y) - 0.5;
      if (rand === 0) { farben.push(UMRISS); continue; }
      if (rand === 1) { farben.push(REIHEN[reihe][an ? 2 : 1]); continue; }
      let ton = 0.55 + (streu(art, 1) - 0.5) * 0.5 + (x + y < 22 ? 0.35 : 0);         // Spiegelung oben links
      if (an) ton += Math.max(0, 0.9 - rand * 0.16);                                  // Licht vom Rand
      if (rand === 5 && (Math.min(x, G - 1 - x) < 8 && Math.min(y, G - 1 - y) < 8)) ton += 0.8;
      if (streu(x + art * 40, y, 3) > 0.985) ton += 1.2;
      farben.push(REIHEN[reihe][stufe(ton + z * 0.7)]);
    }
    return { b: G, h: G, farben };
  });
}

// Warnung: Das Rot wächst von der Mitte nach außen. Ist die Platte voll, macht sie Schaden.
function warnung(n) {
  return figurAus(`sendeplatte/warnung/${n}`, () => {
    const farben = [], weit = (n / STUFEN) * (G / 2 - 1);
    for (let k = 0; k < G * G; k++) {
      const x = k % G, y = Math.floor(k / G), d = Math.max(Math.abs(x + 0.5 - G / 2), Math.abs(y + 0.5 - G / 2)), rand = Math.min(x, y, G - 1 - x, G - 1 - y);
      if (rand === 0) farben.push(null);
      else if (rand === 1) farben.push(REIHEN.rot[4]);
      else if (d > weit) farben.push(raster(x, y) < 0.25 ? REIHEN.rot[1] : null);
      else farben.push(REIHEN.rot[d > weit - 1 ? 4 : raster(x, y) < 0.45 ? 3 : 2]);
    }
    return { b: G, h: G, farben };
  });
}

const heiss = (n) => figurAus(`sendeplatte/heiss/${n}`, () => {
  const farben = [];
  for (let k = 0; k < G * G; k++) {
    const x = k % G, y = Math.floor(k / G), rand = Math.min(x, y, G - 1 - x, G - 1 - y);
    if (rand === 0) farben.push(REIHEN.rot[3]);
    else farben.push(REIHEN.rot[stufe(3.4 + rand * 0.11 + raster(x, y) * 0.9 + (streu(x, y, n) > 0.93 ? 1 : 0))]);
  }
  return { b: G, h: G, farben };
});

const beschneide = (ctx) => { ctx.beginPath(); ACHTECK.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.clip(); };

export function malePlatten(ctx, z, bild) {
  const b = z.zentrale;
  if (!b) return;
  beschneide(ctx);
  const reihe = stoert(z) ? 'violett' : 'blau', wellen = b.wellen.map((w) => ({ w, ...zustandVon(w, z.schritt) }));
  for (const { i, j } of PLATTEN) {
    const m = plattenmitte(i, j);
    if (Math.abs(m.x - bild.links - SICHT_B / 2) > SICHT_B / 2 + PLATTE || Math.abs(m.y - bild.oben - SICHT_H / 2) > SICHT_H / 2 + PLATTE) continue;
    maleFigur(ctx, ruhig(reihe, Math.floor(streu(i, j, 2) * 4), b.ab !== null && b.totAm === null), m.x, m.y);
    let warnt = -1, gluht = 0, brennt = false;
    for (const w of wellen) {
      if (w.was === 'warten' || w.was === 'vorbei' || !trifftPlatte(w.w, i, j)) continue;
      if (w.was === 'warnung') warnt = Math.max(warnt, w.teil);
      else if (w.was === 'heiss') brennt = true;
      else gluht = Math.max(gluht, 1 - w.teil);
    }
    if (warnt >= 0) maleFigur(ctx, warnung(Math.floor(warnt * STUFEN) + 1), m.x, m.y);
    if (brennt || (gluht && warnt < 0)) {
      ctx.globalAlpha = brennt ? 1 : gluht * 0.7;
      maleFigur(ctx, heiss(Math.floor(z.schritt / 4) % 3), m.x, m.y);
      ctx.globalAlpha = 1;
    }
  }
}

// --- Monitore ----------------------------------------------------------------------------------------------------
const MB = 52, MH = 22;
// Plätze an den vier geraden Wänden: hoch = true steht der Monitor senkrecht
const MONITORE = [
  ...[-300, 0, 300].map((d) => ({ x: BREITE / 2 + d, y: WAND + 6 })),
  ...[-300, 300].map((d) => ({ x: BREITE / 2 + d, y: HOEHE - WAND - 6 })),
  { x: WAND + 6, y: HOEHE / 2, hoch: true }, { x: BREITE - WAND - 6, y: HOEHE / 2, hoch: true },
];
const D = WAND + SCHRAEG / 2 - 8;
const TAFELN = [[D, D, 1, 1], [BREITE - D, D, -1, 1], [D, HOEHE - D, 1, -1], [BREITE - D, HOEHE - D, -1, -1]];

// Was auf dem Bildschirm steht. zustand: aus, an, stoerung
function inhalt(zustand, takt, x, y) {
  const mx = x - (MB - 1) / 2, my = y - (MH - 1) / 2;
  if (zustand === 'aus') return Math.abs(my) < 0.6 && Math.abs(mx) < 2 ? REIHEN.blau[2] : REIHEN.blau[0];
  if (zustand === 'an') {                             // Messkurve
    const u = x + takt * 3, kurve = Math.sin(u * 0.42) * 3 + Math.sin(u * 0.17 + 1) * 3.5;
    if (Math.abs(my - kurve) < 1) return REIHEN.blau[4];
    return x % 8 === 0 || y % 6 === 0 ? REIHEN.blau[2] : REIHEN.blau[1];
  }
  // Im Rauschen erscheint der Störbot: Antenne, Kopf und zwei Augen
  const kopf = Math.hypot(mx, (my - 3) * 1.1) < 6, antenne = Math.abs(mx) < 1 && my < -2 && my > -7, spitze = Math.hypot(mx, my + 7) < 2;
  const auge = Math.abs(Math.abs(mx) - 2.5) < 1.1 && Math.abs(my - 2) < 1.2;
  if (auge) return REIHEN.violett[0];
  if (kopf || antenne || spitze) return REIHEN.violett[spitze || streu(x, y, takt) > 0.85 ? 5 : 4];
  const zeile = streu(takt, y, 5) > 0.82 ? 1 : 0;
  return REIHEN.violett[stufe(streu(x, y, takt + 20) * 3.4 + zeile)];
}

function monitor(zustand, takt, hoch) {
  return figurAus(`sendemonitor/${zustand}/${takt}/${hoch}`, () => {
    const b = MB + 6, h = MH + 6, farben = [];
    for (let py = 0; py < (hoch ? b : h); py++) {
      for (let px = 0; px < (hoch ? h : b); px++) {
        const x = hoch ? py : px, y = hoch ? h - 1 - px : py, rand = Math.min(x, y, b - 1 - x, h - 1 - y);
        farben.push(rand === 0 ? UMRISS : rand < 3 ? REIHEN.metall[rand === 1 ? 3 : 1] : inhalt(zustand, takt, x - 3, y - 3));
      }
    }
    return hoch ? { b: h, h: b, farben } : { b, h, farben };
  });
}

export function maleMonitore(ctx, z) {
  const b = z.zentrale;
  if (!b) return;
  const lila = stoert(z), zustand = b.ab === null || b.totAm !== null ? 'aus' : lila ? 'stoerung' : 'an';
  const takt = zustand === 'aus' ? 0 : Math.floor(z.schritt / (lila ? 4 : 6)) % (lila ? 5 : 12), reihe = lila ? 'violett' : 'blau';
  for (const m of MONITORE) {
    if (zustand !== 'aus') maleSchein(ctx, m.x, m.y, 46, reihe, 0.5);
    maleFigur(ctx, monitor(zustand, takt, !!m.hoch), m.x, m.y, 2);
  }
  // Schräge Lampentafeln in den vier Ecken
  TAFELN.forEach(([x, y, vx, vy], n) => {
    const hell = zustand === 'aus' ? 1 : lila && streu(n, Math.floor(z.schritt / 5)) < 0.4 ? 2 : 4;
    if (zustand !== 'aus') maleSchein(ctx, x, y, 40, reihe, 0.45);
    maleFigur(ctx, gedreht(`sendetafel/${reihe}/${hell}`, 72, { x: vx, y: vy }, () => [
      { form: 'kasten', x: 0, y: 0, b: 11, h: 56, ecke: 2, farbe: 'metall', ton: 1 },
      ...[-21, -7, 7, 21].map((v) => ({ form: 'kasten', x: 1, y: v, b: 5, h: 10, farbe: reihe, ton: hell, flach: true })),
    ]), x, y, 2);
  });
}

// --- Tür zum Aufzug, geht hinter den Spielern zu --------------------------------------------------------------------
const TUER_ZU = 16;

export function maleTuer(ctx, z) {
  const b = z.zentrale, t = z.welt.aufzuege?.find((a) => a.zweck === 'start')?.tuer;
  if (!b || !t || b.ab === null) return;
  const zu = Math.min(1, (z.schritt - b.ab) / TUER_ZU), halb = t.b / 2, weg = (1 - zu) * halb;
  const fluegel = figur('sendetuer', halb / PIXEL + 1, t.h / PIXEL + 1, () => [
    { form: 'kasten', b: halb / PIXEL, h: t.h / PIXEL, farbe: 'metall', ton: 2, rost: 0.2 },
    { form: 'kasten', b: halb / PIXEL - 5, h: 5, farbe: 'rot', ton: 2, flach: true },
    { form: 'kasten', b: halb / PIXEL - 9, h: 1.4, farbe: 'rot', ton: 4, flach: true },
  ]);
  ctx.beginPath(); ctx.rect(t.x, t.y, t.b, t.h); ctx.clip();
  for (const s of [-1, 1]) maleFigur(ctx, fluegel, t.x + halb + s * (halb / 2 + weg), t.y + t.h / 2);
}

