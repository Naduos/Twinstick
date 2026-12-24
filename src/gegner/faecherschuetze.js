// Fächer: fünf Geschosse gleichzeitig, verteilt auf etwa 60 Grad.
import { fernkaempfer } from './fernkampf.js';

fernkaempfer({
  name: 'faecherschuetze',
  weite: 320, zuNah: 190,
  zielen: 40, fest: 8, pause: 95,
  faecher: [-0.58, -0.27, 0, 0.27, 0.58],            // 0.27 sind etwa 15 Grad, 0.58 etwa 30 Grad
  tempo: 420,
  waffe: (r) => [{ form: 'vieleck', punkte: [[r * 0.3, -r * 0.3], [r * 1.35, -r * 0.85], [r * 1.35, r * 0.85], [r * 0.3, r * 0.3]], farbe: 'metall', ton: 3 }],
});
