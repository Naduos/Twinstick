// Fels, Kristalle, Pflanzen, Knochen und was die Insekten draußen hinterlassen
import { FLACH, gedreht, kreis, linie, ring, rundum, vieleck } from './teile.js';

export const kokonteile = (offen = 0) => [
  ...[[-17, -8], [-16, 8], [17, -7], [17, 7]].map(([x, y]) => linie(x * 0.4, y * 0.3, x, y, 1.2, 'knochen', 3, FLACH)),
  ...[[-7, 6.5], [7, 5.4], [0, 8.6]].flatMap(([x, r]) => [kreis(x, 0, r, 'knochen', 3)]),
  ...[[-6, 6], [7, 5], [0, 8]].map(([x, r]) => kreis(x, 0, r, 'knochen', 3, { rund: true })),
  ...[-9, -5, -1, 3, 7].map((x) => linie(x - 2.5, -6, x + 1.5, 6, 0.9, 'knochen', 1, FLACH)),
  ...(offen ? [vieleck([[-9 * offen, -1], [-2, -6 * offen], [8 * offen, -2], [9 * offen, 2], [1, 6 * offen], [-7 * offen, 3]], 'bau', 1, FLACH)] : []),
  kreis(1, 0, 2.8 + 2 * offen, 'violett', 3, FLACH), kreis(1, 0, 1.2 + offen, 'violett', 5, FLACH),
];

export const WUESTE = {
  brocken: { b: 36, h: 32, teile: () => [
    vieleck([[-15, -4], [-6, -13], [7, -12], [15, -2], [12, 9], [-2, 13], [-13, 8]], 'fels', 3), vieleck([[-9, -4], [-3, -9], [6, -8], [9, -1], [2, 4], [-8, 3]], 'fels', 4),
    linie(-8, 5, 1, 9, 1, 'fels', 1, FLACH),
  ] },
  stein: { b: 20, h: 18, teile: () => [vieleck([[-7, -2], [-2, -6], [6, -4], [7, 3], [0, 6], [-6, 4]], 'fels', 3), vieleck([[-4, -2], [0, -4], [4, -2], [1, 1]], 'fels', 4, FLACH)] },
  kristall: { b: 38, h: 38, teile: () => [
    ...[[-9, 5, -15, -6, 5], [9, 6, 15, -4, 5], [-2, 7, -5, -16, 7], [5, 8, 8, -10, 6]].flatMap(([x, y, a, b, d]) => [
      vieleck([[x - d / 2, y], [a - d / 4, b + 4], [a, b], [a + d / 3, b + 4], [x + d / 2, y]], 'blau', 3),
      vieleck([[x, y - 1], [a, b + 3], [a + d / 4, b + 5], [x + d / 2 - 1, y - 1]], 'blau', 4, FLACH),
    ]), vieleck([[-14, 6], [-6, 3], [8, 4], [15, 7], [9, 12], [-8, 12]], 'fels', 2),
  ], licht: { farbe: 'blau', radius: 24 } },
  pflanze: { b: 34, h: 34, teile: () => [
    ...rundum(7, (w) => {
      const [x, y] = [Math.cos(w), Math.sin(w)], [u, v] = [Math.cos(w + 0.35) * 13, Math.sin(w + 0.35) * 13];
      return [linie(x * 3, y * 3, u, v, 4, 'oliv', 3), linie(x * 4, y * 4, u * 0.92, v * 0.92, 1, 'oliv', 5, FLACH), kreis(u, v, 2, 'orange', 4, FLACH)];
    }), kreis(0, 0, 4.5, 'orange', 3, { rund: true }), kreis(0, 0, 1.7, 'gelb', 4, FLACH),
  ] },
  rippen: { b: 104, h: 56, teile: () => [
    linie(-46, 2, 40, -2, 5, 'knochen', 3),
    ...Array.from({ length: 8 }, (_, i) => {
      const x = -36 + i * 9.5, g = 13 + Math.sin((i / 7) * Math.PI) * 11;
      return [-1, 1].flatMap((s) => [linie(x, 0, x - 3, s * g * 0.6, 3.2, 'knochen', 3), linie(x - 3, s * g * 0.6, x + 2, s * g, 2.4, 'knochen', 4)]);
    }).flat(), ...Array.from({ length: 9 }, (_, i) => kreis(-42 + i * 10, 1.6 - i * 0.4, 3.4, 'knochen', 4)),
  ] },
  schaedel: { b: 54, h: 48, teile: () => [
    vieleck([[-16, -11], [-4, -14], [9, -8], [22, -4], [22, 4], [9, 8], [-4, 14], [-16, 11], [-19, 0]], 'knochen', 3), linie(-15, 0, 16, 0, 1.4, 'knochen', 2, FLACH),
    kreis(-3, -7, 3.6, 'fels', 0, FLACH), kreis(-3, 7, 3.6, 'fels', 0, FLACH), kreis(17, -2, 1.2, 'fels', 0, FLACH), kreis(17, 2, 1.2, 'fels', 0, FLACH),
    linie(-14, -11, -24, -20, 4, 'knochen', 3), linie(-14, 11, -24, 20, 4, 'knochen', 3),
  ] },
  huegel: { b: 32, h: 32, teile: () => [
    kreis(0, 0, 14, 'sand', 2, { rost: 0.6 }), kreis(-1, -1, 10.5, 'sand', 3, { rund: true, rost: 0.5 }), ring(0, 0, 5.4, 1.6, 'sand', 4), kreis(0, 0, 4.6, 'fels', 0, FLACH),
  ] },
  kokon0: { b: 40, h: 40, teile: () => gedreht(kokonteile(), 0.5) },
  kokon1: { b: 40, h: 40, teile: () => gedreht(kokonteile(), 2.2) },
};
