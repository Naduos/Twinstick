// Phase 2, der Pilz: Pilzarm, Pilzfäden und Giftwolken. Aufbau wie in roboter.js.
import { inWand, kreiseTreffen } from '../kern/kollision.js';
import { bebe } from '../kern/kamera.js';
import { lebende, neueId, verletze } from '../kern/schaden.js';
import { melde } from '../kern/systeme.js';
import { zufall } from '../kern/zufall.js';
import { ARM, FAEDEN, GIFT } from './zahlen.js';
import { bisZurWand } from './arena.js';
import { fahre } from './roboter.js';
import { abstand, drehe, naechster, richtung, stosse, zielVon, zurStrecke } from './zustand.js';

// Trifft der Hieb diese Stelle? Der Halbkreis liegt vor ihm, in Richtung r.
export const imHieb = (g, r, p, dazu = 0) => abstand(g, p) < ARM.radius + dazu && (p.x - g.x) * r.x + (p.y - g.y) * r.y > -dazu;

// Erst läuft er heran, dann schlägt er zweimal zu.
export function arm(z, b, g, n) {
  if (!b.hieb) {
    if (n && b.hiebe >= ARM.hiebe) return true;
    if (n === 0) b.hiebe = 0;
    const ziel = naechster(z, g);
    if (!ziel) return true;
    const r = richtung(g, ziel, b.blick);
    if (b.hiebe === 0 && n < ARM.laufen && abstand(g, ziel) > ARM.nah) {
      b.blick = drehe(b.blick, r, 0.12);
      fahre(z, b, g, r, ARM.tempo);
      return false;
    }
    b.hieb = { r, nr: b.hiebe, ab: z.schritt, trifft: z.schritt + ARM.zielen };
    melde(z, 'geraeusch', { name: 'verpilzterHolt', x: g.x, y: g.y });
    return false;
  }
  const { hieb: h } = b, ziel = naechster(z, g);
  if (ziel && z.schritt <= h.trifft - ARM.fest) h.r = drehe(h.r, richtung(g, ziel, h.r), 0.15);
  b.blick = drehe(b.blick, h.r, 0.25);
  if (z.schritt === h.trifft) {
    bebe(z, 9, 18);
    melde(z, 'geraeusch', { name: 'verpilzterHieb', x: g.x, y: g.y });
    for (const s of lebende(z.spieler)) {
      if (!imHieb(g, h.r, s, s.radius * 0.5)) continue;
      verletze(z, s, ARM.schaden, b.id);
      stosse(z, b, s, richtung(g, s));
    }
  }
  if (z.schritt >= h.trifft + ARM.schlag + ARM.pause) { b.hieb = null; b.hiebe++; }
  return false;
}

// Um 15, 30 und 45 Grad gedreht, als feste Zahlen statt mit sin und cos. Zwischen zwei Fäden liegen also 30 Grad.
const WINKEL = [[1, 0], [0.9659, 0.2588], [0.866, 0.5], [0.7071, 0.7071]];
const ZU_ENG = 0.88;                                 // Kosinus von 28 Grad
const gedreht = (r, w) => { const [c, s] = WINKEL[Math.abs(w)], v = w < 0 ? -s : s; return { x: r.x * c - r.y * v, y: r.x * v + r.y * c }; };

