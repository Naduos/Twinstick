import { system } from '../kern/systeme.js';
import { erkunde, neueErkundung } from './erkundung.js';
import { maleMinimap } from './minimap.js';

system({
  name: 'anzeige',
  reihenfolge: 200,                                  // erst fahren alle, dann wird nachgesehen, wo sie sind
  bei: { neueWelt(z) { z.minimap = neueErkundung(); } },
  schritt: erkunde,
  zeichnen: [{ ebene: 90, fest: true, male: maleMinimap }],
});
