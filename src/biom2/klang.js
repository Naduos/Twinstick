import { eck, geraeusche, rausch } from '../kern/klaenge.js';

export const meldeGeraeuscheAn = () => geraeusche({
  sporenwolke: { laut: 0.12, schichten: [rausch(900, 300, 0.7, 1.6, 0.7), eck(130, 60, 0.18, 2, 0.25)] },
  schnapperZielt: { laut: 0.12, schichten: [eck(90, 210, 0.4, 1, 0.4), rausch(500, 1400, 0.35, 1, 0.3)] },
  schnapperBeisst: { laut: 0.24, schichten: [rausch(3200, 500, 0.09, 2.4, 0.9), eck(240, 60, 0.12, 2.2, 0.6)] },
});
