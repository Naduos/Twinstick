// Explosionen der Explodierer: Schaden im ganzen Kreis gleich, an Spielern und Gegnern. Wände schützen.
// z.explosionen: { x, y, radius, schaden, von, ab, blick, staerke }   ab = Schritt, in dem es knallt
import { verletze } from '../kern/schaden.js';
import { EXPLOSIONSDAUER, maleExplosion } from '../kern/pixel/explosion.js';
import { abstand, linieFrei } from './wegsuche.js';
import { maleExplodierer } from './explodiererbild.js';

const KETTE = 10;          // Schritte, bis ein Explodierer explodiert, den eine andere Explosion zerstört hat

// Ein Explodierer ist zerstört, egal wodurch. Nur nach einer anderen Explosion wartet er kurz.
export function plane(z, g, von) {
  const kette = von !== g.id && z.explosionen.some((e) => e.von === von);
  z.explosionen.push({
    x: g.x, y: g.y, radius: g.reichweite, schaden: g.schaden, von: g.id,
    ab: z.schritt + (kette ? KETTE : 0), knall: false, blick: g.blick, staerke: g.staerke, groesse: g.radius,
  });
}

function knalle(z, e) {
  e.knall = true;
  for (const o of [...z.spieler, ...z.gegner]) {
    if (o.tot || abstand(e, o) > e.radius + o.radius) continue;
    if (linieFrei(z, e, o, 4)) verletze(z, o, e.schaden, e.von);
  }
}

export function rechneExplosionen(z) {
  for (const e of [...z.explosionen]) if (!e.knall && z.schritt >= e.ab) knalle(z, e);
  z.explosionen = z.explosionen.filter((e) => z.schritt < e.ab + EXPLOSIONSDAUER);
}

export function maleExplosionen(ctx, z) {
  for (const e of z.explosionen) {
    if (e.knall) maleExplosion(ctx, e.x, e.y, e.radius, z.schritt - e.ab);
    else maleExplodierer(ctx, { ...e, radius: e.groesse, wach: true }, e.x, e.y, true);
  }
}
