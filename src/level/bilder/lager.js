// Einrichtung für Lagerraum, Waffenlager und Schatzraum. Alle Maße in Bildpunkten.
export const LAGER = {
  kiste: { b: 24, h: 24, teile: () => [
    { form: 'kasten', b: 20, h: 20, farbe: 'kiste', ton: 3, rost: 0.4 },
    { form: 'kasten', x: 0, y: -3.5, b: 14, h: 1, farbe: 'kiste', ton: 1, flach: true },
    { form: 'kasten', x: 0, y: 3.5, b: 14, h: 1, farbe: 'kiste', ton: 1, flach: true },
    { form: 'kasten', x: -7, b: 3, h: 21, farbe: 'metall', ton: 2 },
    { form: 'kasten', x: 7, b: 3, h: 21, farbe: 'metall', ton: 2 },
    { form: 'kasten', b: 6, h: 5, farbe: 'metall', ton: 3 },
  ] },
  kisteGross: { b: 38, h: 26, teile: () => [
    { form: 'kasten', b: 34, h: 22, ecke: 1, farbe: 'oliv', ton: 2, rost: 0.3 },
    { form: 'kasten', b: 28, h: 16, farbe: 'oliv', ton: 3, rost: 0.2 },
    ...[-11, 11].map((x) => ({ form: 'kasten', x, b: 2.4, h: 23, farbe: 'metall', ton: 2 })),
    ...[-1, 0, 1].map((i) => ({ form: 'kasten', x: i * 4, y: 0, b: 2, h: 8, dreh: 0.5, farbe: 'gelb', ton: 3, flach: true })),
  ] },
  fass: { b: 18, h: 18, teile: () => [
    { form: 'kreis', r: 7.6, farbe: 'oliv', ton: 2 },
    { form: 'kreis', r: 5.8, farbe: 'oliv', ton: 3, rost: 0.5 },
    { form: 'kreis', x: 2.5, y: -2, r: 1.4, farbe: 'metall', ton: 4 },
  ] },
  explosivfass: { b: 18, h: 18, teile: () => [                       // Warnfarbe: das hier explodiert
    { form: 'kreis', r: 7.6, farbe: 'rot', ton: 2 },
    { form: 'kreis', r: 5.8, farbe: 'rot', ton: 3, rost: 0.2 },
    { form: 'vieleck', punkte: [[0.5, -5.2], [3.8, 0.5], [2.6, 4.4], [-2.6, 4.4], [-3.8, 0.8], [-1.8, -1.2]], farbe: 'gelb', ton: 4, flach: true },
    { form: 'vieleck', punkte: [[0.4, -0.6], [1.9, 2.4], [1, 4.4], [-1, 4.4], [-1.9, 2.4]], farbe: 'rot', ton: 2, flach: true },
  ] },
  regal: { b: 52, h: 20, teile: () => [
    { form: 'kasten', b: 48, h: 16, farbe: 'metall', ton: 1 },
    ...[[-18, 'kiste', 8], [-8, 'oliv', 7], [2, 'kiste', 9], [11, 'metall', 6], [19, 'kiste', 7]].map(([x, farbe, b]) => ({ form: 'kasten', x, y: 0, b, h: 10, farbe, ton: 3, rost: 0.3 })),
    ...[-23, 0, 23].map((x) => ({ form: 'kasten', x: x || -3.2, b: 1.6, h: 17, farbe: 'metall', ton: 3 })),
    { form: 'kasten', y: -7.3, b: 48, h: 1.8, farbe: 'metall', ton: 3 },
    { form: 'kasten', y: 7.3, b: 48, h: 1.8, farbe: 'metall', ton: 3 },
  ] },
  waffenstaender: { b: 44, h: 18, teile: () => [
    { form: 'kasten', b: 40, h: 14, ecke: 1, farbe: 'kette', ton: 2 },
    ...[-15, -7.5, 0, 7.5, 15].flatMap((x) => [
      { form: 'kasten', x, y: -1, b: 2, h: 12, farbe: 'metall', ton: 3 },
      { form: 'kasten', x: x + 0.6, y: 3, b: 3.6, h: 4.4, farbe: 'metall', ton: 2 },
      { form: 'kasten', x: x + 0.5, y: 1, b: 1.2, h: 1.2, farbe: 'rot', ton: 4, flach: true },
    ]),
    { form: 'kasten', y: -4, b: 40, h: 1.6, farbe: 'gelb', ton: 2 },
  ] },
  munition: { b: 22, h: 16, teile: () => [                           // rot wie alles, was explodiert
    { form: 'kasten', b: 18, h: 12, ecke: 1, farbe: 'rot', ton: 3 },
    { form: 'kasten', y: 0.5, b: 14, h: 7, farbe: 'rot', ton: 0, flach: true },
    ...[-5, -2.5, 0, 2.5, 5].flatMap((x) => [{ form: 'kasten', x, y: 0.8, b: 1.3, h: 5, farbe: 'gelb', ton: 3, flach: true }, { form: 'kasten', x, y: -1.8, b: 1.3, h: 1, farbe: 'orange', ton: 5, flach: true }]),
  ] },
  truhe: { b: 32, h: 24, teile: () => [
    { form: 'kasten', b: 28, h: 19, ecke: 2, farbe: 'metall', ton: 2 },
    { form: 'kasten', y: -1.5, b: 23, h: 12, ecke: 1, farbe: 'metall', ton: 3 },
    { form: 'kasten', x: -9, b: 2, h: 15, farbe: 'mint', ton: 4, flach: true },
    { form: 'kasten', x: 9, b: 2, h: 15, farbe: 'mint', ton: 4, flach: true },
    { form: 'kasten', y: 6.5, b: 6, h: 5, ecke: 1, farbe: 'gelb', ton: 3 },
    { form: 'kasten', y: 6.5, b: 1.6, h: 2, farbe: 'gelb', ton: 0, flach: true },
  ], licht: { farbe: 'mint', radius: 24 } },
  truheOffen: { b: 32, h: 28, teile: () => [
    { form: 'kasten', y: -9, b: 28, h: 6, ecke: 1.5, farbe: 'metall', ton: 3 },
    { form: 'kasten', y: 2, b: 28, h: 19, ecke: 2, farbe: 'metall', ton: 2 },
    { form: 'kasten', y: 2, b: 23, h: 13, ecke: 1, farbe: 'kette', ton: 0, flach: true },
    { form: 'kasten', x: -9, y: -9, b: 2, h: 5, farbe: 'mint', ton: 2, flach: true },
    { form: 'kasten', x: 9, y: -9, b: 2, h: 5, farbe: 'mint', ton: 2, flach: true },
  ] },
  heilung: { b: 18, h: 16, teile: () => [
    { form: 'kasten', b: 14, h: 12, ecke: 1.5, farbe: 'metall', ton: 4 },
    { form: 'kasten', b: 8.2, h: 2.6, farbe: 'mint', ton: 3, flach: true },
    { form: 'kasten', b: 2.6, h: 8.2, farbe: 'mint', ton: 3, flach: true },
  ], licht: { farbe: 'mint', radius: 16 } },
};
