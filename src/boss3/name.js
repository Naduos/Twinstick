// Der Boss hat zwei Namen: Erst steht "Insektenmutter" über dem Lebensbalken, dann "Sandwurm" mit den Marken der Phasen.
// Der Kern liest name und phasen aus der Anmeldung. Darum merkt sich dieses Modul vor jedem Malen, wer gerade da ist.
// Das ist nur für die Anzeige, keine Regel liest es.
import { bossVon } from '../kern/bosse.js';
import { PHASE_2, PHASE_3 } from './zahlen.js';
import { ART, kampf } from './zustand.js';

let istWurm = false;
export const merkeName = (z) => { istWurm = !!kampf(z)?.wurm; };

export const wechselnderName = () => Object.defineProperties(bossVon(ART), {
  name: { get: () => (istWurm ? 'Sandwurm' : 'Insektenmutter') },
  phasen: { get: () => (istWurm ? [PHASE_2, PHASE_3] : []) },
});
