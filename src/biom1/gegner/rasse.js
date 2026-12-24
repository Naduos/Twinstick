// Körperteile, die alle Insekten der Rasse gemeinsam haben. Alles zeigt nach rechts, Maße in Bildpunkten, g = Größe.
import { FLACH, RUND, kasten, kreis, linie, vieleck } from '../bilder/teile.js';

export const beide = (mache) => [-1, 1].flatMap(mache);

export const beine = (g = 1, ton = 4) => beide((s) => [[-2, -7, -13], [1, 1, 3]].flatMap(([a, b, c]) => [
  linie(a * g, s * 2, b * g, s * 9 * g, 1.6, 'chitin', 5), linie(b * g, s * 9 * g, c * g, s * 15 * g, 1.2, 'violett', ton),
]));
export const kaeferbeine = (g) => beide((s) => [-3, 0, 3].map((x) => linie(x, s * 3, x * 1.5, s * g, 1.2, 'chitin', 5)));

// Dreieckiger Kopf mit großen Augen und Fühlern
export const kopf = (x, g = 1, ton = 3, auge = 'pink') => [
  ...beide((s) => [linie(x + 2 * g, s * 1.5 * g, x + 9 * g, s * 7 * g, 0.9, 'violett', 4, FLACH)]),
  vieleck([[x - 3 * g, -2 * g], [x, -5.2 * g], [x + 6 * g, -0.8 * g], [x + 6 * g, 0.8 * g], [x, 5.2 * g], [x - 3 * g, 2 * g]], 'violett', ton),
  ...beide((s) => [kreis(x + 0.4 * g, s * 3.9 * g, 2 * g, auge, 3, FLACH), kreis(x + 0.8 * g, s * 3.6 * g, 0.9 * g, auge, 5, FLACH)]),
];

// Fangarm mit Klinge. auf: 0 = angelegt wie bei einer Gottesanbeterin, 1 = zugeschlagen
export function fangarm(s, x, auf, g = 1) {
  const e = auf ? [x + 11 * g, s * 9 * g] : [x + 9 * g, s * 11 * g], h = auf ? [x + 25 * g, s * 3 * g] : [x + 17 * g, s * 4.5 * g];
  const n = [e[0] - (h[1] - e[1]) * 0.18, e[1] + (h[0] - e[0]) * 0.18 * s], bei = (a) => [e[0] + (h[0] - e[0]) * a, e[1] + (h[1] - e[1]) * a];
  return [
    linie(x, s * 2.5, ...e, 3 * g, 'violett', 3), vieleck([[e[0] - 1.5, e[1] - s * 1.5], n, h], 'knochen', 4),
    ...[0.3, 0.55].map(bei).map(([a, b]) => linie(a, b, a - 0.5, b - s * 2.6 * g, 1, 'knochen', 5, FLACH)),
  ];
}

export const leib = (lang, breit, ton = 2) => [
  vieleck([[-3, -breit * 0.5], [-8, -breit], [-lang * 0.75, -breit * 0.8], [-lang, 0], [-lang * 0.75, breit * 0.8], [-8, breit], [-3, breit * 0.5]], 'violett', ton),
  ...[0.35, 0.55, 0.75].map((a) => linie(-lang * a, -breit * 0.75, -lang * a, breit * 0.75, 1, 'violett', ton + 2, FLACH)), linie(-5, 0, -lang * 0.85, 0, 1, 'violett', 5, FLACH),
];
export const brust = (ton = 3) => kasten(3, 0, 13, 5, 'violett', ton, { ecke: 2 });

// Weicher Körper aus Kugeln, der sich beim Kriechen windet. w: Stand der Bewegung im Bogenmaß
export const wurm = (w, xs, r, farbe, ton) => xs.map((x, i) => kreis(x, Math.sin(w + i) * 1.3, r * (0.8 + 0.3 * Math.sin(((i + 0.6) / xs.length) * Math.PI)), farbe, ton - (i % 2), RUND));
