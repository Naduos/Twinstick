// Was in den Lichtungen steht: Größe für die Kollision in Bildpunkten, etwas kleiner als das Bild, und was es aushält.
// Hier explodiert nichts. Das Aussehen steht in bilder.js.
import { PIXEL } from '../kern/pixel/bilder.js';

export const DINGE = {
  // leicht
  pilz: { r: 8, hoch: true, haelt: 'leicht' },
  pilzBlau: { r: 7, hoch: true, haelt: 'leicht' },
  alienblume: { r: 9, hoch: true, haelt: 'leicht' },
  farn: { r: 8, haelt: 'leicht' },
  blattpflanze: { r: 10, haelt: 'leicht' },
  koralle: { r: 12, hoch: true, haelt: 'leicht' },
  schilf: { r: 10, haelt: 'leicht' },
  // mittel
  pilzgruppe: { r: 14, hoch: true, haelt: 'mittel' },
  sporenpilz: { r: 13, hoch: true, haelt: 'mittel' },            // stößt Giftwolken aus, siehe sporen.js
  trichter: { r: 17, hoch: true, haelt: 'mittel' },
  morchel: { r: 13, hoch: true, haelt: 'mittel' },
  kapsel: { r: 18, hoch: true, haelt: 'mittel' },
  // schwer
  baumstumpf: { r: 18, hoch: true, haelt: 'schwer' },
  felsKlein: { r: 16, hoch: true, haelt: 'schwer' },
  kristall: { r: 15, hoch: true, haelt: 'schwer' },
  alienknolle: { r: 14, hoch: true, haelt: 'schwer' },
  stamm: { b: 60, h: 15, hoch: true, haelt: 'schwer' },
  // unzerstörbar
  riesenpilz: { r: 25, hoch: true },
  riesenpilzPink: { r: 25, hoch: true },
  riesenpilzBlau: { r: 28, hoch: true },
  schnapper: { r: 11 },                                          // Schüsse fliegen darüber, siehe schnapper.js
  mauer: { b: 48, h: 13, hoch: true },
  saeule: { r: 10, hoch: true },
  farnbaum: { r: 9, hoch: true },                                 // unter den Wedeln kann man durchfahren
  schirmpilz: { r: 31, hoch: true },
  fels: { r: 30, hoch: true },
  tentakel: { r: 16, hoch: true },
  wurzel: { b: 88, h: 22 },                                      // liegt flach, Schüsse fliegen darüber
  // Aliendorf
  pilzhaus: { r: 40, hoch: true },
  pilzhausKlein: { r: 26, hoch: true },
  wabenhaus: { r: 40, hoch: true },
  spiralhaus: { r: 40, hoch: true },
  schrein: { r: 36, hoch: true },
  wachauge: { r: 13, hoch: true },
  laterne: { r: 6, hoch: true, haelt: 'leicht' },
  wall: { r: 21, hoch: true },                                    // Pflanzenwall in drei Sorten
  wallBluete: { r: 21, hoch: true },
  wallDornen: { r: 21, hoch: true },
  brutbeet: { b: 58, h: 38, haelt: 'mittel' },
  kessel: { r: 15, hoch: true },
  pfahl: { r: 8, hoch: true, haelt: 'mittel' },
  knochen: { b: 28, h: 16, haelt: 'leicht' },
  rumpf: { b: 92, h: 40, hoch: true },
  triebwerk: { b: 34, h: 30, hoch: true },
  truhe: { b: 28, h: 19, hoch: true },                           // Bild und Funde kommen aus "level" und "funde"
};

// Ding für welt.einrichtung, (x, y) ist die Mitte
export function ding(art, x, y, viertel = 0) {
  const { r, b, h, hoch, haelt } = DINGE[art], quer = viertel % 2;
  return {
    art, x: Math.round(x), y: Math.round(y), viertel, ...(r ? { radius: r * PIXEL } : { b: (quer ? h : b) * PIXEL, h: (quer ? b : h) * PIXEL }),
    hoch: Boolean(hoch), ...(haelt && { haelt }),
  };
}

// Radius eines Kreises, in den das Ding ganz hineinpasst
export const umkreis = (art) => { const { r, b, h } = DINGE[art]; return (r ?? Math.sqrt(b * b + h * h) / 2) * PIXEL; };
