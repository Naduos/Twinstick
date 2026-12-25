// Kleine Gegner, die in großer Zahl kommen: Maden und Larven. Fünf zählen wie ein Gegner.
// Auf der Karte steht nur ein Fünferpack, beim Aufstellen werden fünf daraus.
import { bewegeKreis, kreiseTreffen } from '../../kern/kollision.js';
import { fahre, jage } from '../../kern/gegner/verhalten.js';
import { richtung } from '../../kern/gegner/wegsuche.js';
import { verletze } from '../../kern/schaden.js';
import { melde } from '../../kern/systeme.js';
import { normiert } from './hilfen.js';
import { eigenerGegner } from './werte.js';

export const PACK = 5;
const HEILUNG = 1 / 18 / PACK;         // Chance auf Heilung, bei normalen Gegnern ist es 1 / 18
const VERTEILT = [[30, 8], [-28, 14], [10, -30], [-8, 34]];

// Ein Bruchteil eines Gegners: Nur die erste von fünf kann etwas fallen lassen, und für die Reparatur zählt jede ein Fünftel
function zaehltWenig(g, erste) {
  g.anteil = 1 / PACK;
  g.heilungschance = HEILUNG;
  if (!erste) g.staerke = 'klein';
}

// Meldet die Art name an und dazu den Fünferpack pack
export function schwarm({ name, pack, neu = () => {}, ...art }) {
  eigenerGegner({ ...art, name, neu(z, g) { zaehltWenig(g, false); neu(z, g); } });
  eigenerGegner({
    ...art, name: pack,
    neu(z, g) {
      g.art = name;
      zaehltWenig(g, true);
      neu(z, g);
      for (const [a, b] of VERTEILT) {
        const p = { x: g.x, y: g.y, radius: g.radius };
        bewegeKreis(z, p, a, b);
        melde(z, 'stelleGegnerAuf', { x: p.x, y: p.y, art: name, staerke: 'schwach' });
      }
    },
  });
}

// Kriecht auf die Spieler zu. Von weitem fährt jede einen anderen Bogen, so kommen sie von allen Seiten.
export function krieche(z, g, lage) {
  const r = richtung(g, lage.ziel), opfer = lage.spieler.find((s) => kreiseTreffen(g, s));
  if (opfer) verletze(z, opfer, g.schaden, g.id);
  if (!lage.frei) { jage(z, g, lage); return; }
  const quer = lage.weit > 110 ? (((g.id * 2) % 5) - 2) * 0.62 : 0;
  g.blick = normiert(r.x - r.y * quer, r.y + r.x * quer);
  fahre(z, g, g.blick, g.tempo);
}
