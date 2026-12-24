import { system } from '../kern/systeme.js';
import { beendeKampf, beiTreffer, einerWeg, rechneKampf } from './kampf.js';
import { meldeGeraeuscheAn } from './klang.js';
import { maleReste, maleSchrott, maleTor } from './bilder/friedhof.js';
import { maleBoss } from './bilder/bossbild.js';
import { maleFaeden, maleFallende, maleMinen, maleWarnungen, maleWolken, maleWuerfe } from './bilder/angriffe.js';
import { maleHelfer, maleKeime } from './bilder/helferbild.js';

meldeGeraeuscheAn();

system({
  name: 'boss5',
  reihenfolge: 40,                     // nach "roboter", "waffen" und "gegner"
  start(z) { z.verpilzter = null; },
  bei: {
    neueWelt(z) { z.verpilzter = null; },
    getroffen: beiTreffer,
    bossBesiegt: beendeKampf,
    spielerWeg: einerWeg,
  },
  schritt: rechneKampf,
  zeichnen: [
    { ebene: 3, male: maleSchrott },
    { ebene: 4, male: maleReste },
    { ebene: 9, male: maleWarnungen },
    { ebene: 9, male: maleKeime },
    { ebene: 10, male: maleFaeden },
    { ebene: 14, male: maleTor },
    { ebene: 18, male: maleMinen },
    { ebene: 30, male: maleBoss },
    { ebene: 31, male: maleHelfer },
    { ebene: 41, male: maleWolken },
    { ebene: 58, male: maleWuerfe },
    { ebene: 58, male: maleFallende },
  ],
});
