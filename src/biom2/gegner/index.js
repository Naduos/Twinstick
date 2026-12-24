// Alle Gegner des Bioms. Aufstellen, Aufwachen und Lebensbalken macht der Bereich "gegner".
import './pilzkrieger.js';
import './sporenwerfer.js';
import { maleHeilung } from './pilzschamane.js';
import './pilzmutter.js';
import { teile2 } from './teilpilz.js';
import './dornenschleuder.js';
import './rankenpeitscher.js';
import './wurzler.js';
import { maleStrahlen } from './bluetenauge.js';
import { fangeSchuesseAb, schuetzeVonVorne } from './blattwaechter.js';
import './leuchtmotte.js';
import { trefferAmKoerper } from './giftschlange.js';
import { maleGiftAmBoden, maleGiftOben, rechneGift } from './gift.js';
import { maleHaeuser, rechneHaeuser, schickeInsHaus } from './haeuser.js';

export { auftritte } from './auftritt.js';
export { besetzePlaetze, besetzeWellen } from './verteilen.js';

function leere(z) { z.giftflecken = []; z.sporenkugeln = []; }

export const gegner = {
  start(z) { leere(z); z.hausgegner = []; z.hausAb = 0; },
  neueWelt(z) { leere(z); schickeInsHaus(z); },
  gestorben(z, { ziel }) { teile2(z, ziel); },
  getroffen: schuetzeVonVorne,
  schritt(z) { rechneGift(z); rechneHaeuser(z); fangeSchuesseAb(z); trefferAmKoerper(z); },
  unten(ctx, z, bild) { maleGiftAmBoden(ctx, z, bild); maleHaeuser(ctx, z, bild); },
  oben(ctx, z, bild) { maleStrahlen(ctx, z, bild); maleGiftOben(ctx, z, bild); maleHeilung(ctx, z, bild); },
};
