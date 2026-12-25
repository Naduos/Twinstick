// Alle Farben der Pixelgrafik. Jede Reihe geht von dunkel (0) nach hell (5).
// Nur diese Farben benutzen, damit alles zusammenpasst.
export const REIHEN = {
  boden: ['#0b1012', '#131b1d', '#1c2727', '#283533', '#38463f', '#4e5c4f'],
  bodenWarm: ['#120f0c', '#1f1a13', '#33291b', '#4b3b24', '#6b5230', '#947040'],
  wand: ['#06090d', '#0c1217', '#141d23', '#202c33', '#36474d', '#5f7672'],
  metall: ['#12171a', '#28323a', '#465459', '#6d7e7e', '#a0ada3', '#d8dcc4'],
  kette: ['#07090b', '#0f1316', '#1a2024', '#2b3438', '#434e50', '#66726f'],
  gegner: ['#1a0d0c', '#371712', '#602619', '#8f3b20', '#c2602f', '#eb9a58'],
  kiste: ['#1a120a', '#33220f', '#573a17', '#815722', '#ad7d38', '#d9ac62'],
  oliv: ['#0f1410', '#1d271c', '#33422c', '#4f6240', '#75875a', '#a5b381'],
  gelb: ['#2a1606', '#5c340c', '#965a12', '#cf8a1e', '#f4bd42', '#ffedab'],
  mint: ['#06201d', '#0d4138', '#1a725e', '#34ad88', '#72e6bc', '#d8ffea'],
  tuerkis: ['#04191d', '#0a3b42', '#137079', '#22b3b8', '#66ece6', '#e0fffb'],     // nur für Einzigartiges und den Zeitstopp
  gruen: ['#0b1f0c', '#153d17', '#246b25', '#3c9e36', '#74cf58', '#d6f7b0'],
  violett: ['#170a26', '#31154f', '#57268a', '#8544c4', '#b57cf0', '#ead6ff'],
  pink: ['#2a0620', '#5a0f45', '#95206f', '#d43f9e', '#ff7cc6', '#ffd3ec'],
  blau: ['#07182a', '#0c3355', '#135c8e', '#1c93cc', '#5ad0ff', '#d6f7ff'],
  orange: ['#2a1005', '#5c2408', '#9a410e', '#de6a18', '#ff9c40', '#ffe2ae'],
  rot: ['#22050a', '#4c0a13', '#88131f', '#ce242e', '#ff5a4e', '#ffc6aa'],
  feuer: ['#3a0d08', '#8a2208', '#d9500e', '#ff9420', '#ffd65a', '#fff8d8'],
  rauch: ['#0a0c0e', '#14181a', '#20262a', '#30383a', '#454e4e', '#606a66'],
};
// Für Lebensbalken: von fast leer (0) bis voll (5)
export const LEBENSREIHE = ['#ce242e', '#e05a28', '#ef9030', '#f4bd42', '#b4c244', '#5dbf4a'];
export const UMRISS = '#05070b';
export const SPIELERREIHE = ['blau', 'orange'];      // passend zu FARBEN in werte.js

// "Zittern" zwischen zwei Farbstufen: so entstehen weiche Übergänge aus wenigen Farben.
const MUSTER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const raster = (x, y) => (MUSTER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
export const stufe = (n) => (n < 0 ? 0 : n > 5 ? 5 : n | 0);

// Immer gleicher "Zufall" pro Stelle, nur fürs Malen. Für Spielregeln weiter zufall.js benutzen.
export function streu(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
