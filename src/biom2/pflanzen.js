// Bilder der übrigen Pflanzen, Pilze und Steine. Kein Gelb, das gehört den Sporenpilzen.
import { FLACH, RUND, horn, imKreis, kasten, kreis, linie, ring, vieleck } from './formteile.js';

// Gefiederter Wedel vom Mittelpunkt nach außen, leicht gebogen
function wedel(w, lang, farbe, ton, biegung = 0.35) {
  const teile = [], n = Math.round(lang / 3.2), ort = (t) => { const a = w + biegung * t * t, r = 2 + lang * t; return [Math.cos(a) * r, Math.sin(a) * r, a]; };
  for (let i = 1; i <= n; i++) {
    const t = i / n, [x, y, a] = ort(t), b = lang * 0.27 * Math.sin(Math.min(1, t * 1.05 + 0.12) * Math.PI * 0.92) + 1;
    for (const s of [-1, 1]) teile.push(linie(x, y, x + Math.cos(a + s * 1.05) * b, y + Math.sin(a + s * 1.05) * b, 1.7, farbe, ton + (s < 0 ? 1 : 0), FLACH));
  }
  for (let i = 1; i <= n; i++) { const [x, y] = ort((i - 1) / n), [u, v] = ort(i / n); teile.push(linie(x, y, u, v, 1.3, farbe, Math.max(0, ton - 1), FLACH)); }
  return teile;
}

const grossblatt = (w, lang, farbe, ton) => {
  const c = Math.cos(w), s = Math.sin(w), p = (x, y) => [c * x - s * y, s * x + c * y], b = lang * 0.36;
  const seite = (k) => [[lang * 0.22, k * b * 0.7], [lang * 0.4, k * b], [lang * 0.44, k * b * 0.45], [lang * 0.6, k * b * 0.92], [lang * 0.64, k * b * 0.4], [lang * 0.8, k * b * 0.6]];
  return [vieleck([p(1, 0), ...seite(1).map((o) => p(...o)), p(lang, 0), ...seite(-1).reverse().map((o) => p(...o))], farbe, ton), linie(...p(2, 0), ...p(lang - 2, 0), 1.1, farbe, ton + 2, FLACH)];
};

const splitter = (x, y, w, lang, dick, farbe, ton) => {
  const c = Math.cos(w), s = Math.sin(w), p = (a, b) => [x + c * a - s * b, y + s * a + c * b];
  return [vieleck([p(0, -dick), p(lang * 0.75, -dick), p(lang, 0), p(lang * 0.75, dick), p(0, dick)], farbe, ton), vieleck([p(0, -dick * 0.9), p(lang * 0.72, -dick * 0.9), p(lang * 0.95, 0), p(0, 0)], farbe, ton + 1, FLACH)];
};

const fels = (r, moos) => () => [
  vieleck(imKreis(9, (c, s, i) => [[c * r * (0.86 + ((i * 7) % 5) * 0.045), s * r * (0.8 + ((i * 5) % 4) * 0.05)]]), 'kette', 2, { rost: 0.5 }),
  vieleck(imKreis(7, (c, s, i) => [[c * r * 0.66 - r * 0.09, s * r * (0.52 + (i % 3) * 0.05) - r * 0.12]]), 'kette', 4, { rost: 0.6 }),
  linie(-r * 0.2, r * 0.1, r * 0.35, r * 0.5, 1, 'kette', 0, FLACH), linie(-r * 0.2, r * 0.1, -r * 0.5, r * 0.4, 1, 'kette', 1, FLACH),
  ...moos.flatMap(([x, y, s, f]) => [kreis(x * r, y * r, s, f ?? 'gruen', f ? 1 : 0), kreis(x * r, y * r - 0.4, s - 1, f ?? 'gruen', f ? 3 : 1, RUND)]),
];

