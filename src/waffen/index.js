import { system } from '../kern/systeme.js';
import './erweiterungen/index.js';
import { maleMuendungsfeuer } from './bild.js';
import { feuereStandardwaffe, neueStandardwaffe, neuesFeuer } from './standardwaffe.js';
import { schalteWaffentestEin } from './waffentest.js';

system({
  name: 'waffen',
  reihenfolge: 20,                    // nach "roboter", damit die Zielrichtung aktuell ist
  neuerSpieler(z, s) {
    s.slots.standardwaffe = neueStandardwaffe(z);
    s.feuer = neuesFeuer();
  },
  schritt(z) {
    for (const s of z.spieler) {
      if (s.tot) s.feuer.rest = 0;
      else feuereStandardwaffe(z, s);
    }
  },
  zeichnen: [{ ebene: 45, male: maleMuendungsfeuer }],
});

if (globalThis.location?.hash === '#waffen') schalteWaffentestEin();
