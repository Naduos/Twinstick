// So bringt ein Bereich eigene Geräusche mit, einmal beim Laden:
//
// geraeusche({
//   wespe: { laut: 0.14, schichten: [eck(420, 95, 0.17, 2.5, 0.55)] },
//   wespeTod: { laut: 0.2, schichten: [rausch(6500, 900, 0.28, 2.2, 0.8)] },
// });
//
// laut: 0.08 ist leise im Hintergrund, 0.4 ist eine große Explosion. Was eine Schicht kann, steht in klang/rechnen.js.
// Zwei Namen klingen von selbst:
//   <art>      jeder Schuss dieser Gegnerart
//   <art>Tod   wenn ein Gegner dieser Art zerstört wird
// Alles andere spielt melde(z, 'geraeusch', { name, x, y, hoehe, wer }), nur name ist Pflicht. Ohne Ort kommt es aus der Mitte.

export const eck = (von, bis, d, k, g, mehr) => ({ w: 'eck', f: [von, bis], d, k, g, ...mehr });
export const rausch = (von, bis, d, k, g, mehr) => ({ w: 'rausch', f: [von, bis], d, k, g, ...mehr });
// Kurze Töne nacheinander: [[Hertz, Dauer], ...], der letzte klingt aus
export const melodie = (toene, g = 0.4) => {
  let t = 0;
  return toene.map(([hz, d], i) => { const s = eck(hz, hz, d, i === toene.length - 1 ? 1.8 : 1, g, { t }); t += d; return s; });
};

const eigene = new Map();

export function geraeusche(liste) {
  for (const [name, t] of Object.entries(liste)) {
    if (eigene.has(name)) throw new Error(`Geräusch "${name}" gibt es schon`);
    eigene.set(name, t);
  }
}
export const eigenesGeraeusch = (name) => eigene.get(name);
export const eigeneNamen = () => [...eigene.keys()];
