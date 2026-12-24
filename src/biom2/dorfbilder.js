// Bilder des Aliendorfs. Niemand hat hier gemauert: Die Häuser sind gewachsen, geschlüpft oder ausgeschieden.
// Der Wald wächst über alles hinweg. Jede Behausung hat leuchtende Fenster und einen Eingang nach rechts, viertel dreht sie zum Platz.
import { blaetter } from './blaetter.js';
import { FLACH, RUND, horn, imKreis, kasten, kreis, linie, ring, vieleck } from './formteile.js';

const TIEF = 'violett';

// Moos, Blätter und kleine Leuchtpilze, die an einem Bau hochwachsen: [x, y, Größe, was]
const bewuchs = (orte) => orte.flatMap(([x, y, r, was]) => {
  if (was === 'pilz') return [kreis(x, y, r, 'mint', 1), kreis(x, y - 0.5, r - 1.2, 'mint', 3, RUND), kreis(x - r * 0.3, y - r * 0.4, 0.8, 'mint', 5, FLACH)];
  if (was === 'rosa') return [kreis(x, y, r, 'pink', 1), kreis(x, y - 0.5, r - 1.2, 'pink', 3, RUND)];
  if (was === 'blatt') return blaetter(6, 1, r, r * 0.26, 'gruen', 1, x).map((t) => (t.punkte ? { ...t, punkte: t.punkte.map(([a, b]) => [a + x, b + y]) } : { ...t, x: t.x + x, y: t.y + y, x2: t.x2 + x, y2: t.y2 + y }));
  return [kreis(x, y, r, 'gruen', 0), kreis(x + r * 0.7, y + r * 0.3, r * 0.65, 'gruen', 0), kreis(x - 0.4, y - 0.6, r - 1.4, 'gruen', 1, RUND), kreis(x + r * 0.7, y + r * 0.2, r * 0.4, 'gruen', 2, RUND)];
});

// Eingang nach rechts: gerippter Schlauch, vorne fällt Licht heraus
const eingang = (x, b) => [
  vieleck([[x + 4, -b * 0.55], [x + 17, -b], [x + 17, b], [x + 4, b * 0.55]], 'mint', 1, FLACH),
  vieleck([[x + 4, -b * 0.4], [x + 13, -b * 0.62], [x + 13, b * 0.62], [x + 4, b * 0.4]], 'mint', 2, FLACH),
  ...[0, 4, 8].map((n) => kasten(x - 6 + n, 0, 5, b * 1.9 - n * 0.4, TIEF, n % 8 ? 1 : 2, { ecke: 2 })),
  kasten(x + 5.5, 0, 3, b * 1.1, 'mint', 4, { ecke: 1, flach: true }), kasten(x + 6.5, 0, 1.4, b * 0.6, 'mint', 5, FLACH),
  ...[-1, 1].flatMap((s) => [linie(x + 3, s * b * 0.95, x + 12, s * b * 0.9, 3, 'metall', 3), linie(x + 12, s * b * 0.9, x + 16, s * b * 0.5, 1.8, 'metall', 4)]),
];

// Ein Hut über dem anderen, in den Ritzen dazwischen liegen die Fenster.
const stufenhut = (r, stufen, ab = 0.2) => stufen.flatMap(([a, ton, fenster]) => [
  kreis(0, 0, r * a, TIEF, 0),
  kreis(0, 0, r * a - 1.5, TIEF, ton, RUND),
  ...imKreis(Math.round(r * a * 0.62), (c, s) => linie(c * (r * a - 5), s * (r * a - 5), c * (r * a - 2), s * (r * a - 2), 1, TIEF, 0, FLACH)),
  ...(fenster ? [kreis(0, 0, r * (a - 0.21), 'rauch', 0, FLACH), ...imKreis(fenster, (c, s, i, w) => kasten(c * r * (a - 0.27), s * r * (a - 0.27), 2.6, 4.4, 'mint', i % 4 === 1 ? 2 : 4, { dreh: w, flach: true }), ab)] : []),
]);

