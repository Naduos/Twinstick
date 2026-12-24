import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

gegenstand('weitschuss', {
  name: 'Weitschuss', art: 'erweiterung', keywords: ['reichweite'],
  mehr: { reichweite: 0.4 },
  teile: platine([
    { form: 'kasten', x: -1.5, b: 7, h: 1.6, farbe: 'gruen', ton: 4 },
    { form: 'vieleck', punkte: [[1, -3.5], [5, 0], [1, 3.5]], farbe: 'gruen', ton: 4 },
  ]),
});
