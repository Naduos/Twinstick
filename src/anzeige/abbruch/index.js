// Was man bei einem Online-Abbruch sieht und bedient. Was gerade los ist, sagt abbruchStand() aus dem Kern.
import { abbruchStand } from '../../kern/netz/abbruch.js';
import { system } from '../../kern/systeme.js';
import { schliesseOhne } from '../umbau/menue.js';
import { merkeRun } from './letzterRun.js';
import { maleCountdown, maleHinweise, maleWarten } from './bild.js';
import { rechneTafel } from './tafel.js';

system({
  name: 'abbruch',
  reihenfolge: 220,
  start(z) { z.alleinGespielt = false; },             // für die Zeile im Endscreen
  bei: {
    spielerWeg(z, { spieler }) { z.alleinGespielt = true; schliesseOhne(z, spieler.platz); },
  },
  steht: (z, eingabe, neu) => rechneTafel(eingabe, neu),
  zeichnen: [{
    ebene: 97, fest: true,                            // über allen Menüs
    male(ctx, z) {
      const stand = abbruchStand();
      merkeRun(z);
      maleHinweise(ctx, z, stand);
      if (stand?.zustand === 'steht') maleWarten(ctx, z, stand);
      if (stand?.zustand === 'countdown') maleCountdown(ctx, stand);
    },
  }],
});
