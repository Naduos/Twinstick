// Eigene Geräusche dieses Bioms
import { eck, geraeusche, rausch } from '../kern/klaenge.js';

geraeusche({
  // nasses Platzen: ein dumpfer Schlag, dann schmatzt und tropft es
  'biom1-ei': { laut: 0.3, schichten: [
    rausch(900, 120, 0.16, 2.2, 0.9), eck(210, 48, 0.2, 2, 0.5), rausch(2600, 500, 0.09, 1.5, 0.5, { t: 0.07 }), rausch(1500, 260, 0.14, 1.6, 0.6, { t: 0.15 }),
    eck(330, 90, 0.07, 1.5, 0.35, { t: 0.2 }), eck(260, 70, 0.08, 1.5, 0.3, { t: 0.33 }), rausch(1100, 300, 0.1, 1.8, 0.35, { t: 0.36 }),
  ] },
  'biom1-kokon': { laut: 0.16, schichten: [rausch(3800, 700, 0.2, 1.4, 0.7), eck(140, 60, 0.16, 2, 0.35, { t: 0.05 })] },
  'biom1-haut': { laut: 0.3, schichten: [rausch(260, 700, 0.7, 1, 0.8, { a: 0.2 }), eck(62, 38, 0.8, 1.2, 0.6, { a: 0.1 }), rausch(1700, 350, 0.25, 1.6, 0.4, { t: 0.55 })] },
});
