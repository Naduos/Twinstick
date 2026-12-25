// Gibt dem Träger und jedem lebenden Mitspieler in der Nähe einen eigenen Schild. Gemalt wird er vom Kern.
import { SICHT_B, TAKT } from '../../kern/werte.js';
import { gegenstand } from '../../kern/gegenstaende.js';
import { gibSchild, lebende } from '../../kern/schaden.js';
import { LEBEN, imNotfall } from './leben.js';
import { bis, schultertool, seit, verbrauche } from './schulter.js';

gegenstand('schildgenerator', {
  name: 'Schildgenerator', art: 'schulter',
  keywords: ['cooldown', 'dauer', 'leben'],
  werte: { schild: 35, dauer: 5, schussrate: 1 / 12, umkreis: SICHT_B / 4, ladungen: 0, nachladen: 0, ...LEBEN },
  besser: { schild: 'mehr' },
  // 1 und 2: die Spule leuchtet, 3: leer und dunkel, 4: fast wieder geladen
  animation(z, s, g) {
    const a = seit(z, g), b = bis(z, g);
    return a < 30 ? 1 + (Math.floor(a / 5) % 2) : b > 60 ? 3 : b > 0 ? 4 : 0;
  },
  teile(nr = 0) {
    const ton = [4, 5, 4, 1, 2][nr], teile = [
      { form: 'kasten', x: 0, y: 0.5, b: 13, h: 5.4, ecke: 1.4, farbe: 'metall', ton: 2 },
      { form: 'kasten', x: -4.8, y: 0.5, b: 1.6, h: 6.4, farbe: 'metall', ton: 3 },
      { form: 'kasten', x: 4.8, y: 0.5, b: 1.6, h: 6.4, farbe: 'metall', ton: 3 },
      { form: 'kreis', y: 0.6, r: 3.6, farbe: 'metall', ton: 1 },
      { form: 'kreis', y: 0.6, r: 2.9, farbe: 'mint', ton, flach: true },
      { form: 'kreis', y: 0.6, r: 1.3, farbe: 'mint', ton: Math.min(5, ton + 1), flach: true },
    ];
    if (nr === 1 || nr === 2) teile.push({ form: 'ring', y: 0.6, r: nr === 1 ? 4.2 : 5.6, dick: 1, farbe: 'mint', ton: 5, flach: true });
    return teile;
  },
});

schultertool('schildgenerator', {
  druecke(z, s, g, w) {
    verbrauche(z, g, w);
    for (const p of lebende(z.spieler)) {
      if ((p.x - s.x) ** 2 + (p.y - s.y) ** 2 > w.umkreis ** 2) continue;
      const leben = w.schild * (p === s ? 1 : 1 + w.teilen) * (imNotfall(p) ? 1 + w.notfall : 1);
      if (p.schild && p.schild.rest > leben) continue;             // ein stärkerer Schild bleibt
      gibSchild(z, p, { leben, dauer: Math.round(w.dauer / TAKT) });
      p.schild.nachladen = Math.round(w.nachladen / TAKT);         // Schritte pro besiegtem Gegner
    }
  },
});

// Nachladen: Jeder besiegte Gegner verlängert die Schilde, egal wer ihn besiegt hat. Wer zählt, steht in reparatur.js.
export function verlaengereSchilde(z, anteil) {
  for (const { schild } of z.spieler) if (schild?.nachladen) schild.bis += Math.round(schild.nachladen * anteil);
}
