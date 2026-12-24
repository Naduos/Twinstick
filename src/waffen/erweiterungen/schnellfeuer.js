import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

gegenstand('schnellfeuer', {
  name: 'Schnellfeuer', art: 'erweiterung', keywords: ['cooldown'],
  mehr: { schussrate: 0.4 },
  teile: platine([-4, 0].map((x) => ({ form: 'vieleck', punkte: [[x, -4], [x + 4, 0], [x, 4]], farbe: 'gelb', ton: 4 }))),
});
