// Wiederholbarer Zufall: gleicher Startwert, gleiche Folge.
// In den Spielregeln nie Math.random() benutzen, sonst laufen zwei Rechner auseinander.
export const neuerZufall = (startwert) => ({ s: startwert >>> 0 });

export function zufall(q) {            // Zahl von 0 bis unter 1
  q.s = (q.s + 0x6d2b79f5) >>> 0;
  let t = q.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const zufallGanz = (q, von, bis) => von + Math.floor(zufall(q) * (bis - von + 1));
export const waehle = (q, liste) => liste[Math.floor(zufall(q) * liste.length)];
