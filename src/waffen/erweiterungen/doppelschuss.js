import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Ein Schuss mehr, kurz hinter dem ersten. Alle zusammen machen 50 % mehr Schaden, seltene noch mehr.
gegenstand('doppelschuss', {
  name: 'Doppelschuss', art: 'erweiterung', keywords: ['projektil'],
  dazu: { schuesse: 1 }, mehr: { salvenschaden: 0.5 },
  teile: platine([-2.6, 2.6].flatMap((y) => [
    { form: 'kasten', x: -2.5, y, b: 5, h: 3.2, farbe: 'gelb', ton: 3 },
    { form: 'vieleck', punkte: [[0, y - 1.7], [2, y - 1.7], [5, y], [2, y + 1.7], [0, y + 1.7]], farbe: 'metall', ton: 5 },
  ])),
});
