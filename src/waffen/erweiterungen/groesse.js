import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Wirkt auf alles mit Fläche. Neue Waffen brauchen dafür das Keyword flaeche, ihr Wert kommt hier dazu.
// Der Name steht groß da, weil die Pixelschrift aus ß zwei Zeichen macht und sich dann in der Breite verrechnet.
gegenstand('groesse', {
  name: 'GRÖSSE', art: 'erweiterung', keywords: ['flaeche'],
  mehr: { explosionsradius: 0.3, knallradius: 0.3, strahlbreite: 0.3, wellenradius: 0.3, flammenweite: 0.3 },
  teile: platine([
    { form: 'kreis', r: 2, farbe: 'gruen', ton: 5 },
    { form: 'ring', r: 3.2, dick: 1, farbe: 'gruen', ton: 3 },
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ form: 'vieleck', punkte: [[a * 5.6, b * 5.6], [a * 2.4, b * 5.6], [a * 5.6, b * 2.4]], farbe: 'gruen', ton: 4 })),
  ]),
});
