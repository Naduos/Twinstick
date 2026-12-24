// Explodierer: fährt nah heran, bleibt stehen, blinkt und explodiert dann, auch wenn der Spieler schon weg ist.
// Wird er vorher zerstört, explodiert er sofort. Die Explosion selbst steht in explosionen.js.
import { verletze } from '../kern/schaden.js';
import { gegnerArt } from '../kern/gegner/arten.js';
import { EXPLODIERER } from './staerken.js';
import { jage, wechsle } from '../kern/gegner/verhalten.js';
import { richtung } from '../kern/gegner/wegsuche.js';
import { maleWarnkreis } from '../kern/pixel/explosion.js';
import { maleExplodierer } from './explodiererbild.js';

const ZUENDEN = 42;        // Schritte, 60 = eine Sekunde: 0,7 Sekunden Warnung
const ANFANGEN = 20;       // Lücke zum Spieler, ab der er stehen bleibt

const zuendet = (g) => g.art === 'explodierer' && g.zustand === 'zuenden';

// Läuft jeden Schritt für alle, damit er auch explodiert, wenn kein Spieler mehr lebt.
export function zuende(z) {
  for (const g of z.gegner) if (zuendet(g) && !g.tot && z.schritt >= g.bis) verletze(z, g, g.leben, g.id);
}

// Das Blinken wird immer schneller.
function blinkt(z, g) {
  const rest = g.bis - z.schritt;
  return rest % (rest > 21 ? 10 : 6) < (rest > 21 ? 5 : 3);
}

export function maleWarnkreise(ctx, z, bild) {
  for (const g of z.gegner) {
    if (!zuendet(g)) continue;
    const { x, y } = bild.pos(g);
    maleWarnkreis(ctx, x, y, g.reichweite);
  }
}

gegnerArt({
  name: 'explodierer',
  auftritt: ['luke', 'decke'],
  staerken: EXPLODIERER,
  neu(z, g) { wechsle(z, g, 'jagen'); },
  handle(z, g, lage) {
    if (g.zustand !== 'jagen') return;
    if (lage.frei && lage.weit < g.radius + lage.ziel.radius + ANFANGEN) {
      g.blick = richtung(g, lage.ziel);
      wechsle(z, g, 'zuenden', ZUENDEN);
    } else jage(z, g, lage);
  },
  malePixel(ctx, z, g, x, y) { maleExplodierer(ctx, z, g, x, y, zuendet(g) ? (blinkt(z, g) ? 'hell' : 'dunkel') : null); },
});
