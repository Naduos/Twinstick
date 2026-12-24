// Die Sendehalle: achteckig, die Zentrale steht fest in der Mitte. Der Boden besteht aus quadratischen Leuchtplatten.
import { eckwand } from '../kern/formen.js';

export const BREITE = 1600, HOEHE = 960, WAND = 40, SCHRAEG = 280;
export const MITTE = { x: BREITE / 2, y: HOEHE / 2 };
export const PLATTE = 80;
export const SPALTEN = (BREITE - 2 * WAND) / PLATTE, ZEILEN = (HOEHE - 2 * WAND) / PLATTE;
export const BOSSRADIUS = 110;

const L = WAND, R = BREITE - WAND, O = WAND, U = HOEHE - WAND, S = SCHRAEG;
// Rand des Bodens, im Uhrzeigersinn ab oben links
export const ACHTECK = [[L + S, O], [R - S, O], [R, O + S], [R, U - S], [R - S, U], [L + S, U], [L, U - S], [L, O + S]].map(([x, y]) => ({ x, y }));

export function arena() {
  const ecke = (x, y, dx, dy) => eckwand([{ x, y }, { x: x + dx * S, y }, { x, y: y + dy * S }]);
  return {
    breite: BREITE, hoehe: HOEHE,
    start: { x: MITTE.x, y: HOEHE - 120 },           // mit Aufzug gilt dessen Kabine
    waende: [
      { x: 0, y: 0, b: BREITE, h: WAND }, { x: 0, y: U, b: BREITE, h: WAND },
      { x: 0, y: WAND, b: WAND, h: HOEHE - 2 * WAND }, { x: R, y: WAND, b: WAND, h: HOEHE - 2 * WAND },
      ecke(L, O, 1, 1), ecke(R, O, -1, 1), ecke(R, U, -1, -1), ecke(L, U, 1, -1),
    ],
    // Niemand fährt durch den Tank. Schüsse fliegen darüber und treffen den Boss.
    einrichtung: [{ art: 'zentrale', ...MITTE, radius: BOSSRADIUS - 6 }],
  };
}

// Platte an einer Stelle der Halle, oder null
export function platteBei(x, y) {
  const i = Math.floor((x - WAND) / PLATTE), j = Math.floor((y - WAND) / PLATTE);
  return i < 0 || j < 0 || i >= SPALTEN || j >= ZEILEN ? null : { i, j };
}
export const plattenmitte = (i, j) => ({ x: WAND + (i + 0.5) * PLATTE, y: WAND + (j + 0.5) * PLATTE });

// Alle Platten, von denen man etwas sieht. In den Ecken liegt Wand.
export const PLATTEN = Array.from({ length: SPALTEN * ZEILEN }, (_, n) => ({ i: n % SPALTEN, j: Math.floor(n / SPALTEN) })).filter(({ i, j }) => {
  const m = plattenmitte(i, j), h = PLATTE / 2;
  return Math.max(0, Math.abs(m.x - MITTE.x) - h) + Math.max(0, Math.abs(m.y - MITTE.y) - h) < (R - L) / 2 + (U - O) / 2 - S;
});
