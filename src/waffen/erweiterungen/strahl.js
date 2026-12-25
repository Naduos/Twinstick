import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Weniger Schaden und Fläche, von häufig bis legendär. Jeder weitere Strahl macht ihn stärker und breiter.
const WENIGER = [-0.3, -0.22, -0.13, -0.05];
const JEDER_WEITERE = 0.3;

// Aus jedem Schuss wird ein Strahl, siehe ../faecher.js. Bei mehreren zählt der Abzug des seltensten.
gegenstand('strahl', {
  name: 'Strahl', art: 'erweiterung', keywords: ['projektil'],
  gibt: ['flaeche'],
  dazu: { strahl: 1 },
  zusammen(stufen) {
    const weniger = WENIGER[Math.max(...stufen)], mehr = weniger + (stufen.length - 1) * JEDER_WEITERE;
    return { schaden: mehr, feuerkraft: Math.max(0, mehr), strahlbreite: mehr, explosionsradius: weniger, knallradius: weniger };
  },
  teile: platine([
    { form: 'kasten', x: -4.2, b: 2.6, h: 5, farbe: 'metall', ton: 4 },
    { form: 'kasten', x: 1.4, b: 8.6, h: 4.4, farbe: 'mint', ton: 2 },
    { form: 'kasten', x: 1.4, b: 8.6, h: 2.8, farbe: 'mint', ton: 4 },
    { form: 'kasten', x: 1.4, b: 8.6, h: 1, farbe: 'mint', ton: 5 },
  ]),
});
