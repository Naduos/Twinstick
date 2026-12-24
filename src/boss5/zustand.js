// z.verpilzter ist null oder der Stand des Kampfes:
//   id           der Boss in z.gegner
//   zustand      'wartet', 'erwacht', 'geht', 'wandel', 'stirbt', 'tot' oder der Name eines Angriffs aus PHASEN
//   seit         Schritt, in dem der Zustand begann
//   phase        1 Roboter, 2 Pilz
//   nr           der wievielte Angriff in dieser Phase
//   blick        dorthin zeigt der Oberkörper, koerper: dorthin fährt oder läuft er
//   weg          so weit ist er schon gefahren, nur fürs Bild
//   einschlaege  [{ x, y, ab, trifft }]: Raketen in der Luft
//   bahn         null oder { r, x2, y2, los, schon }: der Rammstoß bis (x2, y2), los: der Schritt, in dem er losfährt
//   minen        [{ id, x, y, ab, knallt }]
//   ecke         zu welcher Ecke er beim Minenlegen fährt
//   hieb         null oder { r, nr, ab, trifft }: der Schlag mit dem Pilzarm
//   faeden       [{ x, y, x2, y2, ab }]: Linien am Boden
//   wuerfe       [{ x, y, vonX, vonY, ab, landet }]: Giftklumpen in der Luft
//   wolken       [{ id, x, y, ab }]: Gift, das bis zum Ende liegen bleibt
//   keime        [{ x, y, art, ab }]: Hier kommt gleich ein Helfer aus dem Boden. naechsterHelfer: ab wann der nächste darf
//   stoesse      [{ id, x, y, bis }]: weggestoßene Spieler
//   moerder      wer ihn besiegt hat, ort: wo er explodiert ist
//   getroffenAm  nur fürs Bild
import { bewegeKreis } from '../kern/kollision.js';
import { lebende } from '../kern/schaden.js';
import { PHASEN } from './zahlen.js';

export const ART = 'verpilzter', BOT = 'verpilzterBot', PILZLING = 'verpilzterPilzling', WRACK = 'roboterwrack';

export const kampf = (z) => z.verpilzter;
export const bossVonHier = (z) => z.gegner.find((g) => g.id === z.verpilzter?.id && !g.tot);
export const helfer = (z) => z.gegner.filter((g) => (g.art === BOT || g.art === PILZLING) && !g.tot);
export const phaseVon = (b) => PHASEN[b.phase - 1];
export const istWrack = (d) => d.art.startsWith(WRACK);

export function wechsle(z, b, zustand) { b.zustand = zustand; b.seit = z.schritt; }

export const abstand = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
export function richtung(von, nach, sonst = { x: 1, y: 0 }) {
  const d = abstand(von, nach);
  return d < 1 ? sonst : { x: (nach.x - von.x) / d, y: (nach.y - von.y) / d };
}
// Dreht a ein Stück zu b
export function drehe(a, b, teil) {
  const x = a.x + (b.x - a.x) * teil, y = a.y + (b.y - a.y) * teil, l = Math.sqrt(x * x + y * y);
  return l < 0.05 ? { x: -b.y, y: b.x } : { x: x / l, y: y / l };        // genau entgegengesetzt: erst zur Seite
}
// Abstand eines Punkts zur Strecke von (x, y) bis (x2, y2)
export function zurStrecke(p, { x, y, x2, y2 }) {
  const a = x2 - x, b = y2 - y, l = a * a + b * b, t = l ? Math.max(0, Math.min(1, ((p.x - x) * a + (p.y - y) * b) / l)) : 0;
  return abstand(p, { x: x + a * t, y: y + b * t });
}

// Der Spieler, auf den dieser Angriff zielt. Zu zweit wechseln sie sich ab.
export function zielVon(z, b, dazu = 0) {
  const da = lebende(z.spieler);
  return da.length ? da[(b.nr + dazu) % da.length] : null;
}
export const naechster = (z, o) => lebende(z.spieler).reduce((a, s) => (!a || abstand(s, o) < abstand(a, o) ? s : a), null);

export function stosse(z, b, s, r, dauer = 14) { b.stoesse.push({ id: s.id, x: r.x, y: r.y, bis: z.schritt + dauer }); }
export function rechneStoesse(z, b) {
  for (const p of b.stoesse) {
    const s = z.spieler.find((o) => o.id === p.id), rest = p.bis - z.schritt;
    if (s && !s.tot && rest > 0) bewegeKreis(z, s, p.x * rest * 1.3, p.y * rest * 1.3);
  }
  b.stoesse = b.stoesse.filter((p) => z.schritt < p.bis);
}
