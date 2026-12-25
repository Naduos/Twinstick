import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Zieht Getroffene nach der Explosion um diesen Anteil des Wegs zur Mitte.
gegenstand('implosion', {
  name: 'Implosion', art: 'erweiterung', keywords: ['explosion'],
  dazu: { implosion: [0.4, 0.5, 0.6, 0.7] },
  teile: platine([
    { form: 'kreis', r: 1.7, farbe: 'violett', ton: 5 },
    ...[[0, -1], [1, 0], [0, 1], [-1, 0]].map(([x, y]) => ({ form: 'vieleck', punkte: [[x * 5.6 - y * 2.2, y * 5.6 + x * 2.2], [x * 2.4, y * 2.4], [x * 5.6 + y * 2.2, y * 5.6 - x * 2.2]], farbe: 'violett', ton: 4 })),
  ]),
});
