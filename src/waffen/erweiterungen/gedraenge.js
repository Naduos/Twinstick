import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Mehr Schaden und Feuer für jeden weiteren Gegner, den dieselbe Fläche trifft. Mehrere addieren sich, ohne Grenze.
gegenstand('gedraenge', {
  name: 'Gedränge', art: 'erweiterung', keywords: ['flaeche'],
  dazu: { gedraenge: [0.15, 0.19, 0.23, 0.26] },
  teile: platine([
    ...[[-3, -2.8], [3, -2.8], [-3, 3], [3, 3]].map(([x, y]) => ({ form: 'kreis', x, y, r: 2, farbe: 'rot', ton: 3 })),
    ...[[-3, -2.8], [3, -2.8], [-3, 3], [3, 3]].map(([x, y]) => ({ form: 'kasten', x, y, b: 1.6, h: 1.6, farbe: 'rot', ton: 5 })),
    { form: 'kasten', b: 6, h: 1.4, farbe: 'gelb', ton: 5 },
    { form: 'kasten', b: 1.4, h: 6, farbe: 'gelb', ton: 5 },
  ]),
});
