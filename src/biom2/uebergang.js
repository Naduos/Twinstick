// Der Übergang ins nächste Level: ein hohler Riesenbaum. Dazu die Ranken, die Lichtungen beim Kampf verschließen.
import { PIXEL, figur, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { imKreis } from './formteile.js';

const RING = 54, GROSS = 190;                        // Bildpunkte: Mitte der Rinde und Größe des Bilds

// Der Stamm von oben: ein Ring aus knorriger Rinde mit Wurzeln, Moos und Baumpilzen, offen nach rechts
const stamm = () => {
  const teile = [], rand = (w) => Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) > 0.52;
  for (let i = 0; i < 13; i++) {
    const w = (i / 13) * 2 * Math.PI + 0.24, c = Math.cos(w), s = Math.sin(w), l = 74 + (i % 3) * 8;
    if (rand(w)) teile.push({ form: 'vieleck', punkte: [[c * 56 - s * 8, s * 56 + c * 8], [c * l + s * 3, s * l - c * 3], [c * 56 + s * 8, s * 56 - c * 8]], farbe: 'kiste', ton: 1 });
  }
  for (const [r, dick, ton] of [[RING + 3, 9, 1], [RING + 1, 7, 2], [RING - 5, 4, 0]]) {
    for (let i = 0; i < 46; i++) {
      const w = (i / 46) * 2 * Math.PI;
      if (rand(w)) teile.push({ form: 'kreis', x: Math.cos(w) * r, y: Math.sin(w) * r, r: dick + (i % 4 === 0 ? 1.4 : 0), farbe: 'kiste', ton, rost: 0.6 });
    }
  }
  imKreis(9, (c, s, i, w) => { if (rand(w)) teile.push({ form: 'kreis', x: c * 60, y: s * 60, r: 6 - (i % 3), farbe: 'gruen', ton: 1 + (i % 2) }, { form: 'kreis', x: c * 57 - s * 6, y: s * 57 + c * 6, r: 3.6, farbe: 'gruen', ton: 3 }); return []; }, 0.5);
  imKreis(7, (c, s, i, w) => { if (rand(w)) teile.push({ form: 'kreis', x: c * 65, y: s * 65, r: 4.4, farbe: i % 2 ? 'mint' : 'pink', ton: 3, rund: true }); return []; }, 0.95);
  return teile;
};
const holz = () => [                                 // Boden im Stamm: Jahresringe
  { form: 'kreis', r: 50, farbe: 'kiste', ton: 1, flach: true },
  ...[45, 37, 28, 19, 10].map((r, i) => ({ form: 'ring', r, dick: 1.4, farbe: 'kiste', ton: i % 2 ? 0 : 2, flach: true })),
];

const mitte = (a) => [a.x + a.b / 2, a.y + a.h / 2];

export function maleStamm(ctx, z, a) {
  if (a.ohneBaum) return;                            // nach dem Loch in der Wand kommt man einfach auf einem Pfad an
  const [x, y] = mitte(a), innen = (a.seite + 2) % 4;                // die Öffnung zeigt zur Lichtung
  maleFigur(ctx, figur('baumholz', 104, 104, holz), x, y);
  maleFigur(ctx, figur(`baumstamm/${innen}`, GROSS, GROSS, stamm, innen * (Math.PI / 2)), x, y, 5);
  if (a.zweck === 'ausgang') maleSchein(ctx, x, y, 60, 'mint', 0.25 + 0.08 * Math.sin(z.schritt / 30));
}

// Leuchtpilze statt Lampen: rot und geschlossen, blass, oder groß und grün
const LAMPE = {
  lampeRot: () => [{ form: 'kreis', r: 5, farbe: 'rot', ton: 2 }, { form: 'kreis', r: 2.4, farbe: 'rot', ton: 4, flach: true }],
  lampeAus: () => [{ form: 'kreis', r: 6, farbe: 'metall', ton: 2, rund: true }, { form: 'kreis', r: 1.6, farbe: 'metall', ton: 4, flach: true }],
  lampeAn: () => [{ form: 'kreis', r: 7.5, farbe: 'gruen', ton: 3, rund: true }, ...imKreis(5, (c, s) => ({ form: 'kreis', x: c * 4.2, y: s * 4.2, r: 1.2, farbe: 'gruen', ton: 5, flach: true }))],
};
const SCHEIN = { lampeRot: ['rot', 16], lampeAn: ['gruen', 30] };

export function maleOben(ctx, z, a, { zu, lampen }) {
  for (const l of lampen) {
    maleFigur(ctx, figur(`pilzlampe/${l.art}`, 20, 20, LAMPE[l.art]), l.x, l.y, 2);
    if (SCHEIN[l.art]) maleSchein(ctx, l.x, l.y, SCHEIN[l.art][1], SCHEIN[l.art][0], 0.5);
  }
  if (zu) maleRanken(ctx, a.tuer, a.seite % 2, zu, 'gruen');
}

// Dornenranken wachsen von beiden Enden aufeinander zu. laenge in Bildpunkten, teil von 0 bis 1
function ranken(laenge, teil, blueten) {
  const teile = [], bis = (laenge / 2) * teil;
  for (const [nr, farbe, ton, hoch] of [[0, 'gruen', 1, 5], [1, 'gruen', 2, 4], [2, 'violett', 2, 4.6]]) {
    const y = (x) => Math.sin(x / 7 + nr * 2.1) * hoch;
    for (const s of [-1, 1]) {
      for (let n = 0; n < bis; n += 4) {
        const x = s * (laenge / 2 - n), x2 = s * (laenge / 2 - Math.min(bis, n + 4));
        teile.push({ form: 'linie', x, y: y(x), x2: x2 || 0.01, y2: y(x2), dick: 4.4 - nr * 0.7, farbe, ton });
        if (n % 12 === nr * 4) teile.push({ form: 'vieleck', punkte: [[x - 1.6, y(x)], [x + 1.6, y(x)], [x, y(x) + (n % 24 ? 6 : -6)]], farbe: 'metall', ton: 4, flach: true });
        if (n % 20 === 8 && nr === 2) teile.push({ form: 'kreis', x, y: y(x), r: 3, farbe: blueten, ton: 3, rund: true });
      }
    }
  }
  return teile;
}

function maleRanken(ctx, t, quer, teil, blueten) {
  const lang = Math.ceil((quer ? t.b : t.h) / PIXEL), n = Math.ceil(teil * 8) / 8;
  maleFigur(ctx, figur(`ranken/${lang}/${n}/${quer}/${blueten}`, quer ? lang + 8 : 26, quer ? 26 : lang + 8, () => ranken(lang, n, blueten), quer ? 0 : Math.PI / 2), t.x + t.b / 2, t.y + t.h / 2, 3);
}

export function maleTor(ctx, t, zu, wieWeit) {
  maleRanken(ctx, t, t.seite % 2, wieWeit, 'pink');
  maleSchein(ctx, t.x + t.b / 2, t.y + t.h / 2, 30, 'pink', 0.3 * wieWeit);
}
