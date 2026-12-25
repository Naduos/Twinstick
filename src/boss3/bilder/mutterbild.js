// Die Insektenmutter: eine riesige violette Gottesanbeterin. Zeigt unbewegt nach rechts, in kleinen Maßen gebaut und vergrößert.
import { gedreht, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { MUTTER } from '../zahlen.js';
import { kampf } from '../zustand.js';
import { F, FLACH, beide, kasten, kreis, linie, vieleck, winkelNr } from './grundlage.js';

const v = 'violett';
// auf: 0 = Arme angelegt, 1 = ausgeholt, 2 = zugeschlagen
function arm(s, auf) {
  const [ex, ey, hx, hy] = [[14, 11, 22, 4.5], [11, 15, 15, 24], [18, 8, 33, 1.5]][auf], a = ex - (s * hy - s * ey) * 0.18, b = s * ey + (hx - ex) * 0.18 * s;
  return [
    linie(5, s * 2.5, ex, s * ey, 3, v, 3), vieleck([[ex - 1.5, s * ey - s * 1.5], [a, b], [hx, s * hy]], F.knochen, 4),
    ...[0.3, 0.55].map((q) => linie(ex + (hx - ex) * q, s * (ey + (hy - ey) * q), ex + (hx - ex) * q - 0.5, s * (ey + (hy - ey) * q) - s * 2.6, 1, F.knochen, 5, FLACH)),
  ];
}
function teile(auf, spuckt) {
  const bein = (s) => [[-2, -7, -13], [1, 1, 3]].flatMap(([a, b, c]) => [linie(a, s * 2, b, s * 9, 1.4, F.chitin, 5), linie(b, s * 9, c, s * 15, 1, v, 4)]);
  return [
    ...beide(bein), ...beide((s) => [linie(-9, s * 3, -15, s * 12, 1.5, F.chitin, 5), linie(-15, s * 12, -23, s * 17, 1, v, 4)]),
    vieleck([[-2, -3], [-9, -7.4], [-19, -7.6], [-27, -3.4], [-30, 0], [-27, 3.4], [-19, 7.6], [-9, 7.4], [-2, 3]], v, 2),
    ...[-7, -11, -15, -19, -23, -26].map((q, i) => linie(q, -7 + Math.max(0, i - 2) * 1.2, q - 1.4, 7 - Math.max(0, i - 2) * 1.2, 0.5, v, 0, FLACH)),
    ...[-9, -13, -17, -21].flatMap((q, i) => beide((s) => [kreis(q, s * 4.2, 1.15 - i * 0.1, 'pink', 2, FLACH), kreis(q - 0.2, s * 4.2 - 0.3, 0.5, 'pink', 5, FLACH)])),
    ...beide((s) => [
      vieleck([[1, s], [-3, s * 6.6], [-14, s * 9.4], [-24, s * 7.4], [-12, s * 3]], F.chitin, 5),
      ...[0.25, 0.5, 0.75].map((a) => linie(-1 - a * 3, s * (1.4 + a * 3), -10 - a * 11, s * (3.4 + a * 4.4), 0.4, v, 3, FLACH)),
    ]),
    kasten(3, 0, 13, 5, v, 3, { ecke: 2 }), ...arm(-1, auf), ...arm(1, auf),
    ...beide((s) => linie(13, s * 1.5, 20, s * 7, 0.9, v, 4, FLACH)),
    vieleck([[8, -2], [11, -5.2], [17, -0.8], [17, 0.8], [11, 5.2], [8, 2]], v, 3),
    ...beide((s) => [kreis(11.4, s * 3.9, 2, 'pink', 3, FLACH), kreis(11.8, s * 3.6, 0.9, 'pink', 5, FLACH)]),
    ...beide((s) => [linie(12, s * 3, 9, s * 7.6, 0.9, F.knochen, 4), linie(10.4, s * 2.6, 5.6, s * 5, 0.8, F.knochen, 4), linie(16, s, 19, s * 2.2, 0.9, F.knochen, 5)]),
    linie(9, 0, 15, 0, 0.5, v, 5, FLACH), ...[4, 6, 8].map((q) => linie(q, -1.6, q, 1.6, 0.4, v, 1, FLACH)),
    ...(spuckt ? [kreis(17.5, 0, 2, 'gruen', 4, FLACH), kreis(17.5, 0, 1, 'gruen', 5, FLACH)] : []),
  ];
}
const vergroessert = (t, g) => {
  const n = { ...t };
  for (const k of ['x', 'y', 'x2', 'y2', 'r', 'b', 'h', 'dick', 'ecke']) if (k in n) n[k] *= g;
  if (n.punkte) n.punkte = n.punkte.map((p) => p.map((q) => q * g));
  return n;
};
const GROSS = 2.3, STUFEN = 32;                // so viele Drehungen, weniger als sonst, weil sie so groß ist
const bildVon = (n, auf, spuckt, g = GROSS) => {
  const w = (n / STUFEN) * 2 * Math.PI;
  return gedreht(`boss3/mutter/${auf}/${spuckt}/${g}`, Math.ceil(74 * g), { x: Math.cos(w), y: Math.sin(w) }, () => teile(auf, spuckt).map((t) => vergroessert(t, g)));
};

// Während die Spieler hereinkommen, entstehen die Bilder nach und nach, damit später nichts ruckelt.
let vorrat = 0;
export function maleMutter(ctx, z, bild) {
  const b = kampf(z), g = b && !b.wurm && z.gegner.find((o) => o.id === b.id);
  if (!g) return;
  if (vorrat < STUFEN) bildVon(vorrat++, 0, false);
  const m = b.mutter, seit = m ? z.schritt - m.seit : 0;
  const auf = m?.tut === 'schlaegt' ? (seit < MUTTER.klinge.ausholen ? 1 : 2) : b.zustand === 'bebt' ? 1 : 0, p = bild.pos(g);
  if (b.zustand === 'frisst') return;          // siehe wurmbild.js
  const f = bildVon(winkelNr(b.blick, STUFEN), auf, m?.tut === 'spuckt' && seit < MUTTER.saeure.ausholen);
  maleSchein(ctx, p.x, p.y, 80, v, 0.25);
  const ruck = b.zustand === 'bebt' && z.schritt % 4 < 2 ? 3 : 0;
  maleFigur(ctx, f, p.x + ruck, p.y, 8);
  if (z.schritt - (b.getroffenAm ?? -9) < 3 && b.zustand === 'mutter') {
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25;
    maleFigur(ctx, f, p.x, p.y);
  }
}
// Im Maul wird sie immer kleiner. t von 0 bis 1
export function maleOpfer(ctx, p, blick, t) {
  const g = [2.1, 1.7, 1.3, 0.8][Math.min(3, Math.floor(t * 4))];
  maleFigur(ctx, bildVon(winkelNr({ x: blick.x * Math.cos(t * 1.4) - blick.y * Math.sin(t * 1.4), y: blick.y * Math.cos(t * 1.4) + blick.x * Math.sin(t * 1.4) }, STUFEN), 1, false, g), p.x, p.y);
}
