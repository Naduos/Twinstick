import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

gegenstand('mehrSchaden', {
  name: 'Mehr Schaden', art: 'erweiterung', keywords: ['schaden'],
  mehr: { schaden: 0.4, feuerkraft: 0.4 },
  teile: platine([
    { form: 'vieleck', punkte: [[-5, -5], [-1.4, -3], [0, -5.6], [1.4, -3], [5, -5], [3, -1.4], [5.6, 0], [3, 1.4], [5, 5], [1.4, 3], [0, 5.6], [-1.4, 3], [-5, 5], [-3, 1.4], [-5.6, 0], [-3, -1.4]], farbe: 'rot', ton: 3 },
    { form: 'kreis', r: 2.6, farbe: 'orange', ton: 4 },
    { form: 'kreis', r: 1.2, farbe: 'orange', ton: 5 },
  ]),
});
