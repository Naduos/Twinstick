import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

const pfeil = (m, ton) => [
  { form: 'kasten', x: 2.4 * m, y: 0, b: 2.6, h: 1.8, farbe: 'tuerkis', ton },
  { form: 'vieleck', punkte: [[3.2 * m, -2.8], [5.9 * m, 0], [3.2 * m, 2.8]], farbe: 'tuerkis', ton },
];

// Alles fliegt auch nach hinten, mit so viel vom Schaden. Das macht schiesseFaecher in faecher.js.
gegenstand('spiegeln', {
  name: 'Spiegeln', kurz: 'Feuert alles auch nach hinten',
  art: 'erweiterung', einzigartig: true, keywords: ['projektil'],
  dazu: { spiegeln: 0.6 },
  teile: platine([...pfeil(1, 5), ...pfeil(-1, 3), { form: 'kasten', b: 1.4, h: 9.4, farbe: 'metall', ton: 5 }]),
});
