import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

gegenstand('durchschlag', {
  name: 'Durchschlag', art: 'erweiterung', keywords: ['projektil'],
  dazu: { durchschlag: [1, 2, 3, 4] },
  teile: platine([
    { form: 'kasten', x: 0, y: -3.4, b: 2, h: 3.2, farbe: 'metall', ton: 3 },
    { form: 'kasten', x: 0, y: 3.4, b: 2, h: 3.2, farbe: 'metall', ton: 3 },
    { form: 'kasten', x: -1.5, b: 7, h: 1.6, farbe: 'violett', ton: 4 },
    { form: 'vieleck', punkte: [[1.5, -2.6], [5.4, 0], [1.5, 2.6]], farbe: 'violett', ton: 5 },
  ]),
});
