// Angriff 1: Er springt mit dem Kopf auf einen Spieler und zieht den Körper in den Boden nach.
// Dann schnellt er erst durch die eine, dann durch die andere Hälfte der Arena.
import { lebende, verletze } from '../kern/schaden.js';
import { zufall } from '../kern/zufall.js';
import { GRENZE, MITTE, hinein } from './arena.js';
import { abwechselnd, krach, lebt, setzeKopf, ton, triffImKreis, verstecke } from './hilfen.js';
import { brichAuf, verlasseLoecher } from './koerper.js';
import { HAELFTE, SPRUNG } from './zahlen.js';
import { drehe, mische, richtung, wechsle } from './zustand.js';

export const EINSCHLAG = SPRUNG.folgt + SPRUNG.steht;
const HOCH = 150;                              // so hoch fliegt er

export function beginneSprung(z, b) {
  const ziel = abwechselnd(z, b);
  b.ziel = ziel?.id ?? null;
  b.nach = hinein(ziel ?? MITTE, 118);
  b.von = null;
  wechsle(z, b, 'sprung');
  ton(z, 'bruellt', b.kopf);
}

// Stück des Bogens zwischen den beiden Löchern, von t bis 1
export function bogen(von, nach, t, hoch = HOCH) {
  return Array.from({ length: 6 }, (_, i) => { const s = t + (1 - t) * (i / 5); return { ...mische(von, nach, s), hoch: hoch * 4 * s * (1 - s) }; });
}

export function rechneSprung(z, b, g, seit) {
  const flugAb = EINSCHLAG - SPRUNG.flug;
  if (seit < SPRUNG.folgt) {
    const s = lebt(z, b.ziel) ?? lebende(z.spieler)[0];
    if (s) b.nach = hinein(mische(b.nach, s, 0.16), 118);
  }
  if (seit < flugAb) {                         // er bäumt sich auf
    b.blick = drehe(b.blick, richtung(b.loch, b.nach, b.blick), 0.08);
    const ruhe = { x: b.loch.x + b.blick.x * 165, y: b.loch.y + b.blick.y * 165 };
    setzeKopf(b, g, mische(b.kopf, ruhe, 0.09), b.kopf.hoch + (45 - b.kopf.hoch) * 0.09);
    return;
  }
  b.von ??= { x: b.kopf.x, y: b.kopf.y, hoch: b.kopf.hoch };
  const t = (seit - flugAb) / SPRUNG.flug, p = mische(b.von, b.nach, t), hoch = b.von.hoch * (1 - t) + HOCH * 4 * t * (1 - t);
  b.blick = drehe(b.blick, richtung(b.von, b.nach, b.blick), 0.3);
  setzeKopf(b, g, p, hoch, 0);
  b.koerper[1].hoch = Math.max(hoch * 0.9, HOCH * t);
  if (t < 1) return;
  krach(z, b, b.nach, 'einschlag', 15);
  triffImKreis(z, b.nach, SPRUNG.radius, SPRUNG.schaden, g.id);
  verlasseLoecher(z, b);
  b.von = { x: b.loch.x, y: b.loch.y };
  brichAuf(z, b, b.nach);
  verstecke(z, b, g);
  wechsle(z, b, 'zieht');
}

export function rechneZieht(z, b, g, seit) {
  verstecke(z, b, g);
  b.koerper = bogen(b.von, b.nach, Math.min(0.98, seit / SPRUNG.zieht));
  if (seit < SPRUNG.zieht) return;
  b.koerper = [];
  verlasseLoecher(z, b);
  beginneHaelfte(z, b, zufall(z.zufall) < 0.5, 1);
}

function beginneHaelfte(z, b, oben, nr) {
  b.haelfte = { oben, rechts: zufall(z.zufall) < 0.5, nr };
  b.schon = [];
  wechsle(z, b, 'haelfte');
  ton(z, 'grollen', { x: b.haelfte.rechts ? 1100 : 180, y: oben ? 210 : 520 });
}

export const LINIE = { oben: 212, unten: 522 };
const ENDEN = { links: 135, rechts: 1145 };
const xBei = (h, t) => (h.rechts ? ENDEN.rechts + (ENDEN.links - ENDEN.rechts) * t : ENDEN.links + (ENDEN.rechts - ENDEN.links) * t);

// Gibt true zurück, wenn beide Hälften vorbei sind.
export function rechneHaelfte(z, b, g, seit) {
  const h = b.haelfte, y = h.oben ? LINIE.oben : LINIE.unten, lauf = seit - HAELFTE.warnung;
  g.schonBis = z.schritt + 2;                  // dabei trifft ihn nichts, der Lebensbalken bleibt
  if (lauf < 0) { verstecke(z, b, g); return false; }
  const vorn = Math.min(1, lauf / HAELFTE.lauf), hinten = Math.max(0, (lauf - HAELFTE.lauf) / HAELFTE.zieht);
  if (lauf === 0) {
    b.loch = { x: xBei(h, 0), y };
    b.blick = { x: h.rechts ? -1 : 1, y: 0 };
    brichAuf(z, b, b.loch);
    krach(z, b, b.loch, 'durchbruch', 16);
    b.durchlaessig = true;
  }
  if (lauf === HAELFTE.lauf) {
    verlasseLoecher(z, b);
    brichAuf(z, b, { x: xBei(h, 1), y });
    krach(z, b, { x: xBei(h, 1), y }, 'einschlag', 10);
  }
  b.koerper = Array.from({ length: 7 }, (_, i) => {
    const t = hinten + (vorn - hinten) * (i / 6), x = xBei(h, t);
    return { x, y: y + (((x / 160) % 2) - 1) ** 2 * 16 - 8, hoch: 0 };
  });
  if (vorn < 1) {
    const x = xBei(h, vorn), alt = b.kopf ?? { x, y };
    b.kopf = { x, y, altX: alt.x, altY: alt.y, hoch: 0 };
    g.x = x; g.y = y;
    if (lauf === 0) { g.altX = x; g.altY = y; }
  } else verstecke(z, b, g);
  const von = Math.min(xBei(h, hinten), xBei(h, vorn)) - 90, bis = Math.max(xBei(h, hinten), xBei(h, vorn)) + 90;
  for (const s of lebende(z.spieler)) {
    if (s.y < GRENZE !== h.oben || s.x < von || s.x > bis || b.schon.includes(s.id) || z.schritt < s.schonBis) continue;
    b.schon.push(s.id);
    verletze(z, s, HAELFTE.schaden, g.id);
  }
  if (hinten < 1) return false;
  b.koerper = [];
  b.durchlaessig = false;
  verlasseLoecher(z, b);
  if (h.nr === 2) { b.haelfte = null; return true; }
  beginneHaelfte(z, b, !h.oben, 2);
  return false;
}
