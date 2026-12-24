import { SELTENHEITEN, beschreibung } from '../kern/gegenstaende.js';
import { figur } from '../kern/pixel/bilder.js';
import { REIHEN } from '../kern/pixel/farben.js';

const B = 28, H = 18;

export const nameVon = (g) => beschreibung(g).name;
export const reiheVon = (g) => SELTENHEITEN[g.seltenheit].farbe;
export const hell = (g) => REIHEN[reiheVon(g)][4];
export const bildVon = (g) => figur(`gegenstand/${g.sorte}`, B, H, beschreibung(g).teile ?? (() => []));

// Manche Tools sind nicht um die Mitte herum gezeichnet. So weit muss das Bild nach rechts, damit es mittig sitzt.
const mitten = new Map();
export function versatz(g) {
  if (!mitten.has(g.sorte)) {
    const { data } = bildVon(g).bild.getContext('2d').getImageData(0, 0, B, H);
    let links = B, rechts = 0;
    for (let i = 0; i < B * H; i++) {
      if (!data[i * 4 + 3]) continue;
      links = Math.min(links, i % B);
      rechts = Math.max(rechts, (i % B) + 1);
    }
    mitten.set(g.sorte, rechts ? (B - links - rechts) / 2 : 0);
  }
  return mitten.get(g.sorte);
}
