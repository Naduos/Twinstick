// Jede Gegnerart hat eine eigene Datei und trägt sich hier ein:
//   { name, staerken, neu(z, g), handle(z, g, lage), male(ctx, z, g) }
// staerken ist freiwillig, sonst gelten die Werte der Nahkämpfer aus staerken.js.
// Statt male geht auch malePixel(ctx, z, g, x, y) für Pixelbilder, dort wird vorher nichts gedreht.
// handle läuft 60 Mal pro Sekunde, sobald der Gegner wach ist. lage siehe verhalten.js.
const arten = new Map();

export function gegnerArt(a) { arten.set(a.name, a); }
export const artVon = (g) => arten.get(g.art);
export const alleArten = () => [...arten.keys()];
