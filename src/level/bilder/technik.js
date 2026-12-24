// Einrichtung für Computerraum, Kommandozentrale, Fabrikanlage und Aussichtsplattform.
const tasten = (x0, x1, y, abstand = 2) => {
  const t = [];
  for (let x = x0, i = 0; x <= x1; x += abstand, i++) t.push({ form: 'kasten', x, y, b: 1.1, h: 1.1, farbe: ['metall', 'rot', 'mint', 'metall', 'gelb'][(i * 3) % 5], ton: 4, flach: true });
  return t;
};
const schirm = (x, y, b, h, farbe = 'mint') => [
  { form: 'kasten', x, y, b: b + 2, h: h + 2, farbe: 'kette', ton: 0, flach: true },
  { form: 'kasten', x, y, b, h, farbe, ton: 3, flach: true },
  { form: 'kasten', x: x - b * 0.12, y: y - h * 0.2, b: b * 0.6, h: 1, farbe, ton: 5, flach: true },
  { form: 'kasten', x: x + b * 0.08, y: y + h * 0.2, b: b * 0.7, h: 1, farbe, ton: 4, flach: true },
];
const zylinder = (n, r, mache) => Array.from({ length: n }, (_, i) => mache((i / n) * 2 * Math.PI, r)).flat();

export const TECHNIK = {
  konsole: { b: 44, h: 22, teile: () => [
    { form: 'kasten', b: 40, h: 17, ecke: 2, farbe: 'metall', ton: 1, rost: 0.2 },
    { form: 'kasten', y: 4.5, b: 36, h: 5, farbe: 'metall', ton: 2 },
    ...schirm(-12.5, -3, 9, 6), ...schirm(0, -3, 10, 6), ...schirm(12.5, -3, 9, 6), ...tasten(-15, 15, 4.5),
  ], licht: { farbe: 'mint', radius: 24 } },
  serverschrank: { b: 26, h: 24, teile: () => [
    { form: 'kasten', b: 22, h: 20, ecke: 1, farbe: 'metall', ton: 1 },
    ...[-6, -3, 0, 3, 6].map((y) => ({ form: 'kasten', x: 1.5, y, b: 14, h: 1.1, farbe: 'kette', ton: 0, flach: true })),
    ...[[-6, 'mint'], [-3, 'rot'], [0, 'mint'], [3, 'mint'], [6, 'gelb']].map(([y, farbe]) => ({ form: 'kasten', x: -8, y, b: 1.6, h: 1.2, farbe, ton: 4, flach: true })),
  ] },
  kartentisch: { b: 60, h: 60, teile: () => [                        // Kommandozentrale: Karte aus Licht
    { form: 'kreis', r: 27, farbe: 'metall', ton: 1 },
    { form: 'ring', r: 23.5, dick: 3, farbe: 'metall', ton: 3 },
    { form: 'kreis', r: 20.5, farbe: 'blau', ton: 0, flach: true },
    { form: 'ring', r: 19, dick: 1, farbe: 'blau', ton: 3, flach: true },
    { form: 'ring', r: 11, dick: 1, farbe: 'blau', ton: 2, flach: true },
    { form: 'kasten', b: 36, h: 0.9, farbe: 'blau', ton: 1, flach: true },
    { form: 'kasten', b: 0.9, h: 36, farbe: 'blau', ton: 1, flach: true },
    { form: 'vieleck', punkte: [[-12, -5], [-4, -10], [3, -6], [2, 0], [-6, 3], [-12, 1]], farbe: 'blau', ton: 3, flach: true },
    { form: 'vieleck', punkte: [[4, 4], [11, 2], [12, 8], [6, 11]], farbe: 'blau', ton: 3, flach: true },
    { form: 'kreis', x: -4, y: -4, r: 1.6, farbe: 'rot', ton: 4, flach: true },
    { form: 'kreis', x: 8, y: 6, r: 1.6, farbe: 'gelb', ton: 4, flach: true },
    ...zylinder(8, 25, (w, r) => [{ form: 'kasten', x: Math.cos(w) * r, y: Math.sin(w) * r, b: 2, h: 2, farbe: 'blau', ton: 4, flach: true }]),
  ], licht: { farbe: 'blau', radius: 42 } },
  sessel: { b: 20, h: 20, teile: () => [
    { form: 'kreis', r: 7.5, farbe: 'kette', ton: 2 },
    { form: 'kasten', y: 0.5, b: 11, h: 10, ecke: 2, farbe: 'oliv', ton: 2 },
    { form: 'kasten', y: 5.8, b: 13, h: 3.6, ecke: 1.4, farbe: 'oliv', ton: 3 },
    { form: 'kasten', x: -6.4, y: 0.5, b: 2, h: 8, farbe: 'metall', ton: 3 },
    { form: 'kasten', x: 6.4, y: 0.5, b: 2, h: 8, farbe: 'metall', ton: 3 },
  ] },
  generator: { b: 76, h: 76, teile: () => [                          // Fabrikanlage: großer Reaktor
    { form: 'kreis', r: 35, farbe: 'metall', ton: 1, rost: 0.2 },
    ...zylinder(16, 32, (w, r) => [{ form: 'kasten', x: Math.cos(w) * r, y: Math.sin(w) * r, b: 4, h: 7, dreh: w, farbe: 'gelb', ton: 3, flach: true }]),
    { form: 'kreis', r: 28, farbe: 'metall', ton: 2, rost: 0.2 },
    { form: 'kreis', r: 21, farbe: 'kette', ton: 0, flach: true },
    { form: 'kreis', r: 18.5, farbe: 'mint', ton: 2, flach: true },
    { form: 'kreis', r: 16, farbe: 'mint', ton: 3, flach: true },
    { form: 'kreis', r: 11.5, farbe: 'mint', ton: 4, flach: true },
    ...zylinder(6, 1, (w) => [
      { form: 'linie', x: Math.cos(w) * 7, y: Math.sin(w) * 7, x2: Math.cos(w) * 25, y2: Math.sin(w) * 25, dick: 3.4, farbe: 'metall', ton: 3 },
      { form: 'kasten', x: Math.cos(w) * 25, y: Math.sin(w) * 25, b: 7, h: 8, dreh: w, ecke: 1, farbe: 'gelb', ton: 2 },
      { form: 'kreis', x: Math.cos(w) * 25, y: Math.sin(w) * 25, r: 1.7, farbe: 'mint', ton: 5, flach: true },
    ]),
    { form: 'kreis', r: 8, farbe: 'metall', ton: 3, rund: true },
    { form: 'kreis', r: 3.6, farbe: 'mint', ton: 5, flach: true },
  ], licht: { farbe: 'mint', radius: 62 } },
  tank: { b: 32, h: 32, teile: () => [                               // rot wie alles, was explodiert
    { form: 'kreis', r: 14, farbe: 'metall', ton: 2 },
    { form: 'kreis', r: 11, farbe: 'rot', ton: 2, flach: true },
    { form: 'kreis', x: -0.8, y: -0.8, r: 9, farbe: 'rot', ton: 3, flach: true },
    { form: 'kreis', x: -3.6, y: -4, r: 2, farbe: 'rot', ton: 4, flach: true },
    ...[0.5, 2.6, 4.7].map((w) => ({ form: 'linie', x: 0, y: 0, x2: Math.cos(w) * 12, y2: Math.sin(w) * 12, dick: 2.4, farbe: 'metall', ton: 3 })),
    { form: 'kreis', r: 3.4, farbe: 'metall', ton: 3 },
  ], licht: { farbe: 'rot', radius: 24 } },
  foerderband: { b: 48, h: 26, teile: (lauf = 0) => [                // nahtlos aneinanderreihen, alle 48 Bildpunkte. lauf: 0 bis 7
    { form: 'kasten', b: 50, h: 18, farbe: 'kette', ton: 1, flach: true },
    ...[-20, -12, -4, 4, 12, 20].map((x) => ({ form: 'kasten', x: x - 4 + ((lauf + 4) % 8), b: 1.2, h: 18, farbe: 'kette', ton: 3, flach: true })),
    { form: 'kasten', y: -10.05, b: 50, h: 3, farbe: 'metall', ton: 3 },         // krumme Maße, damit gedreht nichts springt
    { form: 'kasten', y: 10.05, b: 50, h: 3, farbe: 'metall', ton: 2 },
    ...[-16, 0, 16].flatMap((x) => [-10, 10].map((y) => ({ form: 'kasten', x, y, b: 2.9, h: 1.4, farbe: 'gelb', ton: 3, flach: true }))),
  ] },
  presse: { b: 46, h: 46, teile: () => [
    { form: 'kasten', b: 42, h: 42, ecke: 3, farbe: 'metall', ton: 1, rost: 0.4 },
    { form: 'kasten', b: 30, h: 30, ecke: 2, farbe: 'gelb', ton: 2, rost: 0.5 },
    { form: 'kasten', b: 22, h: 22, ecke: 1, farbe: 'metall', ton: 2 },
    { form: 'kreis', r: 8, farbe: 'metall', ton: 3, rund: true },
    { form: 'kreis', r: 2.6, farbe: 'kette', ton: 1 },
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ form: 'kreis', x: a * 17, y: b * 17, r: 2.4, farbe: 'metall', ton: 4 })),
  ] },
  fenster: { b: 96, h: 18, teile: () => [                            // Aussichtsplattform: Blick ins All
    { form: 'kasten', b: 92, h: 14, farbe: 'metall', ton: 2 },
    { form: 'kasten', b: 87, h: 9.4, farbe: 'blau', ton: 0, flach: true },
    { form: 'vieleck', punkte: [[10, 4.7], [14, 0], [22, -2.5], [32, -2.5], [40, 0], [43, 4.7]], farbe: 'blau', ton: 2, flach: true },
    { form: 'vieleck', punkte: [[13, 2], [16, -0.4], [23, -2], [29, -2], [20, 1]], farbe: 'blau', ton: 3, flach: true },
    ...[[-39, -2], [-33, 2], [-27, -3], [-20, 1], [-12, -1.4], [-6, 3], [2, -3], [6, 1], [-36, 3.4], [-16, 3.2]].map(([x, y], i) => ({ form: 'kasten', x, y, b: 1.1, h: 1.1, farbe: 'blau', ton: i % 3 ? 3 : 5, flach: true })),
    ...[-22, 0, 22].map((x) => ({ form: 'kasten', x: x - 0.5, b: 2, h: 12, farbe: 'metall', ton: 3 })),
  ], licht: { farbe: 'blau', radius: 40 } },
  fernrohr: { b: 28, h: 28, teile: () => [
    ...[0.6, 2.7, 4.8].map((w) => ({ form: 'linie', x: 0, y: 0, x2: Math.cos(w) * 10, y2: Math.sin(w) * 10, dick: 2.2, farbe: 'kette', ton: 3 })),
    { form: 'kreis', r: 5, farbe: 'metall', ton: 2 },
    { form: 'kasten', y: -4, b: 5, h: 15, farbe: 'metall', ton: 3 },
    { form: 'kasten', y: -11, b: 7, h: 3, farbe: 'blau', ton: 4 },
  ] },
};
