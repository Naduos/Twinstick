// Technik der Station und Schrott
import { FLACH, RUND, gedreht, kasten, kreis, linie, ring, vieleck } from './teile.js';

const container = (farbe) => [
  kasten(0, 0, 58, 26, farbe, 2, { ecke: 1, rost: 0.35 }),
  ...Array.from({ length: 12 }, (_, i) => kasten(-24.7 + i * 4.5, 0, 1.6, 20, farbe, i % 2 ? 1 : 3, FLACH)),
  kasten(0, -11.6, 56, 1.6, farbe, 4, FLACH), kasten(-27, 0, 3, 25, 'metall', 2), kasten(27, 0, 3, 25, 'metall', 2),
  kasten(12, 0, 13, 9, 'huelle', 3, { rost: 0.4 }), kasten(12, 0, 9, 1.4, 'kette', 1, FLACH),
];
const wrack = (reihe) => [
  linie(-11, 7, -20, 13, 3, 'kette', 3), linie(9, -8, 17, -15, 3, 'metall', 2),
  kasten(0, 9, 24, 7, 'kette', 2, { ecke: 1 }), kasten(-3, -10, 18, 6, 'kette', 2, { ecke: 1 }), kasten(0, 0, 21, 17, reihe, 2, { ecke: 3, rost: 0.9 }),
  vieleck([[-3, -6], [5, -8], [9, 1], [3, 6], [-2, 3], [-6, 1]], 'kette', 0, FLACH),
  linie(-1, -3, 5, 3, 1.4, 'orange', 3, FLACH), linie(2, 4, 6, -4, 1.2, 'gelb', 3, FLACH), kreis(-8, 2, 3, 'kette', 1), kreis(-8, 2, 1.4, 'gelb', 2, FLACH),
];
const schrott = [
  kasten(-10, 4, 18, 8, 'gegner', 2, { dreh: 0.5, rost: 0.9 }), kasten(9, 7, 16, 9, 'metall', 2, { dreh: -0.4, rost: 0.8 }), ring(12, -7, 6, 3, 'kette', 3),
  linie(-18, -8, 4, -12, 3, 'metall', 3), kasten(0, -1, 14, 13, 'kiste', 2, { dreh: 0.9, rost: 0.9 }), linie(-4, 10, 12, -3, 2.4, 'metall', 4),
  kreis(-1, -2, 4, 'kette', 1), kreis(-13, -3, 3.4, 'metall', 3), linie(-16, 12, -5, 6, 2, 'orange', 2),
];

export const STATION = {
  containerOrange: { b: 62, h: 30, teile: () => container('orange') },
  containerMint: { b: 62, h: 30, teile: () => container('mint') },
  silo: { b: 38, h: 38, teile: () => [
    kreis(0, 0, 17, 'huelle', 2), kreis(0, 0, 15, 'huelle', 3, { rund: true, rost: 0.25 }), ring(0, 0, 9.5, 1.2, 'huelle', 1, FLACH),
    kreis(0, 0, 4, 'metall', 2), kreis(0, 0, 2.4, 'gelb', 3, FLACH), linie(-16, 0, -10, 0, 2, 'metall', 1), linie(10, 0, 16, 0, 2, 'metall', 1),
  ] },
  solarfeld: { b: 54, h: 34, teile: () => [
    kasten(0, 9, 3, 12, 'metall', 2), kasten(0, 0, 50, 22, 'huelle', 3),
    ...[-18, -6, 6, 18].flatMap((x) => [-5, 5].flatMap((y) => [kasten(x, y, 10.4, 8.4, 'blau', 1), linie(x - 4, y + 2, x + 1, y - 3, 1, 'blau', (x + y) % 4 ? 2 : 4, FLACH)])),
  ] },
  antenne: { b: 40, h: 40, teile: () => [
    linie(-13, 14, 0, 0, 2, 'metall', 2), linie(13, 14, 0, 0, 2, 'metall', 2), linie(0, -17, 0, 0, 2, 'metall', 2),
    kreis(0, 0, 15, 'huelle', 3), kreis(0, 0, 13, 'huelle', 2, RUND), ring(0, 0, 8, 1, 'huelle', 1, FLACH), linie(0, 0, 6, -7, 2, 'metall', 4), kreis(6, -7, 2.6, 'orange', 4, FLACH),
  ] },
  frachtkiste: { b: 22, h: 22, teile: () => [
    kasten(0, 0, 18, 18, 'kiste', 3, { rost: 0.4 }), kasten(-6, 0, 3, 19, 'metall', 2), kasten(6, 0, 3, 19, 'metall', 2), kasten(0, 0, 5, 5, 'metall', 3),
  ] },
  rohr: { b: 68, h: 18, teile: () => [
    kasten(0, 0, 62, 8, 'huelle', 3, { rost: 0.5 }), kasten(0, -2.4, 60, 1.2, 'huelle', 5, FLACH), ...[-29, -9, 11, 29].map((x) => kasten(x, 0, 4, 12, 'metall', 2, { ecke: 1 })),
    kasten(21, 0, 9, 7, 'sand', 3, { ecke: 3 }),
  ] },
  wrack0: { b: 46, h: 46, teile: () => gedreht(wrack('oliv'), 0.4) },
  wrack1: { b: 46, h: 46, teile: () => gedreht(wrack('gegner'), 2.4) },
  wrack2: { b: 46, h: 46, teile: () => gedreht(wrack('kiste'), -0.8) },
  schrott0: { b: 46, h: 42, teile: () => schrott },
  schrott1: { b: 46, h: 46, teile: () => gedreht(schrott, 2) },
  rumpf: { b: 98, h: 40, teile: () => [
    vieleck([[-44, -9], [-20, -16], [24, -15], [44, -6], [46, 7], [20, 15], [-22, 14], [-40, 8]], 'huelle', 2, { rost: 0.5 }),
    vieleck([[-14, -12], [4, -13], [9, -3], [2, 9], [-12, 11], [-17, 2]], 'kette', 0, FLACH),
    linie(-14, -5, 7, -8, 2, 'metall', 2), linie(-14, 4, 4, 5, 2, 'metall', 2), linie(-4, -12, -6, 10, 2, 'metall', 1),
    kasten(30, 0, 14, 17, 'huelle', 3, { ecke: 3, rost: 0.4 }), kasten(33, 0, 7, 10, 'blau', 0, FLACH), linie(31, -3, 35, 2, 1, 'blau', 3, FLACH), kasten(-30, 0, 9, 13, 'orange', 2, { rost: 0.8 }),
  ] },
};
