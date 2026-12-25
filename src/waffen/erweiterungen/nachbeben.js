import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Jedes Nachbeben ist eine eigene Explosion, sie kommen nacheinander. Die Pause dazwischen steht im Kern.
gegenstand('nachbeben', {
  name: 'Nachbeben', art: 'erweiterung', keywords: ['explosion'],
  dazu: { beben: [0.4, 0.5, 0.6, 0.7] },
  teile: platine([
    { form: 'ring', r: 5, dick: 1, farbe: 'feuer', ton: 2 },
    { form: 'linie', x: -4.6, y: -1.6, x2: -1.6, y2: 0.8, dick: 1.3, farbe: 'feuer', ton: 4 },
    { form: 'linie', x: -1.6, y: 0.8, x2: 1, y2: -1.4, dick: 1.3, farbe: 'feuer', ton: 5 },
    { form: 'linie', x: 1, y: -1.4, x2: 4.6, y2: 1.8, dick: 1.3, farbe: 'feuer', ton: 4 },
    { form: 'linie', x: 0.4, y: -1, x2: -0.8, y2: -4.6, dick: 1, farbe: 'feuer', ton: 3 },
  ]),
});
