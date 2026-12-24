import { neuerGegner } from '../kern/schaden.js';
import { waehle } from '../kern/zufall.js';
import { alleArten, artVon } from './arten.js';
import { STAERKEN } from './staerken.js';

// Ohne art oder staerke entscheidet der Zufall.
export function stelleAuf(z, { x, y, art = waehle(z.zufall, alleArten()), staerke = waehle(z.zufall, Object.keys(STAERKEN)) }) {
  const g = neuerGegner(z, { ...STAERKEN[staerke], art, staerke, x, y, wach: false, frei: false, blick: { x: 0, y: 1 }, zustand: '', bis: 0 });
  artVon(g).neu(z, g);
  return g;
}

// Nur zum Testen: "#gegner" hinter der Adresse stellt alle Varianten auf, immer wieder neu.
export const testlauf = () => globalThis.location?.hash === '#gegner';

export function stelleTestAuf(z) {
  const { x, y } = z.welt.start;
  alleArten().forEach((art, zeile) => {
    Object.keys(STAERKEN).forEach((staerke, spalte) => {
      stelleAuf(z, { x: x + (spalte - 1) * 260, y: y + (zeile ? 290 : -290), art, staerke });
    });
  });
}
