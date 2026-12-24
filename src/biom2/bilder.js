// Pixelbilder für alles, was im Biom steht. Maße in Bildpunkten, Teile wie in kern/pixel/figur.js.
// Gelb leuchten nur Sporenpilze, damit man sie sofort erkennt.
import { einrichtungsbild } from '../kern/einrichtungsbild.js';

const kreis = (x, y, r, farbe, ton, mehr) => ({ form: 'kreis', x, y, r, farbe, ton, ...mehr });
const kasten = (x, y, b, h, farbe, ton, mehr) => ({ form: 'kasten', x, y, b, h, farbe, ton, ...mehr });
const linie = (x, y, x2, y2, dick, farbe, ton, mehr) => ({ form: 'linie', x, y, x2, y2, dick, farbe, ton, ...mehr });
const FLACH = { flach: true };
export const imKreis = (n, tu, ab = 0) => Array.from({ length: n }, (_, i) => { const w = ab + (i / n) * 2 * Math.PI; return tu(Math.cos(w), Math.sin(w), i, w); }).flat();

// Pilzhut von oben: gewölbt, mit Lamellenrand und Tupfen
export const hut = (r, farbe, ton, tupfen, mehr = {}) => [
  kreis(0, 0, r, farbe, Math.max(0, ton - 2)),
  kreis(0, -0.5, r - 1.5, farbe, ton, { rund: true }),
  ...tupfen.flatMap(([x, y, s]) => [kreis(x * r, y * r, s, mehr.tupfen ?? farbe, 5, FLACH)]),
];
const TUPFEN = [[-0.35, -0.42, 3], [0.3, -0.5, 2], [0.52, 0.05, 2.8], [0.1, 0.05, 3.4], [-0.55, 0.15, 2], [-0.15, 0.55, 2.6], [0.38, 0.55, 1.8]];
const riese = (r, farbe) => () => [
  ...imKreis(14, (c, s) => kreis(c * r, s * r, 3.2, farbe, 1)),
  ...hut(r, farbe, 3, TUPFEN),
  ...imKreis(18, (c, s) => linie(c * (r - 5), s * (r - 5), c * (r - 1.5), s * (r - 1.5), 1, farbe, 1, FLACH)),
];

const blatt = (c, s, von, bis, dick, farbe, ton) => {
  const nx = -s * dick, ny = c * dick, m = (von + bis) / 2;
  return [{ form: 'vieleck', punkte: [[c * von, s * von], [c * m + nx, s * m + ny], [c * bis, s * bis], [c * m - nx, s * m - ny]], farbe, ton },
    linie(c * von, s * von, c * (bis - 2), s * (bis - 2), 0.9, farbe, Math.max(0, ton - 1), FLACH)];
};
export const blaetter = (n, von, bis, dick, farbe, ton, ab = 0) => imKreis(n, (c, s, i) => blatt(c, s, von, bis - (i % 2) * 2, dick, farbe, ton), ab);

