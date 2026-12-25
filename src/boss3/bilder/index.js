// In welcher Reihenfolge alles übereinanderliegt
import { maleParasiten, maleSaeure, maleSchwaenze, maleSpritzer, maleSprungschatten, maleStaub, maleWarnungen, maleZunge } from './angriffe.js';
import { maleEcke, maleHaut, maleKammer } from './kammer.js';
import { maleMutter } from './mutterbild.js';
import { maleSchrift } from './schrift.js';
import { maleFressen, maleLoecher, legeVorratAn, maleOben, maleUnten } from './wurmbild.js';

export const bilder = [
  { ebene: 1, male: maleKammer },
  { ebene: 1, male: legeVorratAn },
  { ebene: 2, male: maleEcke },
  { ebene: 3, male: maleWarnungen },
  { ebene: 4, male: maleLoecher },
  { ebene: 5, male: maleSprungschatten },
  { ebene: 13, male: maleHaut },
  { ebene: 30, male: maleMutter },
  { ebene: 31, male: maleFressen },
  { ebene: 32, male: maleUnten },
  { ebene: 33, male: maleSchwaenze },
  { ebene: 36, male: maleParasiten },
  { ebene: 43, male: maleZunge },
  { ebene: 44, male: maleOben },
  { ebene: 47, male: maleSaeure },
  { ebene: 52, male: maleSpritzer },
  { ebene: 53, male: maleStaub },
  { ebene: 87, fest: true, male: maleSchrift },
];
