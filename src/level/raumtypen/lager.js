// Lagerraum, voll: Regalreihen, Kistenstapel und Fässer.
import { waehle, zufallGanz } from '../../kern/zufall.js';
import { doppelreihe, gruppe, reihe } from '../gruppen.js';

export const STAPEL = [
  [['kiste', 0, 0], ['kiste', 57, 0], ['kiste', 0, 57]],
  [['kiste', 0, 0], ['kiste', 57, 4], ['kiste', 3, 57], ['kiste', 60, 61]],
  [['kisteGross', 0, 0], ['kiste', 78, 2]],
  [['kisteGross', 0, 0], ['kisteGross', 6, 63], ['kiste', 82, 30]],
  [['kisteGross', 0, 0], ['kiste', -16, 60], ['fass', 32, 54]],
];
export const FAESSER = [
  [['fass', 0, 0], ['fass', 43, 6], ['explosivfass', 20, 44]],
  [['fass', 0, 0], ['explosivfass', 44, 0]],
  [['explosivfass', 0, 0], ['explosivfass', 42, 8], ['fass', 16, 46], ['fass', 60, 50]],
  [['explosivfass', 0, 0]],
];
export const stapel = (q) => gruppe(waehle(q, STAPEL));
export const faesser = (q) => gruppe(waehle(q, FAESSER));

export function lager(e) {
  const { q, groesse } = e;
  e.mehrmals(1 + 2.5 * groesse, 'frei', () => doppelreihe('regal', zufallGanz(q, 2, 3)));
  e.mehrmals(1 + 2 * groesse, 'anWand', () => reihe(Array(zufallGanz(q, 2, 3)).fill('regal')));
  e.mehrmals(1 + 2 * groesse, 'anWand', () => stapel(q));
  e.mehrmals(1 + 5 * groesse, 'frei', () => stapel(q));
  e.mehrmals(1 + 2.5 * groesse, 'frei', () => faesser(q));
}
