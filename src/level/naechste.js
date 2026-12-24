// Entscheidet, welche Map als Nächstes kommt: ein Level der Basis oder die Arena eines Bosses.
import { neueArena } from '../kern/bosse.js';
import { naechsteStation } from '../kern/run.js';
import { mitAufzuegen } from './arena.js';
import { neueBasis } from './basis.js';

export function naechsteMap(z) {
  const { art, abschnitt, levelImRun, letzte } = naechsteStation(z);
  if (art === 'boss') return mitAufzuegen(neueArena(z, abschnitt), !letzte);     // nach dem letzten Boss ist der Run gewonnen
  return neueBasis(z.zufall, { level: levelImRun });
}