const BILDER = {
  riesenpilz: { b: 62, h: 62, teile: riese(27, 'violett'), licht: { farbe: 'violett', radius: 44 } },
  riesenpilzPink: { b: 62, h: 62, teile: riese(27, 'pink'), licht: { farbe: 'pink', radius: 44 } },
  riesenpilzBlau: { b: 68, h: 68, teile: riese(30, 'mint'), licht: { farbe: 'mint', radius: 48 } },
  pilz: { b: 22, h: 22, teile: () => hut(9, 'pink', 3, [[-0.3, -0.35, 1.6], [0.35, 0.1, 1.5], [-0.15, 0.45, 1.2]]), licht: { farbe: 'pink', radius: 18 } },
  pilzBlau: { b: 20, h: 20, teile: () => hut(8, 'mint', 3, [[-0.25, -0.3, 1.5], [0.35, 0.25, 1.4]]), licht: { farbe: 'mint', radius: 18 } },
  pilzgruppe: { b: 38, h: 38, teile: () => [
    kreis(8, 8, 8, 'mint', 1), kreis(8, 7.5, 6.8, 'mint', 3, { rund: true }), kreis(9, 6, 1.4, 'mint', 5, FLACH),
    kreis(-8, 7, 7, 'violett', 1), kreis(-8, 6.6, 5.8, 'violett', 3, { rund: true }), kreis(-9, 6, 1.2, 'violett', 5, FLACH),
    kreis(0, -5, 11, 'mint', 1), kreis(0, -5.5, 9.6, 'mint', 3, { rund: true }),
    kreis(-3, -9, 1.8, 'mint', 5, FLACH), kreis(4, -5, 2, 'mint', 5, FLACH), kreis(-3, -1, 1.3, 'mint', 5, FLACH),
  ], licht: { farbe: 'mint', radius: 28 } },
  sporenpilz: { b: 40, h: 40, teile: () => sporenkappe(14, 0), licht: { farbe: 'gelb', radius: 30 } },
  alienblume: { b: 34, h: 34, teile: () => [
    ...blaetter(7, 3, 15, 3, 'gruen', 1), ...blaetter(6, 2, 11, 3, 'blau', 3, 0.3),
    kreis(0, 0, 4, 'pink', 3, { rund: true }), kreis(-1, -1, 1.2, 'pink', 5, FLACH),
  ], licht: { farbe: 'blau', radius: 20 } },
  alienknolle: { b: 44, h: 44, teile: () => [
    ...imKreis(7, (c, s, i) => [linie(c * 9, s * 9, c * 18 - s * 3, s * 18 + c * 3, 3.4, 'gruen', 1), kreis(c * 18 - s * 3, s * 18 + c * 3, 2.2, i % 2 ? 'pink' : 'mint', 4, FLACH)]),
    kreis(0, 0, 13.5, 'gruen', 1), kreis(0, 0, 12, 'gruen', 2, { rund: true }),
    ...imKreis(5, (c, s) => kreis(c * 6.5, s * 6.5, 2.2, 'mint', 4, FLACH), 0.4), kreis(0, 0, 3, 'mint', 5, FLACH),
  ], licht: { farbe: 'mint', radius: 26 } },
  stamm: { b: 68, h: 24, teile: () => [
    kasten(0, 0, 60, 15, 'kiste', 1, { ecke: 2, rost: 0.5 }), kasten(0, -2, 56, 8, 'kiste', 2, { rost: 0.6 }),
    linie(-26, 1, 20, 2, 1, 'kiste', 0, FLACH), linie(-12, -4, 27, -4, 1, 'kiste', 0, FLACH),
    kreis(29, 0, 6.5, 'kiste', 3), kreis(29, 0, 4, 'kiste', 1, FLACH), kreis(29, 0, 2, 'kiste', 3, FLACH),
    kreis(-18, -5, 5, 'gruen', 2), kreis(-11, -6, 4, 'gruen', 3), kreis(8, 6, 4.5, 'gruen', 2),
    kreis(-2, -5, 3, 'mint', 3, { rund: true }), kreis(4, -6, 2.2, 'mint', 4, { rund: true }), kreis(17, 5, 2.8, 'pink', 3, { rund: true }),
  ] },
  schnapper: { b: 48, h: 48, teile: () => [                       // nur der Blattkranz, den Kopf malt schnapper.js
    ...blaetter(8, 5, 21, 4.2, 'gruen', 1), ...blaetter(8, 4, 16, 3.4, 'gruen', 2, 0.39),
    kreis(0, 0, 7, 'pink', 1),
  ] },
  mauer: { b: 54, h: 22, teile: () => [
    kasten(0, 0, 48, 13, 'metall', 1),
    ...[-18, -6.5, 5, 17].map((x, i) => kasten(x, -3, 10.6, 5.6, 'metall', i % 3 ? 2 : 3, { rost: 0.5 })),
    ...[-21, -12, 0, 11, 21].map((x, i) => kasten(x, 3.4, i % 4 ? 10.6 : 5, 5.2, 'metall', i % 2 ? 3 : 2, { rost: 0.5 })),
    kreis(-19, 5, 4, 'gruen', 2), kreis(-14, 6, 3, 'gruen', 3), kreis(12, -5, 4.5, 'gruen', 2), kreis(17, -6, 3, 'gruen', 1), kreis(3, -5, 2.2, 'mint', 4, { rund: true }),
  ] },
  saeule: { b: 28, h: 28, teile: () => [
    kasten(0, 0, 21, 21, 'metall', 1, { ecke: 1 }), kreis(0, 0, 9, 'metall', 3, { rost: 0.5 }), kreis(0, 0, 6, 'metall', 2, { rost: 0.6 }),
    ...imKreis(8, (c, s) => kreis(c * 8.4, s * 8.4, 1, 'metall', 1, FLACH)),
    kreis(-7, 6, 4, 'gruen', 2), kreis(-3, 8, 3, 'gruen', 3), kreis(6, -7, 2.4, 'pink', 3, { rund: true }),
  ] },
  // Aliendorf: verrottete dunkle Hüte, giftgrüne Schlitzfenster wie Augen, die Tür ist ein Maul. Es soll böse aussehen.
  huette: { b: 104, h: 104, teile: () => [
    ...imKreis(16, (c, s, i) => ({ form: 'vieleck', punkte: [[c * 34 - s * 6, s * 34 + c * 6], [c * (45 + (i % 3) * 2), s * (45 + (i % 3) * 2)], [c * 34 + s * 6, s * 34 - c * 6]], farbe: 'violett', ton: 0 })),
    kreis(0, 0, 39, 'violett', 0), kreis(0, -1, 36, 'violett', 1, { rund: true }),
    ...imKreis(9, (c, s) => linie(c * 9, s * 9, c * 33 - s * 4, s * 33 + c * 4, 1.6, 'violett', 0, FLACH), 0.2),
    ...[[-13, -19, 5], [15, -17, 3.6], [23, -1, 4.4], [-25, -3, 3.4], [2, -7, 5.4]].flatMap(([x, y, r]) => [kreis(x, y, r, 'rauch', 1, FLACH), kreis(x, y + 0.6, r - 1.6, 'rauch', 0, FLACH)]),
    ...[-1, 1].flatMap((s) => [
      { form: 'vieleck', punkte: [[s * 6, 17], [s * 20, 9], [s * 19, 17], [s * 10, 20]], farbe: 'gruen', ton: 1, flach: true },
      { form: 'vieleck', punkte: [[s * 8, 17], [s * 18, 11], [s * 17.4, 16], [s * 10.5, 18.6]], farbe: 'gruen', ton: 4, flach: true },
      kasten(s * 14, 14.5, 1.6, 4.4, 'rauch', 0, FLACH),
    ]),
    { form: 'vieleck', punkte: [[-15, 27], [15, 27], [11, 41], [-11, 41]], farbe: 'rauch', ton: 0, flach: true },
    ...[-10, -5, 0, 5, 10].map((x) => ({ form: 'vieleck', punkte: [[x - 2.6, 26], [x + 2.6, 26], [x, 32]], farbe: 'metall', ton: 4, flach: true })),
    ...[-7, -2, 3, 8].map((x) => ({ form: 'vieleck', punkte: [[x - 2.4, 42], [x + 2.4, 42], [x, 37]], farbe: 'metall', ton: 3, flach: true })),
  ], licht: { farbe: 'gruen', radius: 34 } },
  // Spitzer Pfahl mit dem Kopf eines zerstörten Roboters
  pfahl: { b: 24, h: 30, teile: () => [
    ...[-7, 7].map((x) => ({ form: 'vieleck', punkte: [[x - 2.4, 11], [x + 2.4, 11], [x + (x > 0 ? 2.6 : -2.6), -9]], farbe: 'kiste', ton: 1 })),
    kasten(0, 4, 3.4, 18, 'kiste', 1), kasten(0, 7, 18, 2, 'kiste', 0),
    kasten(0, -5, 13, 10, 'metall', 2, { ecke: 2, rost: 0.8 }), kasten(-3, -5.5, 3, 2.6, 'rauch', 0, FLACH), kasten(3, -5.5, 3, 2.6, 'rauch', 0, FLACH), kasten(0, -1.8, 7, 1, 'rauch', 0, FLACH),
  ] },
  knochen: { b: 36, h: 26, teile: () => [                          // Rippen eines großen Tiers
    linie(-14, 0, 14, 0, 2.6, 'metall', 4), ...[-9, -3, 3, 9].flatMap((x) => [linie(x, 0, x + 3, -9, 1.8, 'metall', 4), linie(x, 0, x + 3, 9, 1.8, 'metall', 3)]),
    kreis(-14, 0, 3.8, 'metall', 4), kreis(-15, -1, 0.9, 'rauch', 0, FLACH),
  ] },
  feuerstelle: { b: 38, h: 38, teile: () => [
    ...imKreis(9, (c, s, i) => kreis(c * 12.5, s * 12.5, 3.6, 'metall', i % 2, { rost: 0.4 })),
    kreis(0, 0, 10, 'rauch', 0, FLACH), linie(-6, -4, 6, 5, 3, 'kiste', 0), linie(-5, 5, 6, -4, 3, 'kiste', 1),
  ], licht: { farbe: 'gruen', radius: 54 } },
  rumpf: { b: 104, h: 56, teile: () => [
    { form: 'vieleck', punkte: [[-46, -14], [-34, -20], [26, -20], [44, -8], [47, 2], [40, 13], [22, 20], [-30, 20], [-40, 12], [-34, 4], [-44, -3]], farbe: 'metall', ton: 2, rost: 0.35 },
    { form: 'vieleck', punkte: [[-36, -13], [24, -13], [36, -4], [36, 4], [24, 12], [-28, 12]], farbe: 'metall', ton: 3, rost: 0.4 },
    kreis(28, -1, 8, 'metall', 1), kreis(28, -1, 6, 'blau', 1, { rund: true }), linie(24, -5, 31, 3, 0.9, 'blau', 4, FLACH), linie(28, 0, 25, 4, 0.9, 'blau', 4, FLACH),
    ...[-24, -10, 4].map((x) => kasten(x, 0, 1.2, 24, 'metall', 1, FLACH)),
    kasten(-17, -5, 7, 5, 'orange', 2, FLACH), kasten(-3, 6, 9, 3, 'metall', 1, FLACH),
    kreis(-38, 6, 7, 'gruen', 2), kreis(-31, 10, 5.5, 'gruen', 3), kreis(8, -17, 6, 'gruen', 2), kreis(14, -18, 4, 'gruen', 1),
    kreis(-29, -8, 6, 'mint', 1), kreis(-29, -8.4, 5, 'mint', 3, { rund: true }), kreis(-22, 13, 4, 'pink', 3, { rund: true }), kreis(3, -11, 3.6, 'mint', 3, { rund: true }),
  ], licht: { farbe: 'mint', radius: 46 } },
  triebwerk: { b: 42, h: 38, teile: () => [
    kasten(-3, 0, 28, 24, 'metall', 2, { ecke: 3, rost: 0.5 }), ...[-11, -3, 5].map((x) => kasten(x, 0, 2, 25, 'metall', 1, FLACH)),
    kasten(13, 0, 9, 30, 'kette', 2, { ecke: 2 }), kasten(15, 0, 4, 24, 'violett', 3, FLACH),
    kreis(-13, 9, 5, 'gruen', 2), kreis(-8, 11, 4, 'gruen', 3), kreis(-6, -9, 3.4, 'pink', 3, { rund: true }),
  ], licht: { farbe: 'violett', radius: 24 } },
};

// Sporenpilz: praller gelber Bovist mit dunklen Poren. auf: 0 ruhig bis 1 kurz vor dem Ausstoß
export function sporenkappe(r, auf) {
  const g = r + auf * 3.5;
  return [
    ...imKreis(9, (c, s) => kreis(c * (g - 1), s * (g - 1), 2.6, 'gelb', 1)),
    kreis(0, 0, g, 'gelb', 1), kreis(0, 0, g - 1.5, 'gelb', auf > 0.5 ? 4 : 3, { rund: true }),
    ...imKreis(6, (c, s) => kreis(c * g * 0.62, s * g * 0.62, 1.5 + auf * 0.9, 'gelb', 0, FLACH)),
    kreis(0, 0, 2.2 + auf * 1.6, 'gelb', 0, FLACH),
  ];
}

export function meldeBilderAn() {
  for (const [art, bild] of Object.entries(BILDER)) einrichtungsbild(art, bild);
  einrichtungsbild('teich', { b: 2, h: 2, teile: () => [] });       // das Wasser malt boden.js
}
export const alleBilder = BILDER;
