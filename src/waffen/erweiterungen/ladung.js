import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Schulter-Tools speichern weitere Ladungen, die Standardwaffe spart in Feuerpausen Schüsse an (vorrat).
gegenstand('ladung', {
  name: 'Ladung', art: 'erweiterung', keywords: ['cooldown'],
  dazu: { ladungen: [1, 2, 3, 4], vorrat: [2, 4, 6, 8] },
  teile: platine([
    { form: 'kasten', x: -0.6, b: 9, h: 6.4, farbe: 'metall', ton: 4 },
    { form: 'kasten', x: 4.8, b: 1.6, h: 3, farbe: 'metall', ton: 5 },
    { form: 'kasten', x: -0.6, b: 7, h: 4.4, farbe: 'kette', ton: 0 },
    ...[-3, -0.6, 1.8].map((x) => ({ form: 'kasten', x, b: 1.6, h: 3.4, farbe: 'gelb', ton: 5 })),
  ]),
});
