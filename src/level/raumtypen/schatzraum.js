// Schatzraum, mittel voll: Truhen in der Mitte und an den Wänden. Öffnen kann man sie erst mit den Funden.
import { gruppe, reihe } from '../gruppen.js';
import { stapel } from './lager.js';

export function schatzraum(e) {
  const { q, groesse } = e;
  e.inDieMitte(gruppe([['truhe', 0, 0], ['truhe', 84, 0], ['truhe', 42, 60]]));
  e.mehrmals(1 + groesse, 'anWand', () => gruppe([['truhe', 0, 0]]));
  e.mehrmals(1 + groesse, 'anWand', () => stapel(q));
  e.mehrmals(1 + groesse, 'frei', () => stapel(q));
  e.mehrmals(1, 'anWand', () => reihe(['regal', 'regal']));
}
