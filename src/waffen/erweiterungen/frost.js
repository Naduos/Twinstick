import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Getroffene Gegner fahren 2 Sekunden lang langsamer. Bosse nicht, und Geschosse bleiben gleich schnell.
gegenstand('frost', {
  name: 'Frost', art: 'erweiterung', keywords: ['projektil'],
  dazu: { frost: [0.2, 0.25, 0.3, 0.35] },
  teile: platine([
    ...[[0, 5], [4.33, 2.5], [4.33, -2.5]].map(([x, y]) => ({ form: 'linie', x: -x, y: -y, x2: x, y2: y, dick: 1.1, farbe: 'blau', ton: 4 })),
    ...[[0, 3.6], [3.1, 1.8], [3.1, -1.8], [0, -3.6], [-3.1, -1.8], [-3.1, 1.8]].map(([x, y]) => ({ form: 'kreis', x, y, r: 0.9, farbe: 'blau', ton: 5 })),
    { form: 'kreis', r: 1.4, farbe: 'blau', ton: 5 },
  ]),
});
