// Entscheidet, welche Map als Nächstes kommt: ein Level der Basis oder eines anderen Bioms oder die Arena eines Bosses.
import { BASIS } from '../kern/biome.js';
import { neueArena } from '../kern/bosse.js';
import { naechsteStation } from '../kern/run.js';
import { mitAufzuegen } from './arena.js';
import { neueBasis } from './basis.js';
import { neueBiomMap } from './biome.js';

export function naechsteMap(z) {
  const station = naechsteStation(z), { art, biom, levelImRun, letzte } = station;
  if (art === 'boss') return mitAufzuegen(neueArena(z), !letzte);     // nach dem letzten Boss ist der Run gewonnen
  if (biom !== BASIS) return neueBiomMap(z, station);
  return neueBasis(z.zufall, { level: levelImRun });
}
