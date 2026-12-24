// Die beiden Roboter von vorn, nur für das Bild im Startmenü. Ihre Tools sind Schmuck.
import { teile, vorrat } from './hilfen.js';

const G = 110;                         // so groß ist das Bild
export const ROBOTER = [
  { farbe: 'blau', seite: 1, links: 'rakete', rechts: 'granate' },       // seite: wohin die Waffe zeigt
  { farbe: 'orange', seite: -1, links: 'schild', rechts: 'rakete' },
];

const flach = (t) => ({ ...t, flach: true });
const beide = (fn) => [-1, 1].flatMap(fn);

const ketten = (lauf) => beide((d) => [
  { form: 'kasten', x: d * 34, y: 27, b: 21, h: 44, ecke: 6, farbe: 'kette', ton: 3 },
  ...[9, 14, 19, 24, 29, 34, 39, 44].map((y) => flach({ form: 'kasten', x: d * 34, y: y + lauf, b: 19, h: 2, farbe: 'kette', ton: y < 16 ? 5 : 4 })),
  ...[11, 16, 21, 26, 31, 36, 41, 46].map((y) => flach({ form: 'kasten', x: d * 34, y: y + lauf, b: 19, h: 1, farbe: 'kette', ton: 0 })),
]);

const rumpf = (farbe) => [
  { form: 'kasten', y: 28, b: 49, h: 28, ecke: 4, farbe: 'metall', ton: 2, rost: 0.35 },
  flach({ form: 'kasten', y: 18, b: 44, h: 3, farbe: 'metall', ton: 1 }),
  flach({ form: 'kasten', y: 37, b: 40, h: 5, farbe, ton: 3 }),
  flach({ form: 'kasten', y: 36, b: 40, h: 1, farbe, ton: 5 }),
  ...beide((d) => [{ form: 'kreis', x: d * 17, y: 27, r: 4, farbe: 'metall', ton: 1 }, flach({ form: 'kreis', x: d * 17, y: 27, r: 2.6, farbe: 'gelb', ton: 5 })]),
  { form: 'kasten', y: 3, b: 34, h: 24, ecke: 5, farbe: 'metall', ton: 3, rost: 0.25 },
  ...beide((d) => [
    { form: 'kasten', x: d * 22, y: 0, b: 12, h: 9, farbe: 'metall', ton: 1 },
    { form: 'kasten', x: d * 36, y: -6, b: 22, h: 28, ecke: 3, farbe: 'metall', ton: 3, rost: 0.3 },
    flach({ form: 'kasten', x: d * 36, y: 6, b: 18, h: 2, farbe, ton: 4 }),
  ]),
];

const TOOLS = {
  rakete: (x) => [[-5, -13], [5, -13], [-5, -3], [5, -3]].flatMap(([a, y]) => [
    flach({ form: 'kreis', x: x + a, y, r: 4.2, farbe: 'kette', ton: 0 }), { form: 'kreis', x: x + a, y, r: 2.8, farbe: 'rot', ton: 3, rund: true },
  ]),
  schild: (x) => [
    { form: 'kreis', x, y: -8, r: 8, farbe: 'kette', ton: 1 },
    flach({ form: 'ring', x, y: -8, r: 6, dick: 1.6, farbe: 'mint', ton: 3 }), flach({ form: 'kreis', x, y: -8, r: 3.4, farbe: 'mint', ton: 5 }),
  ],
  granate: (x) => [
    { form: 'kreis', x, y: -8, r: 8.5, farbe: 'oliv', ton: 2 },
    flach({ form: 'kreis', x, y: -8, r: 5.6, farbe: 'kette', ton: 0 }), { form: 'kreis', x, y: -8, r: 3, farbe: 'gruen', ton: 3, rund: true },
  ],
};

const kopf = (farbe) => [
  { form: 'kreis', y: -14, r: 17, farbe: 'metall', ton: 3, rund: true },
  { form: 'kasten', y: -29, b: 8, h: 4, ecke: 1, farbe: 'metall', ton: 2 },
  flach({ form: 'kasten', x: 9, y: -35, b: 1.4, h: 12, farbe: 'metall', ton: 4 }), flach({ form: 'kreis', x: 9, y: -41, r: 1.6, farbe: 'rot', ton: 4 }),
  flach({ form: 'kreis', y: -14, r: 9.5, farbe: 'metall', ton: 0 }),
  ...[[8, 3], [5.2, 4], [3, 5]].map(([r, ton]) => flach({ form: 'kreis', y: -14, r, farbe, ton })),
];

const waffe = (s) => [
  { form: 'linie', x: 0, y: 6, x2: s * 22, y2: 16, dick: 14, farbe: 'metall', ton: 2 },
  flach({ form: 'linie', x: s * 4, y: 6, x2: s * 20, y2: 13, dick: 3, farbe: 'metall', ton: 4 }),
  { form: 'kreis', x: s * 25, y: 18, r: 9, farbe: 'metall', ton: 3 },
  flach({ form: 'kreis', x: s * 25, y: 18, r: 5.6, farbe: 'kette', ton: 0 }), flach({ form: 'kreis', x: s * 25, y: 18, r: 2.4, farbe: 'orange', ton: 4 }),
];

// lauf: 0 bis 4, bewegt die Ketten. dunkel: 0 bis 1, so tief steht er im Schatten.
export function maleAusbrecher(c, platz, x, y, lauf, dunkel) {
  const { farbe, seite, links, rechts } = ROBOTER[platz], name = `ausbrecher/${platz}/${lauf}`, n = Math.round(dunkel * 8);
  const hell = vorrat(name, G, G, (k) => teile(k, name, G, G, G / 2, G / 2, [...ketten(lauf), ...rumpf(farbe), ...TOOLS[links](-36), ...TOOLS[rechts](36), ...kopf(farbe), ...waffe(seite)]));
  const bild = !n ? hell : vorrat(`${name}/${n}`, G, G, (k) => {
    k.drawImage(hell, 0, 0);
    k.globalCompositeOperation = 'source-atop';
    k.fillStyle = `rgba(5, 9, 14, ${n / 8})`;
    k.fillRect(0, 0, G, G);
  });
  c.drawImage(bild, Math.round(x) - G / 2, Math.round(y) - G / 2);
}