// Drei Wellen. Die erste und dritte zielen auf die Spieler, die zweite links und rechts daran vorbei.
export function faeden(z, b, g, n) {
  const ziel = zielVon(z, b);
  if (ziel) b.blick = drehe(b.blick, richtung(g, ziel, b.blick), 0.08);
  const welle = Math.floor(n / FAEDEN.takt);
  if (n % FAEDEN.takt === 0 && welle < FAEDEN.wellen) {
    // Zu zweit kämen sich die Fäden beider Spieler zu nahe. Dann fällt einer weg, nur die gezielten kommen immer.
    const hin = lebende(z.spieler).map((s) => richtung(g, s)), linien = welle % 2 ? [] : [...hin];
    for (const w of welle % 2 ? [-1, 1, -3, 3] : [-2, 2]) {
      for (const r of hin.map((h) => gedreht(h, w))) if (linien.every((l) => l.x * r.x + l.y * r.y < ZU_ENG)) linien.push(r);
    }
    for (const r of linien) {
      const p = bisZurWand(z, g, r, 8);
      b.faeden.push({ x: g.x, y: g.y, x2: p.x, y2: p.y, ab: z.schritt });
    }
    melde(z, 'geraeusch', { name: 'verpilzterFaeden', x: g.x, y: g.y });
  }
  return n >= (FAEDEN.wellen - 1) * FAEDEN.takt + FAEDEN.ende;
}
export const HEISS_AB = FAEDEN.waechst + FAEDEN.wartet;
export function rechneFaeden(z, b) {
  const heiss = b.faeden.filter((f) => z.schritt >= f.ab + HEISS_AB);
  if (heiss.some((f) => z.schritt === f.ab + HEISS_AB)) { bebe(z, 5, 10); melde(z, 'geraeusch', { name: 'verpilzterStacheln', x: heiss[0].x2, y: heiss[0].y2 }); }
  for (const s of lebende(z.spieler)) if (heiss.some((f) => zurStrecke(s, f) < FAEDEN.halb + s.radius * 0.5)) verletze(z, s, FAEDEN.schaden, b.id);
  b.faeden = b.faeden.filter((f) => z.schritt < f.ab + HEISS_AB + FAEDEN.heiss);
}

// Eine freie Stelle in der Nähe des Spielers, die keine andere Wolke berührt, oder null
function stelleFuerGift(z, b, ziel) {
  const belegt = [...b.wolken, ...b.wuerfe];
  for (let v = 0; v < 80; v++) {
    const weit = 90 + v * 8, p = { x: ziel.x + (zufall(z.zufall) - 0.5) * 2 * weit, y: ziel.y + (zufall(z.zufall) - 0.5) * 2 * weit };
    if (!inWand(z, p.x, p.y, GIFT.radius * 0.7) && p.x > 0 && p.y > 0 && p.x < 1280 && p.y < 720 && belegt.every((w) => abstand(w, p) >= GIFT.abstand)) return p;
  }
  return null;
}
export const giftVoll = (b) => b.wolken.length + b.wuerfe.length >= GIFT.hoechstens;
export function gift(z, b, g, n) {
  const ziel = zielVon(z, b);
  if (ziel) b.blick = drehe(b.blick, richtung(g, ziel, b.blick), 0.1);
  if (n === GIFT.laden) {
    for (let i = 0; i < (z.spieler.length > 1 ? GIFT.zuZweit : GIFT.allein) && !giftVoll(b); i++) {
      const wen = zielVon(z, b, i), p = wen && stelleFuerGift(z, b, wen);
      if (p) b.wuerfe.push({ ...p, vonX: g.x, vonY: g.y, ab: z.schritt, landet: z.schritt + GIFT.flug });
    }
    melde(z, 'geraeusch', { name: 'verpilzterSpuckt', x: g.x, y: g.y });
  }
  return n >= GIFT.laden + GIFT.ende;
}
export function rechneGift(z, b) {
  for (const w of b.wuerfe) {
    if (z.schritt < w.landet) continue;
    b.wolken.push({ id: neueId(z), x: w.x, y: w.y, ab: z.schritt });
    melde(z, 'geraeusch', { name: 'verpilzterGift', x: w.x, y: w.y });
  }
  b.wuerfe = b.wuerfe.filter((w) => z.schritt < w.landet);
  if (z.schritt % 60 || !b.wolken.length) return;
  for (const s of lebende(z.spieler)) {
    if (!b.wolken.some((w) => kreiseTreffen({ x: w.x, y: w.y, radius: GIFT.radius - s.radius * 0.5 }, s))) continue;
    const vorher = s.schonBis;                 // das Gift schützt nicht vor anderem Schaden, wie es ein Treffer sonst tut
    if (verletze(z, s, GIFT.schaden, b.id)) s.schonBis = vorher;
  }
}
