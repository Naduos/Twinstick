import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Das Feuer macht in 3 Sekunden zusammen diesen Anteil vom Schaden des Treffers. Jeder Treffer legt einen eigenen Stapel auf.
gegenstand('brennen', {
  name: 'Brennen', art: 'erweiterung', keywords: ['schaden'],
  dazu: { brennen: [0.6, 0.75, 0.9, 1.05] },
  teile: platine([
    { form: 'vieleck', punkte: [[-3, 4.6], [-4, 0.6], [-1.6, -1.4], [-0.6, -5], [3, -0.8], [3.8, 2], [3, 4.6]], farbe: 'feuer', ton: 2 },
    { form: 'vieleck', punkte: [[-1.8, 4.6], [-1.8, 2], [0.2, -1], [2, 2], [1.8, 4.6]], farbe: 'feuer', ton: 4 },
  ]),
});
