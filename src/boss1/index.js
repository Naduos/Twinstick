import { system } from '../kern/systeme.js';
import { beendeKampf, beiTod, beiTreffer, einerWeg, rechneKampf } from './kampf.js';
import { maleHangar, maleTuer } from './bilder/hangarbild.js';
import { maleBoss, maleRisse, maleSprung, maleUmriss } from './bilder/bossbild.js';
import { maleDrohnen, maleHeilstrahlen } from './bilder/drohnenbild.js';
import { maleDeckenstrahl, maleStrahl, maleWarnung } from './bilder/laserbild.js';
import { maleFallende, maleKreise } from './bilder/truemmerbild.js';

system({
  name: 'boss1',
  reihenfolge: 40,                     // nach "roboter", "waffen" und "gegner"
  start(z) { z.kerkermeister = null; },
  bei: {
    neueWelt(z) { z.kerkermeister = null; },
    getroffen: beiTreffer,
    gestorben: beiTod,
    bossBesiegt: beendeKampf,
    spielerWeg: einerWeg,
  },
  schritt: rechneKampf,
  zeichnen: [
    { ebene: 2, male: maleHangar },
    { ebene: 3, male: maleRisse },
    { ebene: 3, male: maleKreise },
    { ebene: 3, male: maleWarnung },
    { ebene: 4, male: maleUmriss },
    { ebene: 13, male: maleTuer },
    { ebene: 30, male: maleBoss },
    { ebene: 32, male: maleHeilstrahlen },
    { ebene: 33, male: maleDrohnen },
    { ebene: 48, male: maleStrahl },
    { ebene: 57, male: maleDeckenstrahl },
    { ebene: 58, male: maleFallende },
    { ebene: 58, male: maleSprung },
  ],
});
