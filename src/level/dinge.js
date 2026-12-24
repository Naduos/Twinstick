// Was für Dinge es gibt: Größe für die Kollision, was sie aushalten und ob sie explodieren.
// Maße in Bildpunkten, etwas kleiner als das Bild. Das Aussehen steht in bilder/.
import { PIXEL } from '../kern/pixel/bilder.js';
import { EXPLOSIVFASS } from '../kern/einrichtung.js';

export const DINGE = {
  // leicht
  fass: { r: 7.6, hoch: true, haelt: 'leicht' },
  explosivfass: { r: 7.6, hoch: true, haelt: 'leicht', explosiv: EXPLOSIVFASS },
  munition: { b: 18, h: 12, hoch: true, haelt: 'leicht', explosiv: { schaden: 20, radius: 104 } },
  sessel: { r: 7, haelt: 'leicht' },                                 // niedrig: Schüsse fliegen darüber
  fernrohr: { r: 8, hoch: true, haelt: 'leicht' },
  // mittel
  kiste: { b: 20, h: 20, hoch: true, haelt: 'mittel' },
  pritsche: { b: 18, h: 40, haelt: 'mittel' },                       // niedrig
  konsole: { b: 40, h: 17, hoch: true, haelt: 'mittel' },
  waffenstaender: { b: 40, h: 14, hoch: true, haelt: 'mittel' },
  // schwer
  kisteGross: { b: 34, h: 22, hoch: true, haelt: 'schwer' },
  regal: { b: 48, h: 16, hoch: true, haelt: 'schwer' },
  serverschrank: { b: 22, h: 20, hoch: true, haelt: 'schwer' },
  tank: { r: 14, hoch: true, haelt: 'schwer', explosiv: { schaden: 45, radius: 156 } },
  // unzerstörbar
  truhe: { b: 28, h: 19, hoch: true },
  kartentisch: { r: 27, hoch: true },
  generator: { r: 35, hoch: true },
  presse: { b: 42, h: 42, hoch: true },
  fenster: { b: 92, h: 14, hoch: true },
  gitter: { b: 48, h: 4 },                                           // Schüsse fliegen hindurch
  zellentuerOffen: { b: 4, h: 40 },                                  // offen und, quer gedreht, auch geschlossen
};
export const BAND = { b: 48, h: 26 };                                // ein Stück Förderband, kein Hindernis

// Größe in der Welt, gedreht um viertel
export function masse(art, viertel = 0) {
  const d = art === 'foerderband' ? BAND : DINGE[art];
  const b = (d.b ?? 2 * d.r) * PIXEL, h = (d.h ?? 2 * d.r) * PIXEL;
  return viertel % 2 ? { b: h, h: b } : { b, h };
}

// Ding für welt.einrichtung, (x, y) ist die Mitte
export function ding(art, x, y, viertel = 0) {
  const { r, hoch, haelt, explosiv } = DINGE[art];
  return {
    art, x, y, viertel, ...(r ? { radius: r * PIXEL } : masse(art, viertel)),
    hoch: Boolean(hoch), ...(haelt && { haelt }), ...(explosiv && { explosiv: { ...explosiv } }),
  };
}
