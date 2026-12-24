import { eck, geraeusche, rausch } from '../kern/klaenge.js';

export const meldeGeraeuscheAn = () => geraeusche({
  sporenwolke: { laut: 0.12, schichten: [rausch(900, 300, 0.7, 1.6, 0.7), eck(130, 60, 0.18, 2, 0.25)] },
  schnapperZielt: { laut: 0.12, schichten: [eck(90, 210, 0.4, 1, 0.4), rausch(500, 1400, 0.35, 1, 0.3)] },
  schnapperBeisst: { laut: 0.24, schichten: [rausch(3200, 500, 0.09, 2.4, 0.9), eck(240, 60, 0.12, 2.2, 0.6)] },
  // Gegner: ihre Schüsse und alles, was sie sonst tun
  dornenschleuder: { laut: 0.17, schichten: [rausch(5200, 1400, 0.12, 2.2, 0.8), eck(300, 90, 0.12, 2, 0.35)] },
  leuchtmotte: { laut: 0.12, schichten: [eck(900, 380, 0.16, 2, 0.45), eck(1360, 600, 0.12, 2, 0.2)] },
  sporenwurf: { laut: 0.14, schichten: [eck(150, 380, 0.14, 1.8, 0.5), rausch(700, 1800, 0.12, 2, 0.4)] },
  sporenplatzt: { laut: 0.15, schichten: [rausch(1500, 260, 0.5, 2, 0.8), eck(170, 60, 0.14, 2.2, 0.4)] },
  heilgesang: { laut: 0.11, schichten: [eck(262, 262, 0.7, 1.2, 0.3), eck(392, 392, 0.6, 1.4, 0.25, { t: 0.14 }), eck(523, 523, 0.5, 1.6, 0.2, { t: 0.28 })] },
  spriessen: { laut: 0.12, schichten: [eck(110, 420, 0.16, 1.6, 0.45), rausch(500, 1600, 0.12, 2, 0.35)] },
  zerfaellt: { laut: 0.18, schichten: [rausch(2600, 500, 0.14, 2.4, 0.8), eck(320, 130, 0.12, 2, 0.4), eck(420, 180, 0.12, 2, 0.3, { t: 0.07 })] },
  peitsche: { laut: 0.2, schichten: [rausch(1200, 6800, 0.1, 1.4, 0.6), rausch(7000, 1800, 0.07, 3, 0.9, { t: 0.09 })] },
  graben: { laut: 0.15, schichten: [rausch(800, 220, 0.45, 1.5, 0.8)] },
  beben: { laut: 0.16, schichten: [rausch(240, 420, 0.65, 0.9, 0.9), eck(46, 62, 0.65, 0.9, 0.4)] },
  ausbruch: { laut: 0.26, schichten: [rausch(1800, 200, 0.3, 2.2, 0.9), eck(150, 42, 0.22, 2, 0.6)] },
  augeOeffnet: { laut: 0.12, schichten: [eck(180, 760, 0.75, 1, 0.35)] },
  augenstrahl: { laut: 0.12, schichten: [eck(330, 300, 2.3, 0.7, 0.3), eck(496, 452, 2.3, 0.7, 0.16)] },
  blattschild: { laut: 0.09, schichten: [rausch(2400, 900, 0.07, 2.4, 0.8)] },
  erwacht: { laut: 0.14, schichten: [rausch(600, 2600, 0.22, 1.4, 0.7), eck(120, 260, 0.2, 1.4, 0.3)] },
  haustuer: { laut: 0.12, schichten: [eck(70, 130, 0.5, 1, 0.45), rausch(300, 900, 0.4, 1.2, 0.4)] },
  erde: { laut: 0.16, schichten: [rausch(1300, 220, 0.3, 2, 0.9), eck(120, 55, 0.18, 2, 0.4)] },
  dickicht: { laut: 0.14, schichten: [rausch(4200, 900, 0.22, 1.8, 0.8)] },
  ...Object.fromEntries([['pilzkrieger', 1], ['sporenwerfer', 1.1], ['pilzschamane', 1.25], ['pilzmutter', 0.6], ['pilzling', 1.8], ['teilpilz', 0.95], ['teilpilzKlein', 1.5]].map(([n, h]) =>
    [`${n}Tod`, { laut: 0.18, schichten: [rausch(1900 * h, 240 * h, 0.24, 2.2, 0.8), eck(260 * h, 70 * h, 0.2, 2, 0.45)] }])),
  ...Object.fromEntries([['dornenschleuder', 0.9], ['rankenpeitscher', 1], ['wurzler', 0.75], ['bluetenauge', 1.2], ['blattwaechter', 0.85]].map(([n, h]) =>
    [`${n}Tod`, { laut: 0.18, schichten: [rausch(4600 * h, 700 * h, 0.26, 2, 0.85), eck(180 * h, 60 * h, 0.16, 2, 0.35)] }])),
  leuchtmotteTod: { laut: 0.15, schichten: [eck(1500, 260, 0.26, 1.8, 0.4), rausch(6000, 2200, 0.14, 2.2, 0.5)] },
  giftschlangeTod: { laut: 0.17, schichten: [rausch(7200, 2400, 0.34, 1.6, 0.7), eck(420, 90, 0.24, 1.8, 0.35)] },
});
