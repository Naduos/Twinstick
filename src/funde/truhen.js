// Truhen stehen im Schatzraum (Einrichtung "truhe" aus "level"). Sie sind verriegelt, bis alle Wellen dort
// besiegt sind. Dann öffnet man sie mit der Aufheben-Taste, und der Fund liegt davor.
import { imGebiet } from '../kern/gebiete.js';
import { naechsterPunkt } from '../kern/kollision.js';
import { figur, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { maleText } from '../kern/pixel/schrift.js';
import { maleTaste } from '../kern/pixel/tasten.js';
import { inReichweite } from './aufheben.js';
import { neueBeute } from './beute.js';
import { ausTruhe } from './einzigartig.js';
import { abstand, legeHin } from './boden.js';

export const ARMLAENGE = 60;           // vom Roboter bis zum Rand der Truhe
const LEUCHTEN = 40;                   // Schritte, die sie beim Öffnen aufleuchtet
const DAVOR = 26, DANEBEN = 55;        // vor der Truhe und neben dem Roboter, sonst läge der Fund unter ihm

const truhen = (z) => z.einrichtung.filter((d) => d.art === 'truhe');

export function verriegelt(z, d) {
  return (z.tuerraeume ?? []).some((t) => t.zustand !== 'frei' && imGebiet(z.welt.raeume.find((r) => r.id === t.raum), d));
}

// Die nächste geschlossene Truhe vor diesem Spieler, oder null
export function truheVor(z, s) {
  let best = null;
  if (s.tot) return null;
  for (const d of truhen(z)) {
    const weit = abstand(naechsterPunkt(d, s.x, s.y), s);
    if (weit <= ARMLAENGE && (!best || weit < best.weit)) best = { weit, d };
  }
  return best?.d ?? null;
}

// Was am Boden liegt, geht vor. Sonst würde man beim Aufheben aus Versehen Truhen öffnen.
const nimmtFund = (z, s) => inReichweite(z, s) !== null;

export const kannOeffnen = (z, s) => {
  const d = truheVor(z, s);
  return d && !verriegelt(z, d) && !nimmtFund(z, s) ? d : null;
};

// Vor dem Aufheben fragen, wer öffnet, und erst danach öffnen. Sonst wäre der neue Fund sofort aufgehoben.
export const wollenOeffnen = (z) => z.spieler.filter((s) => z.neu[s.platz].aufheben)
  .map((s) => ({ s, d: kannOeffnen(z, s) })).filter((w) => w.d);

export function oeffne(z, { s, d }) {
  if (!z.einrichtung.includes(d)) return;                         // der Mitspieler war im selben Schritt schneller
  const offen = { ...d, art: 'truheOffen', offenAb: z.schritt };
  z.einrichtung = z.einrichtung.map((e) => (e === d ? offen : e));
  const besonders = ausTruhe(z), gegenstand = besonders ?? neueBeute(z, 'truhe');
  if (besonders) offen.einzigartig = true;
  if (!gegenstand) return;
  const p = naechsterPunkt(d, s.x, s.y), weit = abstand(p, s) || 1;
  const rx = (s.x - p.x) / weit, ry = (s.y - p.y) / weit;
  legeHin(z, { gegenstand, x: p.x + rx * DAVOR - ry * DANEBEN, y: p.y + ry * DAVOR + rx * DANEBEN });
}

const SCHLOSS = (farbe) => () => [{ form: 'kasten', b: 4, h: 4, ecke: 1, farbe, ton: 4, flach: true }];

// Lampe auf dem Deckel: rot, solange verriegelt ist, sonst pulsierend grün
export function maleTruhen(ctx, z) {
  for (const d of truhen(z)) {
    const zu = verriegelt(z, d), farbe = zu ? 'rot' : 'gruen';
    maleSchein(ctx, d.x, d.y, zu ? 14 : 30, farbe, zu ? 0.35 : 0.5 + 0.2 * Math.sin(z.schritt / 18));
    maleFigur(ctx, figur(`truhenlampe/${farbe}`, 8, 8, SCHLOSS(farbe)), d.x, d.y);
  }
  for (const d of z.einrichtung) {
    if (d.art !== 'truheOffen' || d.offenAb === undefined) continue;
    const alter = z.schritt - d.offenAb;
    if (alter < LEUCHTEN) maleSchein(ctx, d.x, d.y, d.einzigartig ? 72 : 48, d.einzigartig ? 'tuerkis' : 'gelb', 1 - alter / LEUCHTEN);
  }
}

export function maleTruhentext(ctx, z) {
  if (z.pause) return;
  for (const d of truhen(z)) {
    const wer = z.spieler.filter((s) => truheVor(z, s) === d && !nimmtFund(z, s));
    if (!wer.length) continue;
    const zu = verriegelt(z, d), y = d.y - (d.h ?? 60) / 2 - 34;
    maleText(ctx, zu ? 'Verriegelt' : 'Truhe', d.x, zu ? y : y - 26, zu ? 'rot' : 'mint');
    if (!zu) wer.forEach((s, i) => maleTaste(ctx, 'aufheben', s.platz, d.x + (i - (wer.length - 1) / 2) * 44, y));
  }
}
