// Hält die Zeit an: Alles steht, auch Bosse, nur die Spieler nicht. Was die Zeit anhält, macht der Kern in kern/zeitstopp.js.
// Der Cooldown beginnt von selbst erst danach, denn z.schritt steht solange, und dieses Tool lädt im Stopp nicht weiter.
//   g.zaehltBis   Nachladen: Wer bis dahin besiegt wird, verkürzt die Ladezeit
//   g.gespart     so viele Schritte sind schon gespart
import { TAKT } from '../../kern/werte.js';
import { gegenstand, werteVon } from '../../kern/gegenstaende.js';
import { ladeSchneller } from '../../kern/ladungen.js';
import { haltZeitAn, zeitSteht } from '../../kern/zeitstopp.js';
import { SCHULTERN, bis, schultertool, verbrauche } from './schulter.js';

const DANACH = 180;                   // Schritte normale Zeit bis zum nächsten Stopp, auch mit Ladung. So lange zählt Nachladen
const HOECHSTENS = 0.5;               // mehr als die halbe Ladezeit spart Nachladen nie
const ZEIGER = 6;                     // so viele Stellungen hat der Zeiger beim Laden

gegenstand('zeitstopp', {
  name: 'Zeitstopp', kurz: 'Hält alles an, nur euch nicht',
  art: 'schulter', einzigartig: true,
  keywords: ['cooldown', 'dauer'],
  werte: { dauer: 3, schussrate: 1 / 25, ladungen: 0, nachladen: 0 },
  // 0: bereit, sonst läuft der Zeiger einmal herum
  animation(z, s, g) {
    const rest = bis(z, g);
    return rest <= 0 ? 0 : 1 + Math.min(ZEIGER - 1, Math.floor((1 - rest / (g.bereitAb - g.benutztAm)) * ZEIGER));
  },
  teile(nr = 0) {
    const w = (Math.max(0, nr - 1) / ZEIGER) * 2 * Math.PI - Math.PI / 2, farbe = 'tuerkis';
    return [
      { form: 'kasten', x: 0, y: 0.6, b: 13, h: 4, ecke: 1, farbe, ton: 1 },
      { form: 'kreis', y: 0.6, r: 5.2, farbe, ton: 2 },
      { form: 'kreis', y: 0.6, r: 3.8, farbe, ton: nr ? 1 : 4, flach: true },
      { form: 'linie', x: 0, y: 0.6, x2: Math.cos(w) * 3.2, y2: 0.6 + Math.sin(w) * 3.2, dick: 1.2, farbe, ton: nr ? 4 : 0, flach: true },
      { form: 'linie', x: 0, y: 0.6, x2: 2.2, y2: 1.2, dick: 1.2, farbe, ton: nr ? 3 : 1, flach: true },
    ];
  },
});

schultertool('zeitstopp', {
  druecke(z, s, g, w) {
    if (zeitSteht(z)) return;
    g.gespart = 0;
    g.zaehltBis = g.gesperrtBis = z.schritt + DANACH;
    verbrauche(z, g, w);
    haltZeitAn(z, s, Math.round(w.dauer / TAKT));
  },
});

// Wer zählt, steht in reparatur.js.
export function verkuerzeZeitstopp(z, anteil) {
  for (const s of z.spieler) {
    for (const slot of SCHULTERN) {
      const g = s.slots[slot];
      if (g?.sorte !== 'zeitstopp' || zeitSteht(z) || !(z.schritt <= g.zaehltBis)) continue;
      const dazu = Math.min(g.ladezeit * HOECHSTENS - g.gespart, Math.round((werteVon(g).nachladen * anteil) / TAKT));
      if (dazu <= 0) continue;
      g.gespart += dazu;
      ladeSchneller(z, g, dazu);
    }
  }
}
