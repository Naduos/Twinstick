// Was in diesem Biom herumsteht: Größe für die Kollision in Bildpunkten, was es aushält. Das Aussehen steht in ../bilder/.
// Fels geht nie kaputt. Rot und explosiv sind nur Fass und Tank, ihr Bild kommt aus der Basis.
import { EXPLOSIVFASS } from '../../kern/einrichtung.js';
import { PIXEL } from '../../kern/pixel/bilder.js';

const ARTEN = {
  // an der Station
  containerOrange: { b: 58, h: 26, hoch: true, haelt: 'schwer' },
  containerMint: { b: 58, h: 26, hoch: true, haelt: 'schwer' },
  silo: { r: 17, hoch: true, haelt: 'schwer' },
  solarfeld: { b: 50, h: 22, hoch: true, haelt: 'mittel' },
  antenne: { r: 15, hoch: true, haelt: 'mittel' },
  frachtkiste: { b: 18, h: 18, hoch: true, haelt: 'mittel' },
  rohr: { b: 62, h: 10, hoch: true, haelt: 'mittel' },
  explosivfass: { r: 7.6, hoch: true, haelt: 'leicht', explosiv: EXPLOSIVFASS, basis: true },
  tank: { r: 14, hoch: true, haelt: 'schwer', explosiv: { schaden: 45, radius: 156 }, basis: true },
  // Schrott
  wrack0: { r: 13, hoch: true, haelt: 'mittel' },
  wrack1: { r: 13, hoch: true, haelt: 'mittel' },
  wrack2: { r: 13, hoch: true, haelt: 'mittel' },
  schrott0: { r: 17, hoch: true, haelt: 'mittel' },
  schrott1: { r: 17, hoch: true, haelt: 'mittel' },
  rumpf: { b: 84, h: 28, hoch: true, haelt: 'schwer' },
  // Wüste
  brocken: { r: 13, hoch: true },
  stein: { r: 6 },
  kristall: { r: 14, hoch: true, haelt: 'mittel', aufrecht: true },
  pflanze: { r: 9, haelt: 'leicht' },
  rippen: { b: 84, h: 36, haelt: 'schwer' },
  schaedel: { b: 40, h: 24, hoch: true, haelt: 'schwer' },
  huegel: { r: 13, hoch: true, haelt: 'mittel' },
  kokon0: { r: 9, hoch: true, haelt: 'leicht' },
  kokon1: { r: 9, hoch: true, haelt: 'leicht' },
  // Bau
  ei0: { r: 5, haelt: 'leicht' },
  ei1: { r: 6, haelt: 'leicht' },
  ei2: { r: 7, haelt: 'leicht' },
  beutebuendel: { r: 14, hoch: true, haelt: 'mittel' },
  schleimblase: { r: 9, haelt: 'leicht' },
  altar: { r: 26, hoch: true },
  truhe: { b: 28, h: 19, hoch: true, basis: true },
};

const nameVon = (art) => (ARTEN[art].basis ? art : `biom1-${art}`);
export const istEi = (d) => d.art.startsWith('biom1-ei');
export const EIGENE = Object.keys(ARTEN).filter((art) => !ARTEN[art].basis);

// Ding für welt.einrichtung, (x, y) ist die Mitte
export function ding(art, x, y, drehung = 0) {
  const viertel = ARTEN[art].aufrecht ? 0 : drehung;
  const { r, b, h, hoch, haelt, explosiv } = ARTEN[art], quer = viertel % 2;
  return {
    art: nameVon(art), x: Math.round(x), y: Math.round(y), viertel, ...(r ? { radius: r * PIXEL } : { b: (quer ? h : b) * PIXEL, h: (quer ? b : h) * PIXEL }),
    hoch: Boolean(hoch), ...(haelt && { haelt }), ...(explosiv && { explosiv: { ...explosiv } }),
  };
}
