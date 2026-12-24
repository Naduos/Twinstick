// Geräusche der Gegner. Heißt eins wie ein Gegner, ist es sein Schuss, mit Tod dahinter sein Ende.
import { eck, geraeusche, rausch } from '../../kern/klaenge.js';

const scheppern = (tief, laut) => ({ laut, schichten: [rausch(5200 * tief, 500 * tief, 0.3, 2, 0.7), eck(300 * tief, 50 * tief, 0.25, 2, 0.5), rausch(3000 * tief, 900, 0.08, 1.4, 0.5, { t: 0.12 }), eck(900 * tief, 700 * tief, 0.06, 1.2, 0.25, { t: 0.2 })] });

geraeusche({
  'biom1-kampfbot': { laut: 0.09, schichten: [eck(760, 210, 0.07, 2, 0.5), rausch(5000, 1500, 0.05, 1.5, 0.4)] },
  'biom1-kampfbotTod': scheppern(1.4, 0.16),
  'biom1-schuetze': { laut: 0.13, schichten: [eck(300, 620, 0.16, 1.8, 0.4), eck(610, 180, 0.2, 2, 0.35, { t: 0.03 })] },
  'biom1-schuetzeTod': scheppern(1, 0.2),
  'biom1-zerleger': { laut: 0.2, schichten: [rausch(2400, 300, 0.16, 1.6, 0.8), eck(150, 60, 0.18, 1.8, 0.6), eck(1150, 820, 0.09, 1.3, 0.25, { t: 0.05 })] },
  'biom1-zerlegerTod': scheppern(0.8, 0.24),
  'biom1-werferTod': scheppern(0.8, 0.22),
  'biom1-kabelpaarTod': { laut: 0.2, schichten: [rausch(7000, 2000, 0.25, 1.4, 0.7), eck(90, 90, 0.22, 1.2, 0.5), eck(1400, 200, 0.14, 2, 0.35)] },
  'biom1-tankbotTod': scheppern(1.1, 0.16),
  'biom1-rollerTod': scheppern(0.8, 0.24),
  'biom1-kolossTod': { laut: 0.36, schichten: [rausch(1800, 80, 0.9, 1.8, 0.9), eck(120, 26, 0.9, 1.6, 0.7), rausch(4200, 600, 0.25, 1.6, 0.5, { t: 0.25 }), eck(620, 90, 0.4, 1.8, 0.3, { t: 0.4 })] },
  'biom1-wurf': { laut: 0.16, schichten: [eck(130, 320, 0.12, 1.6, 0.6), rausch(700, 2600, 0.16, 1.4, 0.4)] },
  'biom1-lunte': { laut: 0.16, schichten: [rausch(5200, 7600, 0.95, 0.5, 0.45), ...[0, 0.3, 0.52, 0.68, 0.8, 0.9].map((t) => eck(980, 980, 0.05, 1, 0.4, { t }))] },
  'biom1-rollen': { laut: 0.18, schichten: [rausch(380, 900, 0.7, 0.8, 0.7, { a: 0.1 }), eck(70, 130, 0.6, 1, 0.4, { a: 0.1 }), eck(1250, 1250, 0.06, 1, 0.2)] },
  'biom1-aufprall': { laut: 0.28, schichten: [rausch(3400, 250, 0.3, 2, 0.9), eck(170, 40, 0.28, 2, 0.6), eck(1050, 760, 0.12, 1.4, 0.25, { t: 0.06 })] },
  'biom1-strom': { laut: 0.18, schichten: [eck(110, 220, 0.45, 0.8, 0.5), rausch(6800, 3200, 0.4, 0.8, 0.45)] },
  'biom1-absprung': { laut: 0.24, schichten: [rausch(500, 2400, 0.3, 1.2, 0.7), eck(70, 190, 0.3, 1.2, 0.5)] },
  'biom1-stampfen': { laut: 0.36, schichten: [rausch(900, 60, 0.5, 2, 1), eck(95, 24, 0.55, 1.8, 0.8), rausch(2600, 700, 0.2, 1.6, 0.35, { t: 0.08 })] },
});