function pilzhaus(r, stufen, gruen) {
  return () => [
    ...imKreis(9, (c, s, i, w) => horn(w, r * 0.85, r * 1.16, 4.6, i % 2 ? 0.22 : -0.22, TIEF, 0, 6), 0.35),
    ...eingang(r, r * 0.3), ...stufenhut(r, stufen),
    kreis(0, 0, 3.6, 'rauch', 0, FLACH), kreis(0, 0, 2, 'mint', 3, FLACH), ...bewuchs(gruen),
  ];
}

const sechseck = (x, y, r) => Array.from({ length: 6 }, (_, i) => [x + r * Math.cos((i / 3) * Math.PI), y + r * Math.sin((i / 3) * Math.PI)]);
const WABEN = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1], [-2, 1], [-1, -1], [-2, 0], [0, -2], [-1, 2], [1, 1]];
function wabenhaus() {
  const R = 11.5, orte = WABEN.map(([a, b]) => ({ x: a * R * 1.5 + 2, y: (b + a / 2) * R * 1.732 }));
  return [
    ...orte.map(({ x, y }) => vieleck(sechseck(x, y, R + 3), 'kiste', 0)),
    ...eingang(28, 9),
    ...orte.map(({ x, y }) => vieleck(sechseck(x, y, R + 0.8), 'kiste', 2)),
    ...orte.flatMap(({ x, y }, i) => {
      const art = [4, 1, 0, 3, 4, 2, 0, 4, 1, 3, 2, 4, 0][i];                                    // 0 verschlossen, sonst wie hell es darin leuchtet
      if (!art) return [vieleck(sechseck(x, y, R - 2.5), 'kiste', 1), kreis(x, y, 5.5, 'kiste', 2, RUND)];
      return [vieleck(sechseck(x, y, R - 2.5), 'mint', 0, FLACH), vieleck(sechseck(x, y, R - 4), 'mint', Math.min(3, art), FLACH),
        kreis(x - 0.5, y + 0.5, 3.4, 'gruen', art === 4 ? 1 : 0, FLACH), ...(art === 4 ? [kreis(x - 1.5, y - 1, 1.1, 'mint', 5, FLACH)] : [])];
    }),
    ...bewuchs([[-30, 12, 8], [-22, 28, 6], [24, -22, 6], [4, -36, 6], [-34, -10, 6], [-32, 22, 11, 'blatt'], [20, 34, 10, 'blatt'], [-8, 38, 3.4, 'pilz'], [-37, 4, 3, 'pilz'], [30, -20, 3, 'rosa']]),
  ];
}

// Schneckenhaus: Die Röhre wird nach innen immer enger.
function spiralhaus() {
  const teile = [], n = 34;
  for (let i = 0; i < n; i++) {
    const t = i / n, w = -0.35 - t * 4.1 * Math.PI, R = 27 * Math.exp(-t * 1.75) + 0.5, r = 15.5 * Math.exp(-t * 1.6), x = Math.cos(w) * R, y = Math.sin(w) * R;
    teile.push(kreis(x, y, r, 'blau', 0), kreis(x, y, r - 1.2, 'blau', i % 3 === 0 ? 0 : 1, RUND));
    if (i % 3 === 1 && r > 5) { const a = R + r * 0.42; teile.push(kreis(Math.cos(w) * a, Math.sin(w) * a, 1.9, 'mint', 4, FLACH)); }
  }
  return [...imKreis(7, (c, s, i, w) => horn(w, 34, 46, 3.4, 0.25, 'blau', 0, 5), 0.6), ...teile.slice(0, 2),
    ...eingang(34, 9).map((p) => (p.form === 'vieleck' ? { ...p, punkte: p.punkte.map(([x, y]) => [x, y - 6]) } : { ...p, y: p.y - 6, ...(p.y2 !== undefined && { y2: p.y2 - 6 }) })), ...teile,
    kreis(0, 0, 3, 'mint', 2, FLACH), kreis(0, 0, 1.6, 'mint', 5, FLACH),
    ...bewuchs([[-30, 8, 7], [-26, 20, 6], [6, 34, 7], [-8, -36, 6], [-34, 16, 11, 'blatt'], [16, 32, 10, 'blatt'], [-37, 2, 3, 'pilz'], [12, 38, 3, 'rosa']])];
}

