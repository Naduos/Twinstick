import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Kleine Bomben fliegen beim Knall rundum. Ihr Schaden steht in treffer.js.
gegenstand('streubombe', {
  name: 'Streubombe', art: 'erweiterung', keywords: ['explosion'],
  dazu: { bomben: [3, 4, 5, 6] },
  teile: platine([
    { form: 'kreis', r: 2.5, farbe: 'metall', ton: 4 },
    { form: 'kreis', r: 1.1, farbe: 'rot', ton: 5 },
    ...[[0, -4.6], [4.4, -1.4], [2.8, 3.8], [-2.8, 3.8], [-4.4, -1.4]].map(([x, y]) => ({ form: 'kreis', x, y, r: 1.4, farbe: 'rot', ton: 4 })),
  ]),
});
