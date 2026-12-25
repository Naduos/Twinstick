// Eigene Geräusche. Alles Große klingt tief und schwer, alles vom Wurm nass.
import { eck, geraeusche, rausch } from '../kern/klaenge.js';

geraeusche({
  'boss3-haut': { laut: 0.24, schichten: [rausch(260, 700, 0.6, 1, 0.8, { a: 0.2 }), eck(62, 38, 0.7, 1.2, 0.6, { a: 0.1 })] },
  'boss3-mutter': { laut: 0.3, schichten: [eck(740, 1180, 0.5, 1, 0.35, { a: 0.05 }), eck(752, 1140, 0.55, 1, 0.35, { a: 0.05 }), rausch(5200, 2600, 0.6, 1.2, 0.5), eck(1240, 520, 0.4, 1.5, 0.3, { t: 0.45 })] },
  'boss3-klinge': { laut: 0.22, schichten: [rausch(6500, 1500, 0.16, 2, 0.9), eck(900, 300, 0.1, 2, 0.3), rausch(5200, 1200, 0.14, 2, 0.6, { t: 0.07 })] },
  'boss3-spucken': { laut: 0.18, schichten: [rausch(700, 2200, 0.12, 1.4, 0.8), eck(240, 90, 0.16, 2, 0.5)] },
  'boss3-klatsch': { laut: 0.13, schichten: [rausch(1500, 260, 0.13, 2, 0.9), eck(260, 80, 0.08, 2, 0.4)] },
  'boss3-erdbeben': { laut: 0.34, schichten: [rausch(60, 260, 1.7, 0.6, 1, { a: 0.7 }), eck(28, 44, 1.7, 0.6, 0.7, { a: 0.5 })] },
  'boss3-grollen': { laut: 0.24, schichten: [rausch(90, 240, 0.8, 0.8, 1, { a: 0.25 }), eck(32, 46, 0.8, 0.8, 0.5, { a: 0.2 })] },
  'boss3-beben': { laut: 0.12, schichten: [rausch(160, 420, 0.6, 0.8, 1, { a: 0.2 })] },
  'boss3-durchbruch': { laut: 0.4, schichten: [rausch(1700, 70, 0.7, 1.8, 1), eck(95, 24, 0.7, 1.6, 0.8), rausch(3200, 500, 0.3, 2, 0.5, { t: 0.12 })] },
  'boss3-bruellt': { laut: 0.34, schichten: [eck(74, 40, 1.1, 1, 0.8, { a: 0.08 }), eck(111, 57, 1, 1, 0.5, { a: 0.1 }), rausch(900, 240, 1.1, 1.1, 0.7, { a: 0.1 })] },
  'boss3-einschlag': { laut: 0.4, schichten: [rausch(1200, 60, 0.6, 2, 1), eck(80, 22, 0.65, 1.8, 0.9)] },
  'boss3-schlag': { laut: 0.34, schichten: [rausch(1000, 90, 0.3, 2.2, 1), eck(100, 30, 0.35, 2, 0.8), rausch(2200, 400, 0.12, 2, 0.5, { t: 0.05 })] },
  'boss3-schwanz': { laut: 0.22, schichten: [rausch(2400, 240, 0.24, 2, 0.9), eck(190, 60, 0.2, 2, 0.5)] },
  'boss3-zunge': { laut: 0.24, schichten: [rausch(500, 2600, 0.22, 1.2, 0.8), eck(120, 420, 0.2, 1.4, 0.5)] },
  'boss3-umwickelt': { laut: 0.28, schichten: [rausch(1800, 300, 0.16, 1.8, 0.9), eck(300, 90, 0.18, 1.8, 0.6), rausch(1200, 260, 0.16, 1.8, 0.7, { t: 0.13 })] },
  'boss3-ziehen': { laut: 0.14, schichten: [eck(80, 130, 0.3, 1.2, 0.5, { a: 0.08 }), rausch(420, 900, 0.3, 1.2, 0.7, { a: 0.1 })] },
  'boss3-zungeLos': { laut: 0.28, schichten: [rausch(3200, 400, 0.22, 1.8, 0.9), eck(520, 130, 0.25, 1.6, 0.5)] },
  'boss3-biss': { laut: 0.42, schichten: [rausch(4200, 300, 0.12, 2, 1), eck(130, 34, 0.35, 2, 0.8), rausch(1500, 120, 0.4, 2, 0.7, { t: 0.08 })] },
  'boss3-schwillt': { laut: 0.18, schichten: [eck(60, 180, 0.7, 0.8, 0.6, { a: 0.2 }), rausch(240, 1100, 0.7, 0.8, 0.6, { a: 0.3 })] },
  'boss3-platzt': { laut: 0.3, schichten: [rausch(1100, 110, 0.22, 2.1, 1), eck(230, 48, 0.22, 2, 0.5), rausch(2600, 500, 0.12, 1.6, 0.5, { t: 0.08 })] },
  wurmparasitTod: { laut: 0.14, schichten: [rausch(2200, 300, 0.12, 2, 0.9), eck(420, 110, 0.1, 2, 0.4)] },
  'boss3-stirbt': { laut: 0.38, schichten: [eck(120, 26, 1.6, 0.9, 0.8), eck(181, 41, 1.5, 0.9, 0.5), rausch(1600, 160, 1.6, 0.9, 0.7)] },
  'boss3-ende': { laut: 0.45, schichten: [rausch(1500, 50, 1.1, 1.8, 1), eck(100, 20, 0.9, 1.6, 0.9), rausch(1500, 260, 0.2, 1.6, 0.6, { t: 0.3 }), rausch(1100, 200, 0.2, 1.6, 0.6, { t: 0.55 })] },
});
