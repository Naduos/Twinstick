import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Bei wenig Leben, siehe ../tools/leben.js: Schild und Reparatur sind stärker, die Panzerung fängt Schaden ab (notschutz).
gegenstand('notfall', {
  name: 'Notfall', art: 'erweiterung', keywords: ['leben'],
  einzeln: ['panzerung'],             // zwei wären dort zu stark, in Schild und Reparatur dürfen es mehrere sein
  dazu: { notfall: [0.8, 1, 1.2, 1.4], notschutz: [0.25, 0.31, 0.38, 0.44] },
  teile: platine([
    { form: 'vieleck', punkte: [[0, -5.6], [5.8, 4.6], [-5.8, 4.6]], farbe: 'rot', ton: 3 },
    { form: 'vieleck', punkte: [[0, -3.4], [3.9, 3.6], [-3.9, 3.6]], farbe: 'rot', ton: 1 },
    { form: 'kasten', y: 0, b: 1.6, h: 3.6, farbe: 'gelb', ton: 5 },
    { form: 'kasten', y: 2.8, b: 1.6, h: 1.4, farbe: 'gelb', ton: 5 },
  ]),
});
