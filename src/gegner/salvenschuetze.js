// Salve: drei Schüsse schnell hintereinander.
import { fernkaempfer } from './fernkampf.js';

fernkaempfer({
  name: 'salvenschuetze',
  weite: 380, zuNah: 230,
  zielen: 35, fest: 8, pause: 90,
  schuesse: 3, takt: 8,
  tempo: 520,
  waffe: (r) => [-0.42, 0, 0.42].map((y) => ({ form: 'kasten', x: r * 0.85, y: r * y, b: r * 0.9, h: r * 0.26, farbe: 'metall', ton: 3 })),
});