export const PFLANZENBILDER = {
  // Dschungel
  farnbaum: { b: 116, h: 116, teile: () => [
    ...imKreis(8, (c, s, i, w) => wedel(w, 50, 'gruen', 0)), ...imKreis(8, (c, s, i, w) => wedel(w, 40, 'gruen', 1), 0.39),
    kreis(0, 0, 8, 'kiste', 1), kreis(0, 0, 6.5, 'kiste', 2, RUND), ...imKreis(5, (c, s) => kreis(c * 3.4, s * 3.4, 1.6, 'gruen', 3, FLACH)),
  ] },
  farn: { b: 52, h: 52, teile: () => [...imKreis(7, (c, s, i, w) => wedel(w, 20 + (i % 2) * 3, 'gruen', 1)), kreis(0, 0, 2.6, 'gruen', 3, RUND)] },
  blattpflanze: { b: 56, h: 56, teile: () => [
    ...imKreis(5, (c, s, i, w) => grossblatt(w, 26, 'gruen', 1), 0.2), ...imKreis(4, (c, s, i, w) => grossblatt(w, 18, 'gruen', 2), 0.7), kreis(0, 0, 2.6, 'pink', 3, RUND),
  ] },
  wurzel: { b: 104, h: 50, teile: () => [
    ...[[-46, 14, -20, 2, 5], [-20, 2, 12, -4, 7.5], [12, -4, 46, 10, 5], [-34, -17, -14, 0, 4.4], [6, -3, 26, -20, 4.4], [-6, -1, 6, 19, 4], [30, 3, 47, -8, 3]].map(([a, b, c, d, e]) => linie(a, b, c, d, e, 'kiste', 1, { rost: 0.6 })),
    ...[[-40, 11, -20, 1], [-18, 0, 12, -6], [14, -4, 40, 6]].map(([a, b, c, d]) => linie(a, b - 0.6, c, d - 0.6, 1.4, 'kiste', 3, FLACH)),
    kreis(-20, 2, 5, 'kiste', 2, RUND), kreis(12, -4, 5, 'kiste', 2, RUND), kreis(-4, -3, 4, 'gruen', 1), kreis(1, -5, 3, 'gruen', 2), kreis(24, 0, 3.4, 'gruen', 1), kreis(-29, 6, 2.6, 'mint', 3, RUND), kreis(18, -13, 2.2, 'mint', 3, RUND),
  ] },
  baumstumpf: { b: 56, h: 56, teile: () => [
    ...imKreis(7, (c, s, i, w) => horn(w, 13, 25, 5, 0.3, 'kiste', 1, 6), 0.3),
    kreis(0, 0, 17, 'kiste', 1, { rost: 0.6 }), kreis(0, 0, 14, 'kiste', 3, { rost: 0.4 }), ...[11, 7.4, 4].map((r) => ring(0, 0, r, 1, 'kiste', 1, FLACH)), kreis(0.6, 0, 1.4, 'kiste', 0, FLACH), linie(2, 1, 13, 5, 1, 'kiste', 0, FLACH),
    ...[[-14, 9, 6.4], [-7, 15, 5], [-18, 1, 4.6]].flatMap(([x, y, r]) => [kreis(x, y, r, 'blau', 1), kreis(x, y - 0.6, r - 1.4, 'blau', 3, RUND)]), kreis(11, -11, 4, 'gruen', 1), kreis(14, -7, 3, 'gruen', 2),
  ], licht: { farbe: 'blau', radius: 24 } },
  // Pilze
  schirmpilz: { b: 78, h: 78, teile: () => [                       // flach und weit, mit offenen Lamellen
    kreis(0, 0, 35, 'blau', 0), kreis(0, 0, 33.5, 'blau', 2), ...imKreis(28, (c, s, i) => linie(c * 11, s * 11, c * (31 + (i % 2)), s * (31 + (i % 2)), 1.3, 'blau', i % 2 ? 1 : 3, FLACH)),
    ring(0, 0, 21, 1.4, 'blau', 4, FLACH), kreis(0, 0, 11, 'blau', 1), kreis(0, 0, 9.5, 'blau', 3, RUND), kreis(-3, -3, 1.8, 'blau', 5, FLACH),
  ], licht: { farbe: 'blau', radius: 50 } },
  trichter: { b: 48, h: 48, teile: () => [
    vieleck(imKreis(24, (c, s, i) => [[c * (19 + [0, 2.4, 0.6, -1][i % 4]), s * (19 + [0, 2.4, 0.6, -1][i % 4])]]), 'orange', 1), kreis(0, 0, 17, 'orange', 2), ring(0, 0, 14, 1.2, 'orange', 3, FLACH), ring(0, 0, 11, 1.2, 'orange', 1, FLACH),
    kreis(0, 0, 9, 'orange', 0, FLACH), kreis(0.8, 1, 6, 'mint', 1, FLACH), kreis(1, 1.4, 4, 'mint', 3, FLACH), kreis(-0.4, 0, 1.2, 'mint', 5, FLACH),
  ], licht: { farbe: 'mint', radius: 22 } },
  morchel: { b: 34, h: 38, teile: () => [
    kreis(0, 1, 14, 'kiste', 1), kreis(0, 0, 13, 'kiste', 3, RUND),
    ...[[-7, -6], [0, -8], [7, -5], [-9, 1], [-3, -1], [4, 0], [10, 2], [-6, 7], [1, 6], [7, 8]].flatMap(([x, y]) => [kreis(x, y, 2.7, 'kiste', 0, FLACH), kreis(x + 0.4, y + 0.7, 1.4, 'kiste', 1, FLACH)]),
  ] },
  koralle: { b: 44, h: 44, teile: () => [
    ...imKreis(7, (c, s, i, w) => [linie(0, 0, c * 11, s * 11, 4.4, 'pink', 1), ...[-0.42, 0.42].flatMap((a) => { const x = c * 11 + Math.cos(w + a) * 7, y = s * 11 + Math.sin(w + a) * 7; return [linie(c * 11, s * 11, x, y, 3, 'pink', 2), kreis(x, y, 2.3, 'pink', 4, RUND)]; })]),
    kreis(0, 0, 5, 'pink', 2, RUND), ...imKreis(4, (c, s) => kreis(c * 5.5, s * 5.5, 1.7, 'pink', 4, FLACH), 0.4),
  ], licht: { farbe: 'pink', radius: 24 } },
  // Alien
  tentakel: { b: 76, h: 76, teile: () => [
    ...imKreis(6, (c, s, i, w) => [...horn(w, 8, 34, 7, i % 2 ? 1.1 : 0.7, 'violett', 1, 18), ...[0.3, 0.45, 0.6, 0.75].map((t) => { const a = w + (i % 2 ? 1.1 : 0.7) * t, r = 8 + 26 * t; return kreis(Math.cos(a) * r, Math.sin(a) * r, 1.7 - t, 'pink', 3, FLACH); })]),
    kreis(0, 0, 12, 'violett', 0), kreis(0, 0, 10.5, 'violett', 2, RUND), ...imKreis(8, (c, s) => vieleck([[c * 7 - s * 2, s * 7 + c * 2], [c * 7 + s * 2, s * 7 - c * 2], [c * 2.4, s * 2.4]], 'metall', 4, FLACH)), kreis(0, 0, 2.6, 'rauch', 0, FLACH),
  ], licht: { farbe: 'violett', radius: 34 } },
  kristall: { b: 54, h: 54, teile: () => [
    ...splitter(0, 4, -2.7, 20, 4, 'blau', 1), ...splitter(2, 3, -0.4, 21, 4.4, 'blau', 1), ...splitter(-2, 4, 2.6, 15, 3.6, 'blau', 1), ...splitter(3, 5, 0.7, 15, 3.6, 'blau', 2),
    ...splitter(-2, 4, -2.05, 24, 5, 'blau', 2), ...splitter(1, 5, -1.25, 25, 5.4, 'blau', 3), kreis(0, 6, 6, 'kette', 2, { rost: 0.6 }), kreis(-6, 8, 3.6, 'kette', 3), kreis(6, 9, 3, 'kette', 1),
  ], licht: { farbe: 'blau', radius: 32 } },
  kapsel: { b: 60, h: 52, teile: () => [                           // durchsichtige Hülle, innen schläft etwas
    ...imKreis(6, (c, s, i, w) => horn(w, 15, 27, 3.6, 0.5, 'mint', 0, 6), 0.4),
    kreis(0, 0, 19, 'mint', 0), kreis(0, 0, 17.4, 'mint', 1, FLACH), kreis(1, 1, 14, 'mint', 2, FLACH),
    kreis(3, -2, 5, 'rauch', 1, FLACH), linie(0, 2, -5, 6, 4.4, 'rauch', 1, FLACH), linie(-5, 6, -8, 1, 3, 'rauch', 1, FLACH), kreis(4.6, -2.4, 1.1, 'pink', 4, FLACH),
    linie(-13, -7, -6, -13, 2.2, 'mint', 4, FLACH), linie(-14.5, -3, -14, -4.5, 1.6, 'mint', 4, FLACH), ring(0, 0, 17.4, 1.2, 'mint', 3, FLACH),
  ], licht: { farbe: 'mint', radius: 34 } },
  // Steine
  fels: { b: 76, h: 70, teile: fels(34, [[-0.6, 0.35, 7], [-0.35, 0.6, 5], [0.5, -0.45, 5], [0.62, 0.2, 3.4, 'mint']]) },
  felsKlein: { b: 42, h: 40, teile: fels(18, [[-0.5, 0.4, 4.4], [0.45, -0.3, 2.8, 'pink']]) },
  schilf: { b: 42, h: 42, teile: () => [
    ...imKreis(13, (c, s, i) => linie(c * 2, s * 2, c * (13 + (i * 5) % 6), s * (13 + (i * 5) % 6), 1.6, 'oliv', 1 + (i % 3), FLACH)),
    ...imKreis(5, (c, s) => linie(c * 9, s * 9, c * 14, s * 14, 3, 'kiste', 2), 0.3), kasten(0, 0, 4, 4, 'oliv', 1, { ecke: 2 }),
  ] },
};
