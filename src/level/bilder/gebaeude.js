// Gefängnis, Türen, Aufzug und Trümmer.
const warnstreifen = (x0, x1, y, h) => {
  const t = [{ form: 'kasten', x: (x0 + x1) / 2, y, b: x1 - x0, h, farbe: 'kette', ton: 0, flach: true }];
  for (let x = x0 + 3; x < x1; x += 8) t.push({ form: 'kasten', x: x + 1, y, b: 4, h, farbe: 'gelb', ton: 3, flach: true });
  return t;
};

const plattform = (farbe, pfeile) => [
  { form: 'kasten', b: 74, h: 74, ecke: 3, farbe: 'metall', ton: 1 },
  ...warnstreifen(-34, 34, -33, 4), ...warnstreifen(-34, 34, 33, 4),
  { form: 'kasten', b: 62, h: 58, ecke: 2, farbe: 'metall', ton: 2, rost: 0.35 },
  ...[-20, -10, 0, 10, 20].map((y) => ({ form: 'kasten', y, b: 54, h: 1, farbe: 'metall', ton: 1, flach: true })),
  { form: 'kreis', r: 17, farbe: 'metall', ton: 1 },
  { form: 'ring', r: 14, dick: 1.8, farbe, ton: 3, flach: true },
  ...(pfeile ? [-5, 1] : []).map((y) => ({ form: 'vieleck', punkte: [[-7, y + 5], [0, y - 2], [7, y + 5], [7, y + 1.6], [0, y - 5.4], [-7, y + 1.6]], farbe, ton: 4, flach: true })),
  ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ form: 'kreis', x: a * 26, y: b * 24, r: 2, farbe, ton: 4, flach: true })),
];

const lampe = (farbe, ton) => [
  { form: 'kreis', r: 5, farbe: 'metall', ton: 1 },
  { form: 'kreis', r: 3.4, farbe, ton, flach: true },
  { form: 'kreis', x: -1, y: -1, r: 1.1, farbe, ton: Math.min(5, ton + 1), flach: true },
];

export const GEBAEUDE = {
  gitter: { b: 48, h: 8, teile: () => [                              // Zellengitter, nahtlos aneinanderreihen
    { form: 'kasten', b: 50, h: 2.4, farbe: 'metall', ton: 2 },
    ...[-21, -15, -9, -3, 3, 9, 15, 21].map((x) => ({ form: 'kreis', x, r: 2, farbe: 'metall', ton: 3 })),
  ] },
  zellentuerOffen: { b: 12, h: 48, teile: () => [                    // steht offen in den Raum hinein
    { form: 'kasten', b: 2.4, h: 40, farbe: 'gelb', ton: 2, rost: 0.6 },
    ...[-15, -9, -3, 3, 9, 15].map((y) => ({ form: 'kreis', y, r: 2, farbe: 'metall', ton: 3 })),
    { form: 'kreis', y: -19, r: 3, farbe: 'metall', ton: 2 },
  ] },
  pritsche: { b: 22, h: 44, teile: () => [
    { form: 'kasten', b: 18, h: 40, ecke: 1, farbe: 'metall', ton: 2, rost: 0.5 },
    { form: 'kasten', y: 1, b: 14, h: 35, ecke: 2, farbe: 'oliv', ton: 2 },
    { form: 'kasten', y: -12.5, b: 12, h: 7, ecke: 2, farbe: 'metall', ton: 4 },
    { form: 'kasten', y: 9, b: 14, h: 1.1, farbe: 'oliv', ton: 1, flach: true },
  ] },
  tuer: { b: 60, h: 18, teile: () => [                               // geschlossen, 160 breit
    { form: 'kasten', b: 60, h: 13, farbe: 'metall', ton: 2, rost: 0.2 },
    ...warnstreifen(-27, 27, 0, 4),
    { form: 'kasten', b: 1.4, h: 13, farbe: 'kette', ton: 0, flach: true },
    { form: 'kasten', x: -5, y: -4, b: 4, h: 1.6, farbe: 'rot', ton: 4, flach: true },
    { form: 'kasten', x: 5, y: -4, b: 4, h: 1.6, farbe: 'rot', ton: 4, flach: true },
  ], licht: { farbe: 'rot', radius: 30 } },
  tuerOffen: { b: 60, h: 18, teile: () => [
    ...[-1, 1].flatMap((s) => [
      { form: 'kasten', x: s * 27, b: 6, h: 13, farbe: 'metall', ton: 2, rost: 0.2 },
      { form: 'kasten', x: s * 27, y: 0, b: 1.6, h: 6, farbe: 'mint', ton: 4, flach: true },
    ]),
  ], licht: { farbe: 'mint', radius: 30 } },
  aufzug: { b: 76, h: 76, teile: () => plattform('mint', true), licht: { farbe: 'mint', radius: 56 } },   // Ausgang, 200 x 200
  aufzugStart: { b: 76, h: 76, teile: () => plattform('gelb', false) },                                    // hier kommt man an
  aufzugtuer: { b: 23, h: 15, teile: () => [                         // eine Hälfte der Aufzugtür, die Kante zur Mitte ist rechts
    { form: 'kasten', b: 23, h: 13, farbe: 'metall', ton: 2, rost: 0.2 },
    ...warnstreifen(-10, 9, 0, 4),
    { form: 'kasten', x: 10.5, b: 1.4, h: 13, farbe: 'kette', ton: 0, flach: true },
  ] },
  lampeAus: { b: 14, h: 14, teile: () => lampe('mint', 0) },         // Lampen am Ausgang
  lampeAn: { b: 14, h: 14, teile: () => lampe('mint', 4), licht: { farbe: 'mint', radius: 22 } },
  lampeRot: { b: 14, h: 14, teile: () => lampe('rot', 4), licht: { farbe: 'rot', radius: 22 } },
  truemmer: { b: 28, h: 28, teile: () => [                           // bleibt liegen, wenn etwas zerstört wurde
    { form: 'kreis', r: 8, farbe: 'rauch', ton: 1, flach: true },
    ...[[-7, -4, 6, 3, 0.4], [3, -7, 5, 4, 1.1], [6, 2, 7, 3, 2.2], [-3, 5, 6, 4, 0.8], [1, 0, 5, 5, 0.3], [-9, 3, 3, 2, 1.4], [9, -6, 3, 2, 0.2], [4, 9, 3, 2, 2]].map(([x, y, b, h, dreh], i) => ({ form: 'kasten', x, y, b, h, dreh, farbe: i % 3 ? 'metall' : 'kette', ton: 2, rost: 0.8 })),
  ] },
};
