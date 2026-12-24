// Computerraum, mittel voll: Reihen von Serverschränken und Arbeitsplätze.
import { zufallGanz } from '../../kern/zufall.js';
import { doppelreihe, gruppe, reihe } from '../gruppen.js';

// Konsolen nebeneinander, davor je ein Sessel
export const arbeitsplaetze = (anzahl) =>
  gruppe(Array.from({ length: anzahl }, (_, i) => [['konsole', i * 112, 0], ['sessel', i * 112 + 4, 50]]).flat());

export function computer(e) {
  const { q, groesse } = e;
  e.mehrmals(1 + 1.5 * groesse, 'frei', () => doppelreihe('serverschrank', zufallGanz(q, 3, 4), 2));
  e.mehrmals(1 + 1.5 * groesse, 'anWand', () => reihe(Array(zufallGanz(q, 3, 5)).fill('serverschrank'), 2));
  e.mehrmals(1 + 1.5 * groesse, 'anWand', () => arbeitsplaetze(zufallGanz(q, 1, 3)));
}
