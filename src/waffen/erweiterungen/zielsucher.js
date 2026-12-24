import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

gegenstand('zielsucher', {
  name: 'Zielsucher', art: 'erweiterung', keywords: ['projektil'],
  dazu: { verfolgen: [2, 2.5, 3, 3.5] },
  teile: platine([
    { form: 'ring', r: 3.4, dick: 1.3, farbe: 'mint', ton: 4 },
    ...[[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b]) => ({ form: 'kasten', x: a * 4.4, y: b * 4.4, b: a ? 2.4 : 1.2, h: b ? 2.4 : 1.2, farbe: 'mint', ton: 4 })),
    { form: 'kreis', r: 1, farbe: 'mint', ton: 5 },
  ]),
});
