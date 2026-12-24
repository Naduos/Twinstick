// Kleines Bild einer Taste, passend zum Gerät des Spielers: rundes A am Controller, eckiges F auf der Tastatur.
import { geraetVonPlatz } from '../eingabe/plaetze.js';
import { figur, maleFigur } from './bilder.js';
import { maleText } from './schrift.js';

// Namen wie in eingabe/format.js
export const BESCHRIFTUNG = {
  aufheben: { controller: 'A', tastatur: 'F' },
  schulterL: { controller: 'L1', tastatur: 'Q' },
  schulterR: { controller: 'R1', tastatur: 'E' },
};

// Mitte bei (x, y). platz: für welchen Spieler die Taste gilt
export function maleTaste(ctx, taste, platz, x, y) {
  const geraet = geraetVonPlatz(platz), text = BESCHRIFTUNG[taste][geraet], b = text.length * 6 + 7;
  const rund = geraet === 'controller' && text.length === 1;
  maleFigur(ctx, figur(`taste/${rund}/${b}`, b + 2, 15, () => [
    rund ? { form: 'kreis', r: 6.4, farbe: 'gruen', ton: 2 } : { form: 'kasten', b, h: 13, ecke: 2, farbe: 'metall', ton: 1 },
  ]), x, y);
  maleText(ctx, text, x, y, 'metall');
}
