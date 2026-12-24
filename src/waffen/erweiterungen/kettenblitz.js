import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Vom Getroffenen springt ein Blitz weiter. Sein Schaden steht in treffer.js.
gegenstand('kettenblitz', {
  name: 'Kettenblitz', art: 'erweiterung', keywords: ['projektil'],
  dazu: { blitz: [1, 2, 3, 4] },
  teile: platine([
    { form: 'vieleck', punkte: [[1.6, -5.4], [-3.6, 0.6], [-0.4, 0.6], [-1.8, 5.4], [3.8, -1.2], [0.6, -1.2], [3.4, -5.4]], farbe: 'violett', ton: 3 },
    { form: 'linie', x: 1.8, y: -4.4, x2: -1.6, y2: -0.2, dick: 1.2, farbe: 'violett', ton: 5 },
    { form: 'linie', x: 1.6, y: -0.2, x2: -0.6, y2: 3.4, dick: 1.2, farbe: 'violett', ton: 5 },
  ]),
});