// Stück des Pflanzenwalls: verfilzte Ranken voller Blätter und Dornen, rund, damit es in jede Richtung weitergeht
const pflanzenwall = (art) => () => [
  ...blaetter(9, 8, 28, 5.4, 'gruen', 0, art), ...blaetter(8, 6, 23, 5, 'gruen', 1, art + 0.3),
  ...imKreis(3, (c, s, i, w) => horn(w, 21, 9, 3.6, 2.6, TIEF, 1, 16), art * 0.7), ...imKreis(art === 2 ? 9 : 5, (c, s, i, w) => horn(w, 13, art === 2 ? 27 : 22, 2.8, 0.3, 'metall', 2, 5), 0.5 + art),
  ...blaetter(6, 1, 14, 4, 'gruen', 2, art * 0.4),
  ...(art === 1 ? [[-9, -7], [10, 4], [-4, 11]].flatMap(([x, y], i) => [...imKreis(5, (c, s) => kreis(x + c * 3.4, y + s * 3.4, 2.4, i % 2 ? 'violett' : 'pink', 3)), kreis(x, y, 1.8, 'mint', 5, FLACH)]) : [kreis(0, 0, 3.6, TIEF, 2, RUND)]),
];

export const DORFBILDER = {
  pilzhaus: { b: 116, h: 100, teile: pilzhaus(38, [[1, 1, 13], [0.62, 2, 8], [0.31, 3, 0]], [[-30, 17, 8], [-22, 26, 6], [-35, 4, 5], [16, -33, 7], [27, -26, 5], [-10, -20, 4.5], [-26, 25, 12, 'blatt'], [22, 30, 10, 'blatt'], [-36, 12, 3.4, 'pilz'], [-33, 19, 2.6, 'pilz'], [22, -34, 3, 'rosa'], [8, 34, 3, 'pilz']]), licht: { farbe: 'mint', radius: 58 } },
  pilzhausKlein: { b: 82, h: 68, teile: pilzhaus(24, [[1, 2, 8], [0.52, 3, 0]], [[-18, 12, 6], [10, -21, 5], [-14, -15, 4], [-17, 17, 9, 'blatt'], [-23, 7, 2.8, 'pilz'], [15, -20, 2.6, 'rosa']]), licht: { farbe: 'mint', radius: 40 } },
  wabenhaus: { b: 112, h: 102, teile: wabenhaus, licht: { farbe: 'mint', radius: 56 } },
  spiralhaus: { b: 112, h: 100, teile: spiralhaus, licht: { farbe: 'mint', radius: 54 } },
  // Mitte des Dorfs: Knochenkrallen über einem großen Auge, das einzige giftgrüne Licht im Dorf neben Kesseln und Eiern
  schrein: { b: 96, h: 96, teile: () => [
    kreis(0, 0, 36, 'kette', 1), ring(0, 0, 33, 3, 'kette', 3), ...imKreis(16, (c, s, i) => kreis(c * 33, s * 33, 1.5, 'gruen', i % 2 ? 4 : 1, FLACH)),
    kreis(0, 0, 27, 'gruen', 0, FLACH), kreis(0, 0, 25, 'gruen', 1, FLACH),
    vieleck([[-22, 0], [-13, -10], [0, -14.5], [13, -10], [22, 0], [13, 10], [0, 14.5], [-13, 10]], 'gruen', 3, FLACH),
    kreis(0, 0, 11.5, 'gruen', 5, FLACH), kreis(0, 0, 10, 'gruen', 4, FLACH),
    ...imKreis(12, (c, s) => linie(c * 5, s * 5, c * 9.4, s * 9.4, 0.9, 'gruen', 2, FLACH)),
    vieleck([[0, -10], [3, 0], [0, 10], [-3, 0]], 'rauch', 0, FLACH), kreis(-4.5, -4.5, 1.7, 'gruen', 5, FLACH),
    ...imKreis(8, (c, s, i, w) => horn(w, 43, 20, 4.6, 0.55, 'metall', 3), 0.2),
    ...bewuchs([[-30, 20, 6], [28, -24, 6], [31, 18, 5], [-22, -31, 5], [-24, 30, 3, 'pilz'], [36, 10, 2.8, 'rosa']]),
  ], licht: { farbe: 'gruen', radius: 88 } },
  // Augenstängel an den Eingängen des Dorfs
  wachauge: { b: 50, h: 50, teile: () => [
    ...imKreis(5, (c, s, i, w) => horn(w, 6, 22, 4, 0.6, TIEF, 1, 8)),
    kreis(0, 0, 13, TIEF, 0), kreis(0, 0, 11.6, TIEF, 2, RUND), kreis(0, 0, 8.6, 'metall', 5, RUND),
    ...imKreis(5, (c, s) => linie(c * 6, s * 6, c * 8.2, s * 8.2, 0.8, 'pink', 2, FLACH), 0.3),
    kreis(0, 0, 5, 'gruen', 1, FLACH), kreis(0, 0, 4.2, 'gruen', 3, FLACH), kasten(0, 0, 1.8, 7, 'rauch', 0, FLACH), kreis(-2, -2.4, 1, 'gruen', 5, FLACH),
  ], licht: { farbe: 'gruen', radius: 30 } },
  laterne: { b: 30, h: 30, teile: () => [
    ...imKreis(3, (c, s, i, w) => horn(w, 2, 11, 2.4, 0.5, TIEF, 0, 5), 0.5), linie(-6, 6, -3, -2, 2.6, TIEF, 2), linie(-3, -2, 3, -5, 2.2, TIEF, 2),
    kreis(4, -3, 5.6, 'mint', 1), kreis(4, -3, 4.4, 'mint', 4, FLACH), kreis(3, -4, 1.8, 'mint', 5, FLACH),
  ], licht: { farbe: 'mint', radius: 36 } },
  wall: { b: 62, h: 62, teile: pflanzenwall(0) },
  wallBluete: { b: 62, h: 62, teile: pflanzenwall(1) },
  wallDornen: { b: 62, h: 62, teile: pflanzenwall(2) },
  // Beet mit Eiern, die leise leuchten
  brutbeet: { b: 66, h: 46, teile: () => [
    kasten(0, 0, 60, 40, TIEF, 0, { ecke: 14 }), kasten(0, 0, 55, 35, 'kiste', 0, { ecke: 12, rost: 0.8 }),
    ...[[-19, -8], [-7, -9], [6, -8], [18, -7], [-21, 5], [-10, 5], [2, 6], [14, 6], [-3, -1]].flatMap(([x, y], i) => [
      kreis(x, y, i === 8 ? 4 : 5.6, 'gruen', 0), kreis(x, y, i === 8 ? 3 : 4.6, 'gruen', i % 3 === 1 ? 3 : 2, RUND), kreis(x - 1, y + 0.6, 1.7, i % 3 === 1 ? 'pink' : 'gruen', 1, FLACH), kreis(x - 1.4, y - 2, 0.9, 'gruen', 5, FLACH)]),
  ], licht: { farbe: 'gruen', radius: 30 } },
  kessel: { b: 44, h: 44, teile: () => [
    ...imKreis(6, (c, s, i, w) => horn(w, 12, 20, 3.4, 0.35, 'metall', 2, 5)),
    kreis(0, 0, 15, 'kette', 1), ring(0, 0, 13, 3, 'kette', 4), kreis(0, 0, 11, 'gruen', 1, FLACH), kreis(1, 1, 8.6, 'gruen', 2, FLACH),
    kreis(-4, -3, 2.8, 'gruen', 4, FLACH), kreis(-4, -3, 1.4, 'gruen', 2, FLACH), kreis(4, 3, 2.2, 'gruen', 4, FLACH), kreis(3, -5, 1.4, 'gruen', 5, FLACH), kreis(-3, 5, 1.2, 'gruen', 5, FLACH),
  ], licht: { farbe: 'gruen', radius: 34 } },
};
