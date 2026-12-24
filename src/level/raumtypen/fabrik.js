// Fabrikanlage, voll: ein Reaktor, Pressen mit Förderbändern und Tanks.
import { waehle, zufall, zufallGanz } from '../../kern/zufall.js';
import { gruppe } from '../gruppen.js';
import { faesser } from './lager.js';

const BANDSTUECK = 128;

// Presse, aus der ein Band kommt, manchmal steht am Ende noch eine.
function strasse(q) {
  const lang = zufallGanz(q, 2, 4), ende = 57 + lang * BANDSTUECK;
  const teile = Array.from({ length: lang }, (_, i) => ['foerderband', 57 + (i + 0.5) * BANDSTUECK, 0]);
  teile.push(['presse', 0, 0]);
  if (zufall(q) < 0.4) teile.push(['presse', ende + 57, 0]);
  return gruppe(teile);
}
const TANKS = [[['tank', 0, 0]], [['tank', 0, 0], ['tank', 78, 0]], [['tank', 0, 0], ['tank', 78, 0], ['tank', 156, 0]]];

export function fabrik(e) {
  const { q, groesse } = e;
  e.inDieMitte(gruppe([['generator', 0, 0]]));
  e.mehrmals(2 + 2 * groesse, 'frei', () => strasse(q));
  e.mehrmals(groesse, 'frei', () => gruppe(waehle(q, TANKS)));
  e.mehrmals(1 + 1.6 * groesse, 'anWand', () => gruppe(waehle(q, TANKS)));
  e.mehrmals(groesse, 'anWand', () => gruppe([['presse', 0, 0]]));
  e.mehrmals(1 + 1.5 * groesse, 'frei', () => faesser(q));
}
