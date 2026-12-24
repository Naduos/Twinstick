// Jede Gegnerart hat eine eigene Datei in ihrem Bereich und trägt sich hier ein, einmal beim Laden:
//   { name, biom, auftritt, staerken, neu(z, g), handle(z, g, lage), malePixel(ctx, z, g, x, y), warne(ctx, z, g, x, y) }
// biom       Biom, in dem sie vorkommt, zum Beispiel 'biom1'. Ohne Angabe gehört sie in die Basis.
// auftritt   freiwillig: wie sie in Türräumen auftauchen kann, eine Liste aus 'teleport', 'luke' und 'decke'. Sonst Teleport.
// staerken   freiwillig: { schwach, mittel, zaeh }, je mit leben, schaden, tempo, radius für Level 1, allein gespielt.
//            Sonst gelten die Werte der Nahkämpfer aus der Basis. Was im Lauf des Runs dazukommt, rechnet gegner/steigerung.js.
// handle     läuft 60 Mal pro Sekunde, sobald der Gegner wach ist. lage siehe verhalten.js.
// warne      freiwillig: malt Warnungen am Boden, unter allen Gegnern.
import { BASIS } from '../biome.js';

const arten = new Map();

export function gegnerArt(a) {
  if (arten.has(a.name)) throw new Error(`Gegnerart "${a.name}" gibt es schon`);
  arten.set(a.name, { biom: BASIS, auftritt: ['teleport'], ...a });
}
export const artVon = (g) => arten.get(g.art);
export const alleArten = () => [...arten.keys()];

// Alle Arten eines Bioms. Hat es noch keine eigenen, sind es die der Basis.
export function artenIn(biom) {
  const von = (b) => alleArten().filter((name) => arten.get(name).biom === b), eigene = von(biom);
  return eigene.length ? eigene : von(BASIS);
}
