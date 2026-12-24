import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Beim Treffer fliegen Splitter weiter, bei Explosionen rundum. Ihr Schaden steht in treffer.js.
gegenstand('splitter', {
  name: 'Splitter', art: 'erweiterung', keywords: ['projektil'],
  dazu: { splitter: [2, 3, 4, 5] },
  teile: platine([
    { form: 'vieleck', punkte: [[-5, -2.4], [-1, -1.6], [-2, 0.4], [-0.6, 2], [-5, 2.4]], farbe: 'metall', ton: 3 },
    { form: 'vieleck', punkte: [[0.6, -2.4], [4.8, -5], [3, -1.6]], farbe: 'metall', ton: 5 },
    { form: 'vieleck', punkte: [[1.4, -0.8], [5.6, 0], [1.4, 1]], farbe: 'metall', ton: 4 },
    { form: 'vieleck', punkte: [[0.6, 2.4], [3, 1.8], [4.8, 5]], farbe: 'metall', ton: 5 },
  ]),
});
