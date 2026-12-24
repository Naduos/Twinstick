import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Ein Schuss mehr, kurz hinter dem ersten. Alle zusammen machen 50 % mehr Schaden, seltene noch mehr.
gegenstand('doppelschuss', {
  name: 'Doppelschuss', art: 'erweiterung', keywords: ['projektil'],
  dazu: { schuesse: 1 }, mehr: { salvenschaden: 0.5 },
  teile: platine([-2.6, 2.6].map((x) => ({ form: 'kasten', x, b: 3.6, h: 3, ecke: 1, farbe: 'metall', ton: 5 }))),
});
