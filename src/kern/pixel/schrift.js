// Pixelschrift: Großbuchstaben, Ziffern und ein paar Zeichen, 5 breit und 7 hoch.
import { REIHEN, UMRISS } from './farben.js';
import { figurAus, maleFigur } from './bilder.js';
import { schimmer } from './schimmer.js';

// Pro Zeichen 7 Zeilen, jede Zeile ist eine Zahl mit 5 Bits (16 = ganz links, 1 = ganz rechts).
const ZEICHEN = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  Ä: [10, 0, 14, 17, 31, 17, 17], Ö: [10, 0, 14, 17, 17, 17, 14], Ü: [17, 0, 17, 17, 17, 17, 14],
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31],
  3: [31, 2, 4, 2, 1, 17, 14], 4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14],
  6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 17, 14, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 2, 12],
  '/': [1, 1, 2, 4, 8, 16, 16], ':': [0, 4, 0, 0, 4, 0, 0], '.': [0, 0, 0, 0, 0, 4, 0], ',': [0, 0, 0, 0, 4, 4, 8],
  '%': [24, 25, 2, 4, 8, 19, 3], '-': [0, 0, 0, 14, 0, 0, 0], '!': [4, 4, 4, 4, 4, 0, 4], '?': [14, 17, 1, 2, 4, 0, 4], ' ': [0, 0, 0, 0, 0, 0, 0],
};
export const kann = (text) => [...text.toUpperCase()].every((c) => ZEICHEN[c]);

// Breite in Bildpunkten, mit Umriss
export const textbreite = (text, gross = 1) => ([...text].length * 6 - 1) * gross + 2;

function textbild(text, reihe, gross) {
  const b = textbreite(text, gross), h = 7 * gross + 2, farben = new Array(b * h).fill(null);
  const setze = (x, y, f) => { if (f !== UMRISS || !farben[y * b + x]) farben[y * b + x] = f; };
  [...text.toUpperCase()].forEach((c, i) => (ZEICHEN[c] ?? ZEICHEN['?']).forEach((zeile, y) => {
    for (let x = 0; x < 5; x++) {
      if (!(zeile & (16 >> x))) continue;
      for (let n = 0; n < gross * gross; n++) {
        const px = 1 + (i * 6 + x) * gross + (n % gross), py = 1 + y * gross + Math.floor(n / gross);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) setze(px + dx, py + dy, UMRISS);
        setze(px, py, REIHEN[reihe][y < 4 ? 5 : 4]);
      }
    }
  }));
  return { b, h, farben };
}

// Malt mit der Mitte bei (x, y). reihe: Name aus farben.js, gross: ganze Zahl. Türkise Schrift schimmert von selbst.
export function maleText(ctx, text, x, y, reihe = 'metall', gross = 1) {
  const name = `text/${reihe}/${gross}/${text}`, f = figurAus(name, () => textbild(text, reihe, gross));
  maleFigur(ctx, reihe === 'tuerkis' ? schimmer(f, name, false) : f, x, y);
}
