// Sporenpilze stoßen von allein im Takt eine Giftwolke aus. Vorher blähen sie sich eine Sekunde lang auf.
// Zerschießt man sie, kommt keine mehr. ding.takt verschiebt jeden Pilz, damit nicht alle zugleich ausstoßen.
// z.giftwolken = [{ id, x, y, radius, ab, bis }]
import { SICHT_B, SICHT_H } from '../kern/werte.js';
import { kreiseTreffen } from '../kern/kollision.js';
import { lebende, neueId, verletze } from '../kern/schaden.js';
import { melde } from '../kern/systeme.js';
import { REIHEN, raster, streu } from '../kern/pixel/farben.js';
import { PIXEL, figur, figurAus, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { maleWarnkreis } from '../kern/pixel/explosion.js';
import { sporenkappe } from './bilder.js';

export const ZYKLUS = 480, WARNUNG = 60;             // Schritte: alle 8 Sekunden, 1 Sekunde Vorwarnung
export const LIEGT = 240, RADIUS = 120, SCHADEN = 6; // Schaden pro Sekunde
const TAKT = 60, WACH = 1300;                        // nur in der Nähe von Spielern, sonst sterben Gegner am anderen Ende der Map

const phase = (z, d) => (z.schritt + d.takt) % ZYKLUS;
const nah = (z, d) => lebende(z.spieler).some((s) => (s.x - d.x) ** 2 + (s.y - d.y) ** 2 < WACH * WACH);
const pilze = (z) => z.einrichtung.filter((d) => d.art === 'sporenpilz');
// 0 ruhig bis 1 kurz vor dem Ausstoß
export const blaehung = (z, d) => Math.max(0, (phase(z, d) - (ZYKLUS - WARNUNG)) / WARNUNG);

// Das Gift schützt nicht vor anderem Schaden, wie es ein normaler Treffer eine halbe Sekunde lang tut.
function vergifte(z, o, von) {
  const vorher = o.schonBis;
  if (verletze(z, o, SCHADEN, von) && o.team === 'spieler') o.schonBis = vorher;
}

export function rechneSporen(z) {
  for (const d of pilze(z)) {
    if (phase(z, d) !== 0 || !nah(z, d)) continue;
    z.giftwolken.push({ id: neueId(z), x: d.x, y: d.y, radius: RADIUS, ab: z.schritt, bis: z.schritt + LIEGT });
    melde(z, 'geraeusch', { name: 'sporenwolke', x: d.x, y: d.y });
  }
  if (!z.giftwolken.length) return;
  z.giftwolken = z.giftwolken.filter((w) => z.schritt < w.bis);
  if (z.schritt % TAKT) return;                      // in zwei Wolken zugleich zählt nur eine
  for (const o of [...lebende(z.spieler), ...lebende(z.gegner)]) {
    const w = z.giftwolken.find((g) => kreiseTreffen(g, o));
    if (w) vergifte(z, o, w.id);
  }
}

const imBild = (o, bild, um) => o.x > bild.links - um && o.x < bild.links + SICHT_B + um && o.y > bild.oben - um && o.y < bild.oben + SICHT_H + um;

export function maleWarnung(ctx, z, bild) {
  for (const d of pilze(z)) if (blaehung(z, d) > 0 && imBild(d, bild, RADIUS)) maleWarnkreis(ctx, d.x, d.y, RADIUS);
}

// Der aufgeblähte Pilz liegt über dem normalen Bild. Sonst atmet er nur leicht.
export function maleSporenpilze(ctx, z, bild) {
  for (const d of pilze(z)) {
    if (!imBild(d, bild, 60)) continue;
    const auf = Math.round(blaehung(z, d) * 8) / 8;
    maleSchein(ctx, d.x, d.y, 34, 'gelb', 0.15 + 0.1 * Math.sin((z.schritt + d.takt) / 25) + auf * 0.4);
    if (!auf) continue;
    const zittern = auf > 0.5 ? (z.schritt >> 1) % 2 * PIXEL : 0;
    maleFigur(ctx, figur(`sporenpilz/${auf}`, 48, 48, () => sporenkappe(14, auf)), d.x + zittern, d.y, 3);
  }
}

const BILDER = 6;
function wolke(n) {
  const r = Math.round(RADIUS / PIXEL), g = 2 * r + 4, farben = new Array(g * g).fill(null);
  const ballen = Array.from({ length: 16 }, (_, i) => {
    const w = i * 2.4 + Math.sin((n / BILDER) * 2 * Math.PI + i) * 0.12, a = Math.sqrt((i + 0.5) / 16) * r * 0.72;
    return { x: Math.cos(w) * a, y: Math.sin(w) * a, r: r * (0.26 + streu(i, 3) * 0.12) };
  });
  for (let k = 0; k < g * g; k++) {
    const px = k % g, py = Math.floor(k / g), x = px - g / 2, y = py - g / 2;
    let dicht = 0;
    for (const b of ballen) dicht = Math.max(dicht, 1 - Math.hypot(x - b.x, y - b.y) / b.r);
    if (Math.hypot(x, y) > r || dicht * 1.5 < raster(px, py) * 0.9) continue;
    farben[k] = REIHEN[dicht > 0.35 ? 'gelb' : 'gruen'][dicht > 0.62 ? 4 : 3];
  }
  return { b: g, h: g, farben };
}

export function maleWolken(ctx, z, bild) {
  for (const w of z.giftwolken) {
    if (!imBild(w, bild, w.radius)) continue;
    const alter = z.schritt - w.ab, staerke = Math.min(1, alter / 10, (w.bis - z.schritt) / 40), n = Math.floor((z.schritt + w.id * 7) / 9) % BILDER;
    ctx.globalAlpha = 0.42 * staerke;
    maleFigur(ctx, figurAus(`giftwolke/${n}`, () => wolke(n)), w.x, w.y);
    ctx.globalAlpha = 1;
    maleSchein(ctx, w.x, w.y, 52, 'gelb', 0.14 * staerke);
  }
}
