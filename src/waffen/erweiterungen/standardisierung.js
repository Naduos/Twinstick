import { gegenstand } from '../../kern/gegenstaende.js';
import { platine } from './platine.js';

// Ein Pfeil im Kreis: läuft von selbst immer weiter
const bogen = Array.from({ length: 9 }, (_, i) => {
  const w = -0.9 + i * 0.6;
  return { form: 'kasten', x: Math.cos(w) * 3.8, y: Math.sin(w) * 3.8, b: 1.7, h: 1.7, farbe: 'tuerkis', ton: 5 };
});

// Das Tool löst von selbst aus, sobald es bereit ist, siehe rechneSchultern in tools/schulter.js.
// 50 % mehr Benutzungen pro Sekunde heißt ein Drittel weniger Ladezeit.
gegenstand('standardisierung', {
  name: 'Standardisierung', kurz: 'Löst beim Zielen von selbst aus',
  art: 'erweiterung', einzigartig: true, keywords: ['cooldown', 'schaden'], alleKeywords: true, nurFuer: ['schulter'],
  mehr: { schussrate: 0.5 },
  teile: platine([...bogen, { form: 'vieleck', punkte: [[0.6, -6], [5.4, -3.6], [1, -1]], farbe: 'tuerkis', ton: 5 }, { form: 'kreis', r: 1.3, farbe: 'metall', ton: 5 }]),
});

export const loestSelbstAus = (g) => g.erweiterungen.some((e) => e.sorte === 'standardisierung');
