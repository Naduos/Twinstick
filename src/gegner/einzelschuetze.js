// Einzelschuss: zielt kurz, dann ein gerader Schuss.
import { fernkaempfer } from './fernkampf.js';

fernkaempfer({
  name: 'einzelschuetze',
  weite: 400, zuNah: 240,
  zielen: 30, fest: 8, pause: 60,
  tempo: 520,
  waffe: (r) => [{ form: 'kasten', x: r * 0.95, y: 0, b: r * 1.1, h: r * 0.4, farbe: 'metall', ton: 3 }],
});
