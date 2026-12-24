import { biom } from '../kern/biome.js';
import { system } from '../kern/systeme.js';
import { auftritte, gegner } from './gegner/index.js';
import { meldeBilderAn } from './bilder.js';
import { ausblick, boden } from './boden.js';
import { meldeGeraeuscheAn } from './klang.js';
import { maleLuft, malePuls } from './luft.js';
import { neueMap } from './map.js';
import { maleBisswarnung, maleSchnapper, rechneSchnapper, stelleSchnapperAuf } from './schnapper.js';
import { maleSporenpilze, maleWarnung, maleWolken, rechneSporen } from './sporen.js';
import { maleOben, maleStamm, maleTor } from './uebergang.js';

const NAME = 'biom2';

meldeBilderAn();
meldeGeraeuscheAn();
biom(NAME, { name: 'Der Sporendschungel', map: neueMap, boden, ausblick, auftritte, tuer: maleTor, uebergang: { boden: maleStamm, oben: maleOben } });

const hier = (male) => (ctx, z, bild) => { if (z.welt.biom === NAME) male(ctx, z, bild); };

system({
  name: NAME,
  start(z) { z.schnapper = []; z.giftwolken = []; gegner.start(z); },
  bei: {
    neueWelt(z) { z.giftwolken = []; stelleSchnapperAuf(z); gegner.neueWelt(z); },
    gestorben: gegner.gestorben,
    getroffen: gegner.getroffen,
  },
  schritt(z) { if (z.welt.biom === NAME) { rechneSporen(z); rechneSchnapper(z); } gegner.schritt(z); },
  zeichnen: [
    { ebene: 9, male: hier((ctx, z, bild) => { maleWarnung(ctx, z, bild); maleBisswarnung(ctx, z, bild); }) },
    { ebene: 16, male: hier((ctx, z, bild) => { malePuls(ctx, z, bild); maleSporenpilze(ctx, z, bild); }) },
    { ebene: 22, male: gegner.unten },
    { ebene: 43, male: hier((ctx, z, bild) => { maleSchnapper(ctx, z, bild); maleWolken(ctx, z, bild); }) },
    { ebene: 43, male: gegner.oben },
    { ebene: 44, male: hier(maleLuft) },
  ],
});
