import { KEYWORDS, beschreibung } from '../../kern/gegenstaende.js';

// Kleine Pixelschrift für Nebensachen: 5 hoch und meist 3 breit, nur Großbuchstaben.
const ZEICHEN = Object.fromEntries([
  'A 010 101 111 101 101', 'B 110 101 110 101 110', 'C 011 100 100 100 011', 'D 110 101 101 101 110', 'E 111 100 110 100 111',
  'F 111 100 110 100 100', 'G 0111 1000 1011 1001 0111', 'H 101 101 111 101 101', 'I 1 1 1 1 1', 'J 001 001 001 101 010',
  'K 101 101 110 101 101', 'L 100 100 100 100 111', 'M 10001 11011 10101 10001 10001', 'N 1001 1101 1011 1001 1001',
  'O 010 101 101 101 010', 'P 110 101 110 100 100', 'Q 010 101 101 111 011', 'R 110 101 110 101 101', 'S 011 100 010 001 110',
  'T 111 010 010 010 010', 'U 101 101 101 101 111', 'V 101 101 101 101 010', 'W 10001 10001 10101 11011 10001',
  'X 101 101 010 101 101', 'Y 101 101 010 010 010', 'Z 111 001 010 100 111', 'Ä 101 010 101 111 101', 'Ö 101 000 111 101 111',
  'Ü 101 000 101 101 111', '0 010 101 101 101 010', '1 010 110 010 010 111', '2 110 001 010 100 111', ', 00 00 00 01 10', '- 00 00 11 00 00', '? 110 001 010 000 010',
].map((z) => { const [zeichen, ...zeilen] = z.split(' '); return [zeichen, zeilen]; }));

const LEER = 3;                        // Breite einer Lücke zwischen zwei Wörtern
const hole = (c) => ZEICHEN[c] ?? ZEICHEN['?'];
export const kannKlein = (text) => [...text.toUpperCase()].every((c) => c === ' ' || ZEICHEN[c]);
export const kleinbreite = (text) => [...text.toUpperCase()].reduce((b, c) => b + (c === ' ' ? LEER : hole(c)[0].length + 1), -1);

// Beginnt links oben bei (x, y)
export function maleKlein(stift, text, x, y, farbe) {
  for (const c of text.toUpperCase()) {
    if (c === ' ') { x += LEER; continue; }
    hole(c).forEach((zeile, j) => [...zeile].forEach((an, i) => { if (an === '1') stift.kasten(x + i, y + j, 1, 1, farbe); }));
    x += hole(c)[0].length + 1;
  }
}

// Alle Keywords eines Gegenstands. Ist die Liste zu lang für das Feld, rücken sie enger zusammen.
const PLATZ_DA = 189;
export function keywordzeile(g) {
  const woerter = beschreibung(g).keywords.map((k) => KEYWORDS[k]), zeile = woerter.join(', ');
  return kleinbreite(zeile) <= PLATZ_DA ? zeile : woerter.join(',');
}
