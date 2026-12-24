// Jede Gegnerart hat eine eigene Datei und trägt sich hier ein:
//   { name, neu(z, g), handle(z, g, lage), male(ctx, z, g) }
// handle läuft 60 Mal pro Sekunde, sobald der Gegner wach ist. lage siehe verhalten.js.
const arten = new Map();

export function gegnerArt(a) { arten.set(a.name, a); }
export const artVon = (g) => arten.get(g.art);
export const alleArten = () => [...arten.keys()];
