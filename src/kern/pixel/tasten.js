// Kleines Bild einer Taste, passend zum Gerät des Spielers: rundes A am Controller, eckiges F auf der Tastatur.
import { geraetVonPlatz } from '../eingabe/plaetze.js';
import { figur, maleFigur } from './bilder.js';
import { maleText } from './schrift.js';

// Namen wie in eingabe/format.js
export const BESCHRIFTUNG = {
  aufheben: { controller: 'A', tastatur: 'F' },
  schulterL: { controller: 'L1', tastatur: 'Q' },
  schulterR: { controller: 'R1', tastatur: 'E' },
  fertig: { controller: 'B', tastatur: 'Enter' },
  ablegen: { controller: 'X', tastatur: 'R' },
  geben: { controller: 'Y', tastatur: 'G' },
};

const KNOPFFARBE = { A: 'gruen', B: 'rot', X: 'blau', Y: 'gelb' };

const textVon = (taste, platz) => BESCHRIFTUNG[taste][geraetVonPlatz(platz)];
export const tastenbreite = (taste, platz) => textVon(taste, platz).length * 6 + 7;      // in Bildpunkten

// Mitte bei (x, y). platz: für welchen Spieler die Taste gilt
export function maleTaste(ctx, taste, platz, x, y) {
  const geraet = geraetVonPlatz(platz), text = textVon(taste, platz), b = tastenbreite(taste, platz);
  const rund = geraet === 'controller' && text.length === 1;
  const farbe = rund ? KNOPFFARBE[text] : 'metall';
  maleFigur(ctx, figur(`taste/${farbe}/${b}`, b + 2, 15, () => [
    rund ? { form: 'kreis', r: 6.4, farbe, ton: 2 } : { form: 'kasten', b, h: 13, ecke: 2, farbe, ton: 1 },
  ]), x, y);
  maleText(ctx, text, x, y, 'metall');
}
