import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

const SCHWAECHER = [0.1, 0.15, 0.2, 0.25];

// Zwei Schüsse mehr pro Stufe, als Fächer, dafür ist jeder schwächer. Bei mehreren zählt der Abzug des seltensten.
// Wie breit der Fächer ist, steht in faecher.js.
gegenstand('streuschuss', {
  name: 'Streuschuss', art: 'erweiterung', keywords: ['projektil'],
  dazu: { faecher: [2, 4, 6, 8] },
  zusammen: (stufen) => ({ schaden: -SCHWAECHER[Math.max(...stufen)] }),
  teile: platine([
    ...[[3.6, -4], [4.2, 0], [3.6, 4]].flatMap(([x, y]) => [
      { form: 'linie', x: -4.4, y: 0, x2: x, y2: y, dick: 1, farbe: 'orange', ton: 3 },
      { form: 'kreis', x, y, r: 1.2, farbe: 'orange', ton: 5 },
    ]),
    { form: 'kasten', x: -4.2, b: 2.6, h: 3.4, farbe: 'metall', ton: 4 },
  ]),
});
