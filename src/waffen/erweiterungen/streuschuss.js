import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Zwei Schüsse mehr pro Stufe, als Fächer. Wie breit er ist, steht in faecher.js.
gegenstand('streuschuss', {
  name: 'Streuschuss', art: 'erweiterung', keywords: ['projektil'],
  dazu: { faecher: [2, 4, 6, 8] },
  teile: platine([
    ...[[4.2, -4.4], [5.2, 0], [4.2, 4.4]].flatMap(([x, y]) => [
      { form: 'linie', x: -4.4, y: 0, x2: x, y2: y, dick: 1, farbe: 'orange', ton: 3 },
      { form: 'kreis', x, y, r: 1.4, farbe: 'orange', ton: 5 },
    ]),
    { form: 'kasten', x: -4.2, b: 2.6, h: 3.4, farbe: 'metall', ton: 4 },
  ]),
});
