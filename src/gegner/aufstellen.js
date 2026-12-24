import { neuerGegner } from '../kern/schaden.js';
import { station } from '../kern/run.js';
import { waehle } from '../kern/zufall.js';
import { alleArten, artVon, artenIn } from '../kern/gegner/arten.js';
import { STAERKEN } from './staerken.js';
import { werteJetzt } from './steigerung.js';

// Ohne art oder staerke entscheidet der Zufall, unter allen Arten des Bioms, in dem man gerade ist.
export function stelleAuf(z, { x, y, art = waehle(z.zufall, artenIn(station(z).biom)), staerke = waehle(z.zufall, Object.keys(STAERKEN)) }) {
  const werte = werteJetzt(z, (artVon({ art }).staerken ?? STAERKEN)[staerke]);
  const g = neuerGegner(z, { ...werte, art, staerke, x, y, wach: false, frei: false, blick: { x: 0, y: 1 }, zustand: '', bis: 0, friert: true });
  artVon(g).neu(z, g);
  return g;
}

// Nur zum Testen, hinter der Adresse: "#gegner" stellt alle Arten in Wellen auf, immer zwei Arten zugleich.
// "#gegner-scharfschuetze" stellt nur diese eine Art auf.
const hash = () => globalThis.location?.hash ?? '';
export const testlauf = () => hash().startsWith('#gegner');

const WELLEN = [
  ['explodierer', 'schlaeger'], ['einzelschuetze', 'salvenschuetze'], ['faecherschuetze', 'scharfschuetze'], ['schlaeger', 'springer'],
];

export function stelleTestAuf(z) {
  const { x, y } = z.welt.start;
  const nur = hash().slice('#gegner-'.length);
  const arten = alleArten().includes(nur) ? [nur] : WELLEN[z.gegnerWelle++ % WELLEN.length];
  arten.forEach((art, zeile) => {
    Object.keys(STAERKEN).forEach((staerke, spalte) => {
      stelleAuf(z, { x: x + (spalte - 1) * 260, y: y + (zeile ? 290 : -290), art, staerke });
    });
  });
}
