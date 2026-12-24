import { system } from '../../kern/systeme.js';
import { maleMenues } from './bild.js';
import { rechneMenues } from './logik.js';

system({
  name: 'menues',
  reihenfolge: 210,
  start(z) { z.menue = null; },
  schritt(z) { z.menue = null; },                    // läuft das Spiel, ist kein Menü offen
  menue: rechneMenues,
  pause: rechneMenues,
  zeichnen: [{ ebene: 95, fest: true, male: maleMenues }],
});
