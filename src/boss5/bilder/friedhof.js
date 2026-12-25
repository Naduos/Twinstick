// Die Wracks auf dem Friedhof, der Schrott dazwischen, das zugewachsene Tor und was vom Boss übrig bleibt.
import { einrichtungsbild } from '../../kern/einrichtungsbild.js';
import { streu } from '../../kern/pixel/farben.js';
import { PIXEL, figur, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { MITTE, UNTEN } from '../arena.js';
import { torZu } from '../kampf.js';
import { WRACK, kampf } from '../zustand.js';
import { FLACH, hut, kasten, kreis, linie, moos } from './teile.js';

// Umgekippte, ausgebrannte Kampfroboter, jeder anders bewachsen
const kette = (y, dreh = 0) => [kasten(0, y, 34, 9, 'kette', 2, { ecke: 2, dreh }), ...[-13, -8, -3, 2, 7, 12].map((x) => kasten(x, y + x * dreh, 1.6, 8, 'kette', 4, FLACH))];
const WRACKS = {
  1: () => [
    ...kette(-12), ...kette(13, 0.12), kasten(0, 0, 30, 20, 'metall', 1, { ecke: 3, rost: 0.8 }), kasten(-2, 0, 22, 14, 'gegner', 1, { ecke: 2, rost: 0.8 }),
    kreis(3, -1, 9, 'metall', 2, { rost: 0.7 }), kreis(3, -1, 4, 'kette', 0, FLACH), linie(9, -2, 21, -8, 5, 'metall', 2, { rost: 0.6 }),
    ...moos(-11, -7, 6), ...moos(8, 10, 5), ...hut(-9, 5, 6, 'violett'), ...hut(-14, 10, 3.6, 'violett'), ...hut(12, 3, 3, 'mint'),
  ],
  2: () => [
    ...kette(12), kasten(2, -12, 18, 7, 'kette', 1, { dreh: -0.4 }), kasten(-1, 0, 28, 21, 'metall', 1, { ecke: 4, rost: 0.8 }),
    kasten(-7, -1, 12, 16, 'oliv', 1, { ecke: 2, rost: 0.7 }), kreis(7, 0, 8, 'metall', 2, { rost: 0.8 }), kreis(7, 0, 3.4, 'rot', 0, FLACH), kasten(19, 3, 10, 5, 'metall', 2, { dreh: 0.5, rost: 0.6 }),
    ...moos(-2, 9, 6), ...moos(-14, -6, 5), ...hut(-5, -5, 7, 'pink'), ...hut(3, -10, 4, 'pink'), ...hut(13, 9, 3, 'pink'),
  ],
  3: () => [
    ...kette(-13, -0.1), ...kette(12), kasten(0, 0, 32, 19, 'metall', 1, { ecke: 3, rost: 0.9 }), kasten(8, 0, 10, 15, 'gegner', 2, { ecke: 1, rost: 0.8 }),
    kreis(-5, 0, 8.6, 'metall', 2, { rost: 0.7 }), linie(-5, 0, -19, 9, 4.6, 'metall', 2), kreis(-5, 0, 3.8, 'kette', 0, FLACH),
    ...moos(11, -9, 6), ...moos(2, 8, 5), ...hut(-9, -9, 5, 'mint'), ...hut(-2, -12, 3.4, 'mint'), ...hut(14, 6, 5.6, 'mint'),
  ],
  4: () => [
    ...kette(-12), ...kette(12, -0.15), kasten(0, 0, 28, 22, 'metall', 1, { ecke: 5, rost: 0.8 }), kasten(0, 0, 20, 14, 'violett', 0, { ecke: 3, rost: 0.6 }),
    kreis(0, 1, 9, 'metall', 2, { rost: 0.8 }), kreis(0, 1, 5, 'metall', 0, FLACH), linie(-3, -3, 5, 6, 1, 'kette', 0, FLACH), kasten(-14, -4, 9, 5, 'metall', 2, { dreh: -0.6 }),
    ...moos(-8, 9, 6), ...moos(12, -8, 5), ...hut(4, -6, 6, 'violett'), ...hut(10, 8, 4, 'pink'), ...hut(-12, 3, 3, 'violett'),
  ],
};
for (const [nr, teile] of Object.entries(WRACKS)) einrichtungsbild(`${WRACK}${nr}`, { b: 50, h: 46, teile });

// Flacher Schrott, über den man einfach fährt
const SCHROTT = [
  () => [linie(-8, 3, 6, -3, 4, 'metall', 1, { rost: 0.7 }), kreis(7, -3, 3.4, 'metall', 2, { rost: 0.6 }), ...moos(-4, 2, 2.6)],
  () => [kasten(0, 0, 13, 10, 'metall', 1, { ecke: 2, dreh: 0.4, rost: 0.8 }), kasten(3, -1, 2, 2.4, 'kette', 0, FLACH), kasten(3, 3, 2, 2.4, 'kette', 0, FLACH), ...hut(-4, 3, 2.6, 'violett')],
  () => [kasten(0, 0, 20, 5, 'kette', 2, { dreh: -0.3 }), ...[-7, -3, 1, 5].map((x) => kasten(x, -x * 0.3, 1.2, 4, 'kette', 4, FLACH))],
  () => [kreis(0, 0, 6, 'kette', 2), kreis(0, 0, 3.6, 'metall', 1, { rost: 0.7 }), kreis(0, 0, 1.4, 'kette', 0, FLACH), ...moos(4, 3, 2.4)],
  () => [linie(-6, -5, 2, 0, 1.6, 'metall', 2), linie(2, 0, 7, 6, 1.6, 'metall', 1), kasten(-6, -5, 6, 4, 'gegner', 1, { rost: 0.8 })],
];
const STELLEN = [
  [470, 130], [760, 120], [230, 160], [1110, 250], [140, 520], [520, 250], [760, 260], [450, 420], [740, 440], [1010, 340],
  [560, 590], [760, 620], [250, 640], [1120, 600], [420, 330], [1000, 640], [860, 370], [190, 270], [640, 500], [560, 90],
];
export function maleSchrott(ctx, z) {
  if (!kampf(z)) return;
  STELLEN.forEach(([x, y], i) => {
    const n = i % SCHROTT.length, w = Math.floor(streu(i, 5) * 8);
    maleFigur(ctx, figur(`friedhofschrott/${n}/${w}`, 30, 30, SCHROTT[n], (w * Math.PI) / 4), x, y);
  });
}

// Ranken verschließen den Weg, auf dem man kam
const ranken = () => [0, 1, 2].flatMap((nr) => Array.from({ length: 14 }, (_, i) => {
  const y = (x) => Math.sin(x / 6 + nr * 2) * 4, x = -28 + i * 4;
  return [linie(x, y(x), x + 4, y(x + 4), 4.4 - nr, nr === 1 ? 'violett' : 'gruen', 1 + (nr > 0)), ...(i % 4 === nr ? [kreis(x, y(x), 2.6, 'pink', 3, { rund: true })] : [])];
}).flat());
export function maleTor(ctx, z) {
  if (!kampf(z) || !torZu(z)) return;
  maleFigur(ctx, figur('friedhofstor', 66, 24, ranken), MITTE.x, UNTEN + 20, 3);
}

// Nach der Explosion: Brandfleck, Sporen und Metallteile
const fleck = () => Array.from({ length: 26 }, (_, i) => {
  const w = streu(i, 71) * 6.28, d = streu(i, 72) * 30;
  return kreis(Math.cos(w) * d, Math.sin(w) * d, 7 + streu(i, 73) * 6, 'rauch', i % 3 ? 0 : 1, FLACH);
});
export function maleReste(ctx, z) {
  const b = kampf(z);
  if (b?.zustand !== 'tot') return;
  const { x, y } = b.ort, t = Math.min(1, (z.schritt - b.seit) / 26), weit = 1 - (1 - t) ** 2;
  maleFigur(ctx, figur('verpilzterfleck', 90, 90, fleck), x, y);
  for (let i = 0; i < 26; i++) {
    const w = streu(i, 61) * 6.28, d = (50 + streu(i, 62) * 210) * weit, n = i % SCHROTT.length, dreh = Math.floor(streu(i, 63) * 8);
    maleFigur(ctx, figur(`friedhofschrott/${n}/${dreh}`, 30, 30, SCHROTT[n], (dreh * Math.PI) / 4), x + Math.cos(w) * d, y + Math.sin(w) * d * 0.8, (1 - t) * 14);
  }
  for (let i = 0; i < 18; i++) {                     // leuchtende Sporen steigen noch eine Weile auf
    const alter = (z.schritt - b.seit) / 300;
    if (alter > 1) break;
    const w = streu(i, 64) * 6.28, d = 40 + streu(i, 65) * 200 * (0.4 + alter);
    maleSchein(ctx, x + Math.cos(w) * d, y + Math.sin(w) * d * 0.8 - alter * 60 * PIXEL * 0.4, 9, i % 2 ? 'pink' : 'violett', 0.7 * (1 - alter));
  }
}
