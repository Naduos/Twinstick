// Der Laser: Die Bahn folgt einem Spieler, steht zuletzt fest, dann brennt der Strahl bis zur Wand.
import { bebe } from '../kern/kamera.js';
import { lebende, verletze } from '../kern/schaden.js';
import { waehle } from '../kern/zufall.js';
import { LASER } from './zahlen.js';
import { bossVonHier, drehe, richtung } from './zustand.js';
import { zerbrich } from './truemmer.js';

export function ladeLaser(z, b, nr = 1) {
  const da = lebende(z.spieler);
  if (!da.length) return;
  const ziel = waehle(z.zufall, da), feuerAb = z.schritt + (nr > 1 ? LASER.feuer + LASER.drehen : LASER.laden);
  b.laser.push({ ab: z.schritt, feuerAb, bis: feuerAb + LASER.feuer, ziel: ziel.id, r: richtung(b.ort, ziel, b.blick), nr, schon: [] });
}

// Abstand von der Mitte der Bahn, oder null, wenn etwas hinter dem Schützen liegt
export function nebenDerBahn(ort, r, p) {
  const dx = p.x - ort.x, dy = p.y - ort.y;
  return dx * r.x + dy * r.y < 0 ? null : Math.abs(dy * r.x - dx * r.y);
}

// Bis kurz vor dem Schuss folgt die Bahn ihrem Ziel. Gilt für den Boss und die Drohnen.
export function folge(z, l, ort, fest) {
  if (z.schritt >= l.feuerAb - fest) return;
  const da = lebende(z.spieler), ziel = da.find((s) => s.id === l.ziel) ?? da[0];
  if (ziel) l.r = richtung(ort, ziel, l.r);
}
// Jeder Strahl trifft jeden Spieler höchstens einmal. Wer gerade geschützt ist, wird erst danach getroffen.
export function verbrenne(z, l, ort, { halb, schaden }, von) {
  for (const s of lebende(z.spieler)) {
    const n = nebenDerBahn(ort, l.r, s);
    if (n === null || n > halb + 10 || l.schon.includes(s.id) || z.schritt < s.schonBis) continue;
    l.schon.push(s.id);
    verletze(z, s, schaden, von);
  }
}

export function rechneLaser(z, b) {
  for (const l of [...b.laser]) {
    folge(z, l, b.ort, LASER.fest);
    if (z.schritt < l.feuerAb) continue;
    if (z.schritt === l.feuerAb) {
      bebe(z, 5, 26);
      if (b.wut && l.nr < LASER.inWut) ladeLaser(z, b, l.nr + 1);
      zerbrich(z, (d) => { const n = nebenDerBahn(b.ort, l.r, d); return n !== null && n < LASER.halb + d.radius * 0.7; });
    }
    verbrenne(z, l, b.ort, LASER, bossVonHier(z)?.id);
  }
  b.laser = b.laser.filter((l) => z.schritt < l.bis);
  // Er dreht sich zur ersten Bahn, nach deren Strahl weiter zur nächsten.
  if (b.laser.length) b.blick = drehe(b.blick, b.laser[0].r, 0.22);
}
