// Waffenlager, mittel voll: Waffenständer und viel Munition, die explodiert.
import { waehle, zufallGanz } from '../../kern/zufall.js';
import { doppelreihe, gruppe, reihe } from '../gruppen.js';

const MUNITION = [
  [['munition', 0, 0], ['munition', 52, 0], ['munition', 26, 36]],
  [['munition', 0, 0], ['munition', 52, 2], ['munition', 2, 36], ['munition', 54, 38]],
  [['kisteGross', 0, 0], ['munition', 74, -12], ['munition', 74, 24]],
  [['munition', 0, 0], ['explosivfass', 50, 4]],
];

export function waffenlager(e) {
  const { q, groesse } = e;
  e.mehrmals(1 + groesse, 'frei', () => doppelreihe('waffenstaender', zufallGanz(q, 2, 3)));
  e.mehrmals(1 + 2 * groesse, 'anWand', () => reihe(Array(zufallGanz(q, 2, 3)).fill('waffenstaender')));
  e.mehrmals(1 + 1.5 * groesse, 'frei', () => gruppe(waehle(q, MUNITION)));
  e.mehrmals(groesse, 'anWand', () => gruppe(waehle(q, MUNITION)));
}
