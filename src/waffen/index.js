import { system } from '../kern/systeme.js';
import { maleMuendungsfeuer } from './bild.js';
import { feuereStandardwaffe, neueStandardwaffe } from './standardwaffe.js';

system({
  name: 'waffen',
  reihenfolge: 20,                    // nach "roboter", damit die Zielrichtung aktuell ist
  neuerSpieler(z, s) {
    s.standardwaffe = neueStandardwaffe();
  },
  schritt(z) {
    for (const s of z.spieler) if (!s.tot) feuereStandardwaffe(z, s);
  },
  zeichnen: [{ ebene: 45, male: maleMuendungsfeuer }],
});
