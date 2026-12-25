import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Statt zu explodieren bleibt eine Fläche liegen, siehe explosionVon in treffer.js und kern/flaechen.js.
// Sie bringt das Keyword Dauer mit, damit passen auch Langzeit und Nachladen.
gegenstand('kernschmelze', {
  name: 'Kernschmelze', kurz: 'Aus Explosionen werden Flächen',
  art: 'erweiterung', einzigartig: true, keywords: ['explosion'], gibt: ['dauer'],
  dazu: { schmelze: 1 },
  teile: platine([
    { form: 'kreis', r: 5.2, farbe: 'tuerkis', ton: 1 },
    { form: 'ring', r: 5.2, dick: 1.2, farbe: 'tuerkis', ton: 4 },
    ...[[-2, -1.6], [1.8, -2], [0, 0.6], [-2.2, 2.4], [2.4, 2]].map(([x, y], i) => ({ form: 'kasten', x, y, b: 1.6, h: 1.6, farbe: i === 2 ? 'metall' : 'tuerkis', ton: 5 })),
  ]),
});
