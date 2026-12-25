// Was dem Wurm im Weg steht: sein Körper, seine Löcher und sein Kopf.
// Der Körper schluckt Schüsse. Dafür liegen unsichtbare, unzerstörbare Dinge in z.einrichtung, jeden Schritt neu.
// Wer gerade darin steht, wird erst zur Seite geschoben, bevor die Stelle fest wird.
import { einrichtungsbild } from '../kern/einrichtungsbild.js';
import { bewegeKreis } from '../kern/kollision.js';
import { lebende, neueId } from '../kern/schaden.js';
import { KOPF, LOCH } from './zahlen.js';
import { abstand, mische, richtung } from './zustand.js';

const DING = 'boss3-koerper';
const DICK = 84, SCHRITT = 55, SCHUB = 13;
einrichtungsbild(DING, { b: 2, h: 2, teile: () => [] });

export function brichAuf(z, b, p, klein = false) {
  const radius = klein ? LOCH.klein : LOCH.gross;
  b.loecher = b.loecher.filter((l) => abstand(l, p) > radius * 0.7 || l.radius > radius);        // ein neues Loch ersetzt das alte
  const l = { id: neueId(z), x: p.x, y: p.y, radius, ab: z.schritt, bis: klein ? z.schritt + LOCH.offenKlein : null };
  b.loecher.push(l);
  return l;
}
// Er steckt nicht mehr darin: Ab jetzt läuft die Zeit, bis sie sich schließen.
export const verlasseLoecher = (z, b) => { for (const l of b.loecher) l.bis ??= z.schritt + LOCH.offen; };

// Kreise entlang des Körpers. Vorn bleibt der Kopf frei, was hoch in der Luft ist, stört niemanden.
export function koerperkreise(b) {
  const kreise = [];
  for (let i = 1; i < b.koerper.length; i++) {
    const p = b.koerper[i - 1], q = b.koerper[i], n = Math.max(1, Math.ceil(abstand(p, q) / SCHRITT));
    for (let k = 0; k < n; k++) {
      if ((p.hoch ?? 0) + (q.hoch ?? 0) > 60) continue;
      const m = mische(p, q, k / n);
      if (b.kopf && abstand(m, b.kopf) < KOPF + DICK * 0.62) continue;
      kreise.push({ ...m, radius: DICK });
    }
  }
  return kreise;
}

function schiebe(z, s, k) {
  const zuNah = k.radius + s.radius - abstand(s, k);
  if (zuNah <= 0) return;
  const r = richtung(k, s);
  bewegeKreis(z, s, r.x * Math.min(SCHUB, zuNah + 0.5), r.y * Math.min(SCHUB, zuNah + 0.5));
}

export function rechneKoerper(z, b, gefangen) {
  b.loecher = b.loecher.filter((l) => l.bis === null || z.schritt < l.bis);
  const kreise = [...b.loecher.map((l) => ({ ...l, hoch: false })), ...(b.durchlaessig ? [] : koerperkreise(b).map((k) => ({ ...k, hoch: true })))];
  const frei = lebende(z.spieler).filter((s) => s.id !== gefangen);
  z.einrichtung = z.einrichtung.filter((d) => d.art !== DING);
  for (const s of frei) {
    for (const k of kreise) schiebe(z, s, k);
    if (b.kopf && !b.durchlaessig && b.kopf.hoch < 30) schiebe(z, s, { ...b.kopf, radius: KOPF * 0.8 });
  }
  const dinge = kreise.filter((k) => !lebende(z.spieler).some((s) => abstand(s, k) < k.radius + s.radius - 0.01))
    .map((k, i) => ({ art: DING, x: k.x, y: k.y, radius: k.radius, hoch: k.hoch, id: -1 - i, schuesse: null, rest: null, getroffenAm: null, knalltAb: null }));
  z.einrichtung = [...z.einrichtung, ...dinge];
}
export const raeumeKoerperWeg = (z) => { z.einrichtung = z.einrichtung.filter((d) => d.art !== DING); };
