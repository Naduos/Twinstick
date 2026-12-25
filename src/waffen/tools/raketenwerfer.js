// Eine starke Rakete, die geradeaus in Zielrichtung fliegt.
import { FARBEN } from '../../kern/werte.js';
import { gegenstand } from '../../kern/gegenstaende.js';
import { schiesseFaecher } from '../faecher.js';
import { PROJEKTIL, SCHADEN } from '../treffer.js';
import { bis, feuere, geradeaus, knallWerte, schultertool, seit } from './schulter.js';

gegenstand('raketenwerfer', {
  name: 'Raketenwerfer', art: 'schulter',
  keywords: ['projektil', 'schaden', 'cooldown', 'explosion', 'flaeche'],
  werte: {
    schaden: 60, schussrate: 1 / 4, tempo: 640, explosionsradius: 104,
    ...SCHADEN, ...PROJEKTIL, ladungen: 0, strahlbreite: 15,
  },
  besser: { schaden: 'mehr' },
  // 1 und 2: Rückstoß, 3: Rohr leer, 4: neue Rakete schiebt sich vor
  animation(z, s, g) {
    const a = seit(z, g), b = bis(z, g);
    return a < 3 ? 1 : a < 7 ? 2 : b > 16 ? 3 : b > 0 ? 4 : 0;
  },
  teile(nr = 0) {
    const zurueck = [0, -2, -1, 0, 0][nr], spitze = [9, null, null, null, 7][nr], teile = [];
    if (spitze !== null) {
      teile.push(
        { form: 'vieleck', punkte: [[spitze - 4, -1.6], [spitze - 1.5, -1.6], [spitze + 0.6, 0.5], [spitze - 1.5, 2.6], [spitze - 4, 2.6]], farbe: 'rot', ton: 3 },
        { form: 'kasten', x: spitze - 4, y: 0.5, b: 1.2, h: 4.2, farbe: 'metall', ton: 5, flach: true },
      );
    }
    teile.push(
      { form: 'kasten', x: -0.5 + zurueck, y: 0.5, b: 12, h: 6, ecke: 1, farbe: 'oliv', ton: 3, rost: 0.2 },
      { form: 'kasten', x: 5 + zurueck, y: 0.5, b: 1.6, h: 7, farbe: 'metall', ton: 3 },
      { form: 'kasten', x: -5.6 + zurueck, y: 0.5, b: 2, h: 5, farbe: 'metall', ton: 1 },
      { form: 'kasten', x: -1 + zurueck, y: 2, b: 5, h: 1, farbe: 'gelb', ton: 3, flach: true },
    );
    if (nr === 1) {
      teile.push(
        { form: 'kasten', x: 5, y: 0.5, b: 2.4, h: 4, farbe: 'feuer', ton: 5, flach: true },
        { form: 'vieleck', punkte: [[-8, -2], [-11.5, 0.5], [-8, 3]], farbe: 'feuer', ton: 4, flach: true },
      );
    } else if (spitze === null) teile.push({ form: 'kasten', x: 5.2 + zurueck, y: 0.5, b: 1.4, h: 3.6, farbe: 'kette', ton: 0, flach: true });
    return teile;
  },
});

schultertool('raketenwerfer', {
  druecke: feuere,
  schuss(z, s, w, slot) {
    schiesseFaecher(z, w, {
      ...geradeaus(s, slot), ...knallWerte(w), radius: 7,
      team: 'spieler', farbe: FARBEN[s.platz], von: s.id, aussehen: 'rakete',
    }, { um: s });
  },
});
