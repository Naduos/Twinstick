import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Jeder Aufprall löst eine Explosion mit diesem Anteil vom Schaden aus. Raketen und Granaten knallen damit zweimal zugleich.
gegenstand('explosiv', {
  name: 'Explosiv', art: 'erweiterung', keywords: ['projektil'],
  gibt: ['explosion', 'flaeche'],
  dazu: { knall: [0.25, 0.31, 0.38, 0.44] },
  teile: platine([
    { form: 'kasten', x: -4, b: 4, h: 3, farbe: 'metall', ton: 4 },
    { form: 'vieleck', punkte: [[1.6, -5.4], [2.8, -2.2], [6, -3.4], [4.4, 0], [6, 3.4], [2.8, 2.2], [1.6, 5.4], [0.4, 2.2], [-2.8, 3.4], [-1.2, 0], [-2.8, -3.4], [0.4, -2.2]], farbe: 'rot', ton: 4 },
    { form: 'kreis', x: 1.6, r: 2.2, farbe: 'feuer', ton: 4 },
    { form: 'kreis', x: 1.6, r: 1, farbe: 'feuer', ton: 5 },
  ]),
});
