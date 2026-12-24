import { system } from '../../kern/systeme.js';
import { maleMenues } from './bild.js';
import { rechneMenues } from './logik.js';

system({
  name: 'menues',
  reihenfolge: 210,
  start(z) { z.menue = null; },
  // Online ist Roboter 1 schon beim Warten ausgebrochen, und nach einem Run sind beide schon draußen.
  neuerSpieler(z, s) {
    if (z.phase !== 'start' || !z.online) return;
    if (s.platz === 0 || z.online.beideDraussen) s.dabeiSeit = -1e6;
    if (s.platz === 1) z.online.beideDraussen = true;
  },
  schritt(z) { z.menue = null; },                    // läuft das Spiel, ist kein Menü offen
  menue: rechneMenues,
  pause: rechneMenues,
  zeichnen: [{ ebene: 95, fest: true, male: maleMenues }],
});
