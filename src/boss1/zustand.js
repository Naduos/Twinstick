// z.kerkermeister ist null oder der Stand des Kampfes:
//   id           der Boss in z.gegner
//   zustand      'wartet', 'kommt', 'steht', 'springt', 'decke', 'stirbt' oder 'tot'
//   seit         Schritt, in dem der Zustand begann
//   ab           Schritt, in dem alle aus dem Aufzug heraus waren, vorher null
//   ort          hier steht er, beim Springen die Stelle des Absprungs
//   nach         hier landet er, null solange er am Boden ist
//   blick        dorthin zeigt die Kanone, koerper: dorthin schaut der Rumpf. Er dreht sich nur im Sprung
//   wut          true ab der zweiten Phase
//   schuesse     so oft schießt er noch, bevor er springt, und ab wann der nächste Schuss lädt: naechster
//   laser        [{ ab, feuerAb, bis, ziel, r, nr, schon }], r ist die Richtung der Bahn, nr der wievielte Strahl direkt nacheinander
//   brocken      [{ x, y, sorte, ab, trifft }]: Trümmer, die gerade fallen. Liegende stehen in z.einrichtung
//   runden       Sprünge, seit alle Trümmer weg sind
//   neueDrohnen  Schritte, in denen je eine Drohne nachkommt
//   stoesse      [{ id, x, y, bis }]: weggestoßene Spieler
//   schaden      so viel Schaden nimmt er gerade pro Sekunde, über die letzten Sekunden gemittelt
//   moerder      wer ihn besiegt hat
// Ist der Boss in der Luft, liegt er mit den Drohnen weit weg bei FORT. So trifft ihn nichts und nichts zielt auf ihn.
import { ellipse } from '../kern/formen.js';

export const ART = 'kerkermeister', DROHNE = 'wachdrohne', TRUEMMER = 'deckentruemmer';
export const FORT = -5000;

export const kampf = (z) => z.kerkermeister;
export const bossVonHier = (z) => z.gegner.find((g) => g.id === z.kerkermeister?.id && !g.tot);
export const drohnen = (z) => z.gegner.filter((g) => g.art === DROHNE && !g.tot);
export const liegende = (z) => z.einrichtung.filter((d) => d.truemmer === TRUEMMER);

export function wechsle(z, b, zustand) { b.zustand = zustand; b.seit = z.schritt; }

// Ohne Übergang an eine andere Stelle, sonst flöge er im Bild quer durch den Raum.
export function setzeHin(o, { x, y }) { o.x = o.altX = x; o.y = o.altY = y; }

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

const RUNDHERUM = ellipse(0, 0, 1, 1, 32);     // 128 Richtungen, ohne sin und cos
export const richtungNr = (n) => RUNDHERUM[((Math.round(n) % 128) + 128) % 128];
