// Der Laser: Die Bahn folgt einem Spieler, steht zuletzt fest, dann brennt der Strahl bis zur Wand.
import { bebe } from '../kern/kamera.js';
import { lebende, verletze } from '../kern/schaden.js';
import { waehle } from '../kern/zufall.js';
import { LASER } from './zahlen.js';
import { bossVonHier, drehe, richtung } from './zustand.js';
import { zerbrich } from './truemmer.js';

export function ladeLaser(z, b, zweite = false) {
  const da = lebende(z.spieler);
  if (!da.length) return;
  const ziel = waehle(z.zufall, da), feuerAb = z.schritt + (zweite ? LASER.feuer + LASER.drehen : LASER.laden);
  b.laser.push({ ab: z.schritt, feuerAb, bis: feuerAb + LASER.feuer, ziel: ziel.id, r: richtung(b.ort, ziel, b.blick), zweite, schon: [] });
}

// Abstand von der Mitte der Bahn, oder null, wenn etwas hinter dem Boss liegt
export function nebenDerBahn(b, r, p) {
  const dx = p.x - b.ort.x, dy = p.y - b.ort.y;
  return dx * r.x + dy * r.y < 0 ? null : Math.abs(dy * r.x - dx * r.y);
}

export function rechneLaser(z, b) {
  for (const l of [...b.laser]) {
    if (z.schritt < l.feuerAb - LASER.fest) {
      const da = lebende(z.spieler), ziel = da.find((s) => s.id === l.ziel) ?? da[0];
      if (ziel) l.r = richtung(b.ort, ziel, l.r);
      continue;
    }
    if (z.schritt < l.feuerAb) continue;
    if (z.schritt === l.feuerAb) {
      bebe(z, 5, 26);
      if (b.wut && !l.zweite) ladeLaser(z, b, true);
      zerbrich(z, (d) => { const n = nebenDerBahn(b, l.r, d); return n !== null && n < LASER.halb + d.radius * 0.7; });
    }
    for (const s of lebende(z.spieler)) {
      const n = nebenDerBahn(b, l.r, s);
      if (n === null || n > LASER.halb + 10 || l.schon.includes(s.id)) continue;
      l.schon.push(s.id);
      verletze(z, s, LASER.schaden, bossVonHier(z)?.id);
    }
  }
  b.laser = b.laser.filter((l) => z.schritt < l.bis);
  // Er dreht sich zur ersten Bahn, nach deren Strahl weiter zur zweiten.
  if (b.laser.length) b.blick = drehe(b.blick, b.laser[0].r, 0.22);
}
