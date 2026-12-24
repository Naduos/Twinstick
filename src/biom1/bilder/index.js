// Meldet alle Bilder der Einrichtung beim Kern an.
import { einrichtungsbild } from '../../kern/einrichtungsbild.js';
import { BAU } from './bau.js';
import { STATION } from './station.js';
import { WUESTE } from './wueste.js';

export const BILDER = { ...STATION, ...WUESTE, ...BAU };
for (const [art, bild] of Object.entries(BILDER)) einrichtungsbild(`biom1-${art}`, bild);
