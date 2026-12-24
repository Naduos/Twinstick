import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

gegenstand('mehrSchaden', {
  name: 'Mehr Schaden', art: 'erweiterung', keywords: ['schaden'],
  mehr: { schaden: 0.4 },
  teile: platine([
    { form: 'vieleck', punkte: [[0, -5], [1.4, -1.4], [5, 0], [1.4, 1.4], [0, 5], [-1.4, 1.4], [-5, 0], [-1.4, -1.4]], farbe: 'rot', ton: 4 },
    { form: 'kreis', r: 1.3, farbe: 'rot', ton: 5 },
  ]),
});
