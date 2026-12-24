import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Wirkt auf Panzerung (leben), Reparatur (heilung) und Schildgenerator (schild).
gegenstand('verstaerkung', {
  name: 'Verstärkung', art: 'erweiterung', keywords: ['leben'],
  mehr: { leben: 0.4, heilung: 0.4, schild: 0.4 },
  teile: platine([
    { form: 'vieleck', punkte: [[-4.4, -4.4], [4.4, -4.4], [4.4, 0.4], [0, 5], [-4.4, 0.4]], farbe: 'gruen', ton: 3 },
    { form: 'kasten', y: -0.8, b: 1.6, h: 6, farbe: 'gruen', ton: 5 },
    { form: 'kasten', y: -1, b: 5.4, h: 1.6, farbe: 'gruen', ton: 5 },
  ]),
});
