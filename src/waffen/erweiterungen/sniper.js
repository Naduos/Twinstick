import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

const SCHADEN = [3, 4, 5, 6];         // so viel kommt dazu, häufig also 4-facher Schaden, legendär 7-facher

// Viel mehr Schaden, dafür 70 % weniger Schüsse. Die Bremse gilt zuletzt, Schnellfeuer hebt sie also nicht auf.
// Er zielt auch mit: häufig wie ein häufiger Zielsucher, danach nur minimal stärker.
gegenstand('sniper', {
  name: 'Sniper', art: 'erweiterung', keywords: ['projektil'],
  einzeln: true,
  dazu: { verfolgen: [2, 2.1, 2.2, 2.3] },
  mal: { schussrate: 0.3 },
  zusammen: ([stufe]) => ({ schaden: SCHADEN[stufe], feuerkraft: SCHADEN[stufe] }),
  // Eine lange Patrone, schräg
  teile: platine([
    { form: 'linie', x: -4, y: 4, x2: 0.6, y2: -0.6, dick: 3.6, farbe: 'gelb', ton: 3 },
    { form: 'linie', x: -3.4, y: 2.6, x2: 0, y2: -0.8, dick: 1, farbe: 'gelb', ton: 5 },
    { form: 'vieleck', punkte: [[-0.6, -1.8], [5, -5], [1.8, 0.6]], farbe: 'rot', ton: 4 },
    { form: 'linie', x: -5, y: 2.6, x2: -2.6, y2: 5, dick: 1.2, farbe: 'metall', ton: 5 },
  ]),
});
