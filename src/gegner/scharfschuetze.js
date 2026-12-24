// Scharfschütze: lange sichtbare Ziellinie, dann ein sehr schneller, starker Schuss.
import { fernkaempfer } from './fernkampf.js';

fernkaempfer({
  name: 'scharfschuetze',
  weite: 560, zuNah: 340,
  zielen: 90, fest: 18, pause: 110,
  tempo: 1500, wucht: 2, dicke: 7,                   // doppelter Schaden
  linie: true,
  waffe: (r) => [
    { form: 'kasten', x: r * 1.2, y: 0, b: r * 1.7, h: r * 0.24, farbe: 'metall', ton: 4 },
    { form: 'kasten', x: r * 1.95, y: 0, b: r * 0.3, h: r * 0.42, farbe: 'metall', ton: 2 },
  ],
});
