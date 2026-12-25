import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Jeder besiegte Gegner verlängert die laufende Wirkung um so viele Sekunden, bisher Schild, Flammenwerfer und
// die Flächen von Kernschmelze. Beim Zeitstopp verkürzt er die Ladezeit.
gegenstand('nachladen', {
  name: 'Nachladen', art: 'erweiterung', keywords: ['dauer'],
  dazu: { nachladen: [1, 1.25, 1.5, 1.75] },
  teile: platine([
    { form: 'ring', r: 4.6, dick: 1.4, farbe: 'mint', ton: 3 },
    { form: 'kasten', x: 4, y: -3.4, b: 4, h: 3.6, farbe: 'metall', ton: 1 },
    { form: 'vieleck', punkte: [[1, -6], [5.4, -3.6], [1, -1.4]], farbe: 'mint', ton: 5 },
    { form: 'kasten', x: 0, y: 0.6, b: 1.4, h: 4, farbe: 'gelb', ton: 5 },
    { form: 'kasten', x: 1, y: 2, b: 3, h: 1.4, farbe: 'gelb', ton: 5 },
  ]),
});
