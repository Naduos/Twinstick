// Kommandozentrale, mittel voll: großer Kartentisch, rundherum Konsolen.
import { zufallGanz } from '../../kern/zufall.js';
import { gruppe, reihe } from '../gruppen.js';
import { arbeitsplaetze } from './computer.js';

export function kommando(e) {
  const { q, groesse } = e;
  e.inDieMitte(gruppe([
    ['kartentisch', 0, 0], ['sessel', 0, 98], ['sessel', 98, 0, 3], ['sessel', 0, -98, 2], ['sessel', -98, 0, 1],
  ]));
  e.mehrmals(2 + 2 * groesse, 'anWand', () => arbeitsplaetze(zufallGanz(q, 2, 3)));
  e.mehrmals(1 + groesse, 'frei', () => arbeitsplaetze(zufallGanz(q, 1, 2)));
  e.mehrmals(1 + 0.5 * groesse, 'anWand', () => reihe(Array(zufallGanz(q, 2, 3)).fill('serverschrank'), 2));
}
