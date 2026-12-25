import './abbruch/index.js';
import { system } from '../kern/systeme.js';
import { maleDu } from './eigenerRoboter.js';
import { erkunde, neueErkundung } from './erkundung.js';
import { maleGrosseKarte } from './grossekarte.js';
import './menues/index.js';
import { maleMinimap } from './minimap.js';
import { maleSchulterfelder } from './schulterfelder.js';
import { maleMenue } from './umbau/bild.js';
import { oeffne, rechneMenue } from './umbau/menue.js';

system({
  name: 'anzeige',
  imZeitstopp: true,
  reihenfolge: 200,                                  // erst fahren alle, dann wird nachgesehen, wo sie sind
  start(z) { z.umbau = null; },
  bei: {
    neueWelt(z) { z.minimap = neueErkundung(); },
    umbauen: oeffne,
  },
  schritt: erkunde,
  pause: rechneMenue,
  zeichnen: [
    { ebene: 80, male: maleDu },
    { ebene: 85, fest: true, male: maleGrosseKarte },     // unter Lebensbalken und Levelname
    { ebene: 90, fest: true, male: maleMinimap },
    { ebene: 90, fest: true, male: maleSchulterfelder },
    { ebene: 95, fest: true, male: maleMenue },
  ],
});
