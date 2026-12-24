// Fertige Pixelbilder für die Basis. Malen: maleEinrichtung(ctx, 'fass', x, y)
import { PIXEL, figur, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { GEBAEUDE } from './gebaeude.js';
import { LAGER } from './lager.js';
import { TECHNIK } from './technik.js';

export const EINRICHTUNG = { ...LAGER, ...TECHNIK, ...GEBAEUDE };
const FLACH = new Set(['aufzug', 'aufzugStart', 'truemmer', 'foerderband']);         // liegt am Boden, wirft kaum Schatten

// Größe in Weltmaßen, zum Beispiel für die Kollision
export const groesseVon = (art, viertel = 0) => {
  const { b, h } = EINRICHTUNG[art];
  return viertel % 2 ? { b: h * PIXEL, h: b * PIXEL } : { b: b * PIXEL, h: h * PIXEL };
};

// (x, y) ist die Mitte. viertel dreht um 0, 90, 180 oder 270 Grad (0 bis 3).
export function maleEinrichtung(ctx, art, x, y, viertel = 0) {
  const e = EINRICHTUNG[art], quer = viertel % 2;
  if (e.licht) maleSchein(ctx, x, y, e.licht.radius, e.licht.farbe, 0.3);
  maleFigur(ctx, figur(`einrichtung/${art}/${viertel}`, quer ? e.h : e.b, quer ? e.b : e.h, e.teile, viertel * (Math.PI / 2)), x, y, FLACH.has(art) ? 1 : 4);
}
