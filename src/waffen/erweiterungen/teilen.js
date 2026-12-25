import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Der Mitspieler bekommt diesen Anteil dazu, der Träger behält alles.
gegenstand('teilen', {
  name: 'Teilen', art: 'erweiterung', keywords: ['leben'],
  nurZuZweit: true,
  dazu: { teilen: [0.15, 0.25, 0.35, 0.45] },
  teile: platine([
    { form: 'linie', x: -3, y: 0, x2: 3, y2: 0, dick: 1.4, farbe: 'gruen', ton: 5 },
    { form: 'kreis', x: -3.6, r: 2.3, farbe: 'blau', ton: 4 },
    { form: 'kreis', x: 3.6, r: 2.3, farbe: 'orange', ton: 4 },
    { form: 'kasten', y: -3.8, b: 3.6, h: 1.2, farbe: 'gruen', ton: 5 },
    { form: 'kasten', y: -3.8, b: 1.2, h: 3.6, farbe: 'gruen', ton: 5 },
  ]),
});
