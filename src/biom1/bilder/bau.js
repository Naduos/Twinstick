// Was im Insektenbau herumsteht: Eier, eingesponnene Beute, Schleimblasen und der Opferaltar
import { FLACH, RUND, kasten, kreis, linie, rundum, vieleck } from './teile.js';
import { streu } from '../../kern/pixel/farben.js';

// reif von 0 bis 1: wird grün und schwillt an, kurz bevor es platzt
export function eiteile(g, w, reif = 0) {
  const c = Math.cos(w), s = Math.sin(w), gruen = reif > 0.15, f = gruen ? 'gruen' : 'knochen', r = g * (1 + reif * 0.45);
  const q = (k, gross, farbe, ton, z) => kreis(c * k, s * k, gross, farbe, ton, z);
  return [
    q(-r * 0.35, r, f, gruen ? 2 : 1), q(r * 0.4, r * 0.78, f, gruen ? 2 : 1), q(-r * 0.3, r - 1, f, gruen ? 3 : 2, RUND), q(r * 0.4, r * 0.66, f, 3, RUND),
    q(-r * 0.1, r * 0.42, gruen ? 'gruen' : 'violett', gruen ? 5 : 1, FLACH), linie(-s * r * 0.6 - c, c * r * 0.6 - s, s * r * 0.3 + c * r * 0.6, -c * r * 0.3 + s * r * 0.6, 0.9, f, gruen ? 4 : 0, FLACH),
  ];
}
export const EIGROESSE = [4.2, 5.2, 6.2];
const ei = (n) => ({ b: 24, h: 24, teile: () => eiteile(EIGROESSE[n], n * 2.1 + 0.6) });

// Ein Roboter liegt aufgeschnitten auf dem Altar, umringt von Krallen. Funken und Zucken malt opfer.js darüber.
const altar = () => [
  ...rundum(11, (a, i) => {
    const w = a + streu(i, 1, 9) * 0.25, r = 25 + streu(i, 2, 9) * 7, [c, s] = [Math.cos, Math.sin];
    return [
      linie(c(w) * 14, s(w) * 14, c(w + 0.22) * r * 0.78, s(w + 0.22) * r * 0.78, 4.6, 'knochen', 2),
      linie(c(w + 0.22) * r * 0.78, s(w + 0.22) * r * 0.78, c(w + 0.5) * r, s(w + 0.5) * r, 2.4, 'knochen', 4),
    ];
  }),
  kreis(0, 0, 21, 'chitin', 3), kreis(0, 0, 19, 'chitin', 4, RUND), kreis(0, 0, 14, 'violett', 0, FLACH),
];

export const BAU = {
  ei0: ei(0), ei1: ei(1), ei2: ei(2),
  beutebuendel: { b: 48, h: 48, teile: () => [
    ...[[-22, -13], [-20, 14], [21, -12], [22, 11], [2, -21], [-3, 21]].map(([x, y]) => linie(x * 0.5, y * 0.5, x, y, 1.3, 'knochen', 3, FLACH)),
    kasten(0, 8, 21, 6, 'kette', 3, { ecke: 1 }), kasten(0, -8, 21, 6, 'kette', 3, { ecke: 1 }), kasten(0, 0, 18, 15, 'metall', 3, { ecke: 4, rost: 0.6 }),
    kreis(-6, 5, 7, 'knochen', 2, { rund: true, rost: 0.4 }), kreis(-9, -4, 6, 'knochen', 2, { rund: true, rost: 0.4 }), kreis(0, 9, 4, 'knochen', 2, RUND),
    linie(-6, -8, 9, 6, 1, 'knochen', 4, FLACH), linie(-2, -11, 11, 1, 1, 'knochen', 3, FLACH), linie(-8, 0, 7, 10, 1, 'knochen', 4, FLACH),
    kreis(6, -2, 2.6, 'kette', 1), kreis(6, -2, 1, 'orange', 3, FLACH),
  ] },
  schleimblase: { b: 28, h: 26, teile: () => [
    kreis(-1, 1, 9.5, 'schleim', 2), kreis(-1, 1, 8.5, 'schleim', 3, RUND), kreis(8, 5, 4.5, 'schleim', 3, RUND), kreis(5, -6, 3, 'schleim', 3, RUND),
    kreis(-4, -3, 2.4, 'schleim', 5, FLACH), kreis(7, 4, 1.1, 'schleim', 5, FLACH),
  ] },
  altar: { b: 72, h: 72, teile: altar, licht: { farbe: 'violett', radius: 46 } },
};

export const opferteile = () => [
  // abgerissene Arme und Kabel, Ketten, Rumpf mit aufgebrochener Mitte und noch glimmendem Auge
  linie(-9, 9, -18, 15, 3.4, 'metall', 4), linie(10, 9, 19, 14, 3.4, 'metall', 4), linie(-9, -9, -18, -14, 2.2, 'orange', 2), linie(9, -9, 18, -15, 2.2, 'blau', 2),
  kasten(0, 10.5, 27, 7, 'kette', 4, { ecke: 1 }), kasten(0, -10.5, 27, 7, 'kette', 4, { ecke: 1 }), kasten(0, 0, 25, 18, 'metall', 4, { ecke: 4, rost: 0.5 }),
  vieleck([[-9, -5], [0, -7], [5, -1], [1, 6], [-8, 5]], 'kette', 0, FLACH), linie(-7, 1, 2, 3, 1.4, 'orange', 3, FLACH), linie(-3, -5, 0, 4, 1.4, 'gelb', 3, FLACH), linie(-6, 3, -1, -3, 1, 'blau', 4, FLACH),
  kreis(8, 0, 3.6, 'metall', 1), kreis(8, 0, 2, 'blau', 4, FLACH),
  // festgezurrt von Krallen
  linie(-4, -17, -5, -9, 2.4, 'knochen', 4), linie(5, -17, 4, -9, 2.4, 'knochen', 4), linie(-4, 17, -5, 9, 2.4, 'knochen', 4), linie(5, 17, 4, 9, 2.4, 'knochen', 4),
];
