// So meldet sich ein Biom an, einmal beim Laden:
//
// biom('biom1', {
//   map        (z, station) => Welt im Format aus welt.js, jedes Mal neu erzeugt. station wie in run.js
//   ...        alles Weitere ist freiwillig: name, uebergang, tuer, auftritte und ausblick, siehe src/level/LIESMICH.md
// })
//
// Die Basis ist immer der erste Abschnitt. In den zweiten und dritten kommen die angemeldeten Biome in zufälliger
// Reihenfolge. Solange eins fehlt, steht dort die Basis, siehe auswahl.js. Welches gerade dran ist, sagt station(z).biom.
// Der Name bleibt im Code. Was es für ein Biom ist, steht nur in seinem eigenen Bereich.
export const BASIS = 'basis';

const biome = new Map();

export function biom(name, b) {
  if (name === BASIS || biome.has(name)) throw new Error(`Biom "${name}" gibt es schon`);
  biome.set(name, b);
}

export function biomVon(name) {
  const b = biome.get(name);
  if (!b) throw new Error(`Biom "${name}" ist nicht angemeldet`);
  return b;
}

export const alleBiome = () => [...biome.keys()];
