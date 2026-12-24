import { system } from '../kern/systeme.js';
import { beendeKampf, rechneKampf } from './kampf.js';
import { rechneStoerbots } from './stoerbot.js';
import './steuerung.js';
import { maleMonitore, malePlatten, maleTuer } from './bilder/hallenbild.js';
import { maleEnde, maleZentrale } from './bilder/zentralenbild.js';
import { maleStoerbots, maleStoerung, maleStrahlen } from './bilder/stoerbotbild.js';

system({
  name: 'boss2',
  reihenfolge: 40,                     // nach "roboter", "waffen" und "gegner"
  start(z) { z.zentrale = null; },
  bei: {
    neueWelt(z) { z.zentrale = null; },
    bossBesiegt: beendeKampf,
    getroffen(z, { ziel }) {
      if (z.zentrale?.id === ziel.id) z.zentrale.getroffenAm = z.schritt;
      if (ziel.art === 'stoerbot') ziel.getroffenAm = z.schritt;
    },
    gestorben(z, { ziel }) { if (ziel.art === 'stoerbot') z.knalle.push({ id: ziel.id, x: ziel.x, y: ziel.y, radius: 70, ab: z.schritt }); },
  },
  schritt(z) {
    rechneKampf(z);
    rechneStoerbots(z);
  },
  zeichnen: [
    { ebene: 2, male: malePlatten },
    { ebene: 12, male: maleMonitore },
    { ebene: 12, male: maleTuer },
    { ebene: 30, male: maleZentrale },
    { ebene: 32, male: maleStoerbots },
    { ebene: 45, male: maleStrahlen },
    { ebene: 55, male: maleEnde },
    { ebene: 89, fest: true, male: maleStoerung },
  ],
});
