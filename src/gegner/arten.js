// Jede Gegnerart hat eine eigene Datei und trägt sich hier ein:
//   { name, staerken, neu(z, g), handle(z, g, lage), malePixel(ctx, z, g, x, y), warne(ctx, z, g, x, y) }
// staerken ist freiwillig, sonst gelten die Werte der Nahkämpfer aus staerken.js.
// warne ist freiwillig und malt Warnungen am Boden, unter allen Gegnern.
// handle läuft 60 Mal pro Sekunde, sobald der Gegner wach ist. lage siehe verhalten.js.
const arten = new Map();

export function gegnerArt(a) { arten.set(a.name, a); }
export const artVon = (g) => arten.get(g.art);
export const alleArten = () => [...arten.keys()];
