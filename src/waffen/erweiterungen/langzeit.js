import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Wirkt auf alles, was eine Weile anhält, bisher auf Schildgenerator, Flammenwerfer, Zeitstopp und die Flächen von Kernschmelze.
gegenstand('langzeit', {
  name: 'Langzeit', art: 'erweiterung', keywords: ['dauer'],
  mehr: { dauer: 0.4, schmelzdauer: 0.4 },
  teile: platine([
    { form: 'vieleck', punkte: [[-3.4, -4], [3.4, -4], [0.6, 0], [3.4, 4], [-3.4, 4], [-0.6, 0]], farbe: 'mint', ton: 2 },
    { form: 'vieleck', punkte: [[-1.8, -2.4], [1.8, -2.4], [0, 0]], farbe: 'mint', ton: 5 },
    { form: 'vieleck', punkte: [[0, 1.4], [2.6, 4], [-2.6, 4]], farbe: 'mint', ton: 5 },
    { form: 'kasten', y: -4.8, b: 8.6, h: 1.5, farbe: 'gelb', ton: 4 },
    { form: 'kasten', y: 4.8, b: 8.6, h: 1.5, farbe: 'gelb', ton: 4 },
  ]),
});
