// Explosionen der Explodierer: Schaden im ganzen Kreis gleich, an Spielern und Gegnern. Einrichtung geht kaputt. Wände schützen.
// z.explosionen: { x, y, radius, schaden, von, ab, blick, staerke, panzer }   ab = Schritt, in dem es knallt
import { explosionsschaden } from '../kern/einrichtung.js';
import { EXPLOSIONSDAUER, deckkraftVon, maleExplosion } from '../kern/pixel/explosion.js';
import { maleExplodierer } from './explodiererbild.js';

const KETTE = 10;          // Schritte, bis ein Explodierer explodiert, den eine andere Explosion zerstört hat

// Ein Explodierer ist zerstört, egal wodurch. Nur nach einer anderen Explosion wartet er kurz.
export function plane(z, g, von) {
  const kette = von !== g.id && (z.explosionen.some((e) => e.von === von) || z.knalle.some((k) => k.id === von));
  z.explosionen.push({
    x: g.x, y: g.y, radius: g.reichweite, schaden: g.schaden, von: g.id,
    ab: z.schritt + (kette ? KETTE : 0), knall: false, blick: g.blick, staerke: g.staerke, panzer: g.panzer, groesse: g.radius,
  });
}

export function rechneExplosionen(z) {
  for (const e of [...z.explosionen]) {
    if (e.knall || z.schritt < e.ab) continue;
    e.knall = true;
    explosionsschaden(z, e);
  }
  z.explosionen = z.explosionen.filter((e) => z.schritt < e.ab + EXPLOSIONSDAUER);
}

export function maleExplosionen(ctx, z, bild) {
  const deckkraft = deckkraftVon(z, bild);
  for (const e of z.explosionen) {
    if (e.knall) maleExplosion(ctx, e.x, e.y, e.radius, z.schritt - e.ab, deckkraft);
    else maleExplodierer(ctx, z, { ...e, radius: e.groesse, wach: true }, e.x, e.y, 'hell');
  }
}
