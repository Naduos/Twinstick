import { eck, geraeusche, rausch } from '../kern/klaenge.js';

export const meldeGeraeuscheAn = () => geraeusche({
  verpilzterErwacht: { laut: 0.26, schichten: [eck(40, 120, 1.2, 1, 0.5), rausch(300, 1500, 1.1, 1, 0.3), eck(620, 640, 0.08, 1, 0.25, { t: 0.2 }), eck(620, 640, 0.08, 1, 0.25, { t: 0.45 })] },
  verpilzterRakete: { laut: 0.22, schichten: [rausch(1200, 4200, 0.35, 1.4, 0.8), eck(140, 320, 0.25, 1.6, 0.4)] },
  verpilzterMotor: { laut: 0.24, schichten: [eck(45, 130, 0.9, 0.8, 0.6), rausch(400, 900, 0.9, 0.9, 0.3)] },
  verpilzterRamm: { laut: 0.28, schichten: [rausch(2600, 500, 0.5, 1.4, 0.8), eck(130, 60, 0.5, 1.2, 0.5)] },
  verpilzterAufprall: { laut: 0.32, schichten: [rausch(1400, 160, 0.4, 2.2, 0.9), eck(90, 34, 0.45, 2, 0.7)] },
  verpilzterMine: { laut: 0.12, schichten: [eck(520, 380, 0.06, 2, 0.5), rausch(2600, 1200, 0.06, 2, 0.5)] },
  verpilzterRisse: { laut: 0.3, schichten: [rausch(3800, 900, 0.7, 1.2, 0.6), eck(70, 180, 1.3, 0.8, 0.6)] },
  verpilzterPlatzt: { laut: 0.4, schichten: [rausch(2400, 90, 1.1, 2, 1), eck(110, 26, 0.9, 1.8, 0.8)] },
  verpilzterHolt: { laut: 0.18, schichten: [eck(60, 150, 0.6, 0.8, 0.6), rausch(300, 1100, 0.6, 0.9, 0.3)] },
  verpilzterHieb: { laut: 0.32, schichten: [rausch(1900, 200, 0.3, 2.2, 0.9), eck(120, 38, 0.35, 2, 0.7)] },
  verpilzterFaeden: { laut: 0.14, schichten: [rausch(700, 2600, 0.7, 0.9, 0.7)] },
  verpilzterStacheln: { laut: 0.2, schichten: [rausch(5200, 1400, 0.16, 2.4, 0.9), eck(380, 120, 0.12, 2, 0.4)] },
  verpilzterSpuckt: { laut: 0.2, schichten: [eck(210, 70, 0.22, 1.8, 0.7), rausch(900, 400, 0.25, 1.8, 0.5)] },
  verpilzterGift: { laut: 0.14, schichten: [rausch(1100, 260, 0.6, 1.6, 0.8)] },
  verpilzterKeim: { laut: 0.1, schichten: [rausch(320, 700, 0.8, 0.8, 0.8)] },
  verpilzterHuepf: { laut: 0.1, schichten: [eck(220, 460, 0.12, 1.6, 0.5)] },
  verpilzterBotTod: { laut: 0.18, schichten: [rausch(4200, 500, 0.25, 2.2, 0.8), eck(260, 60, 0.18, 2, 0.4)] },
  verpilzterPilzlingTod: { laut: 0.16, schichten: [rausch(1500, 260, 0.22, 2.2, 0.9), eck(300, 90, 0.12, 2, 0.4)] },
  verpilzterStirbt: { laut: 0.3, schichten: [eck(60, 240, 2, 0.6, 0.6), rausch(300, 2600, 2, 0.6, 0.5)] },
  verpilzterEnde: { laut: 0.42, schichten: [rausch(2800, 70, 1.6, 1.8, 1), eck(120, 24, 1.3, 1.6, 0.8)] },
});
