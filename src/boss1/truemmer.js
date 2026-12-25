// Zweite Phase: Er feuert an die Decke, und Trümmer fallen herunter. Liegend versperren sie den Weg und halten
// Schüsse auf, aber nicht den Laser. Nur der Boss zerbricht sie.
import { bebe } from '../kern/kamera.js';
import { lebende, neueId, verletze } from '../kern/schaden.js';
import { melde } from '../kern/systeme.js';
import { zufall, zufallGanz } from '../kern/zufall.js';
import { DECKE as ZAHLEN } from './zahlen.js';
import { DECKE, LINKS, RECHTS, UNTEN } from './hangar.js';
import { TRUEMMER, abstand } from './zustand.js';

const RAND = 115, AUSEINANDER = 175;          // so bleibt um jeden Brocken herum immer ein Weg frei

export function lasseFallen(z, b) {
  const stellen = [], anzahl = zufallGanz(z.zufall, ...ZAHLEN.brocken);
  for (let versuch = 0; versuch < 400 && stellen.length < anzahl; versuch++) {
    const p = {
      x: LINKS + RAND + zufall(z.zufall) * (RECHTS - LINKS - 2 * RAND), y: DECKE + RAND + zufall(z.zufall) * (UNTEN - DECKE - 2 * RAND),
    };
    if (abstand(p, b.ort) < 200 || stellen.some((q) => abstand(p, q) < AUSEINANDER)) continue;
    stellen.push(p);
  }
  b.brocken = stellen.map((p, i) => ({ ...p, sorte: i + 1, ab: z.schritt, trifft: z.schritt + ZAHLEN.aufprall - ZAHLEN.warnung }));
}

export function rechneBrocken(z, b) {
  for (const p of b.brocken) {
    if (z.schritt < p.trifft) continue;
    bebe(z, 9, 22);
    for (const s of lebende(z.spieler)) if (abstand(s, p) < ZAHLEN.radius + s.radius * 0.5) verletze(z, s, ZAHLEN.schaden, b.id);
    const { x, y, sorte } = p;
    z.einrichtung = [...z.einrichtung, {
      art: `${TRUEMMER}${sorte}`, truemmer: TRUEMMER, x, y, radius: ZAHLEN.radius, hoch: true,
      id: neueId(z), schuesse: null, rest: null, getroffenAm: null, knalltAb: null, seit: z.schritt,
    }];
  }
  b.brocken = b.brocken.filter((p) => z.schritt < p.trifft);
}

export function zerbrich(z, trifft) {
  const weg = z.einrichtung.filter((d) => d.truemmer === TRUEMMER && trifft(d));
  if (!weg.length) return;
  z.einrichtung = z.einrichtung.filter((d) => !weg.includes(d));          // neues Array, damit die Kollision es merkt
  for (const ding of weg) {
    z.truemmer.push({ id: ding.id, art: ding.art, x: ding.x, y: ding.y });
    melde(z, 'einrichtungZerstoert', { ding, von: null });
  }
}
