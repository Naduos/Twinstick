import { system } from '../kern/systeme.js';
import './erweiterungen/index.js';
import { maleMuendungsfeuer } from './bild.js';
import { erweiterePlaetze, feuereDrohne, feuereStandardwaffe, gibPlatzNachBoss, neueStandardwaffe, neuesFeuer } from './standardwaffe.js';
import { maleStrahlen } from './strahlbild.js';
import { beendeTools, laufeWeiter, maleDampf, maleFlammen, maleHeilung, maleImpulse, maleSchockwellen, maleSprint, maleSpuren, maleZielkreise, merkePanzertreffer, neueTools, pausiereTools, rechneTools, zaehleTote } from './tools/index.js';
import { schalteWaffentestEin } from './waffentest.js';
import { schalteTooltestEin } from './tooltest.js';

system({
  name: 'waffen',
  imZeitstopp: true,
  reihenfolge: 20,                    // nach "roboter", damit die Zielrichtung aktuell ist
  start(z) { z.waffenuhr = 0; },      // zählt auch weiter, solange die Zeit steht, siehe herkunft.js
  neuerSpieler(z, s) {
    s.slots.standardwaffe = neueStandardwaffe(z);
    s.feuer = neuesFeuer();
    s.drohnenfeuer = neuesFeuer();
    s.drohne = null;
    neueTools(s);
  },
  bei: {
    neueWelt(z) { for (const s of z.spieler) { beendeTools(s); s.drohne = null; } erweiterePlaetze(z); },
    bossBesiegt: gibPlatzNachBoss,
    getroffen: merkePanzertreffer,
    gestorben: zaehleTote,
  },
  pause(z) { for (const s of z.spieler) pausiereTools(z, s); },
  schritt(z, eingaben) {
    z.waffenuhr++;
    for (const s of z.spieler) {
      laufeWeiter(z, s);
      if (s.tot) { s.feuer.rest = s.drohnenfeuer.rest = 0; s.drohne = null; }
      else {
        feuereStandardwaffe(z, s, eingaben[s.platz].feuern);
        feuereDrohne(z, s);
      }
      rechneTools(z, s, eingaben[s.platz]);
    }
  },
  zeichnen: [
    { ebene: 17, male: maleSpuren },
    { ebene: 18, male: maleZielkreise },
    { ebene: 19, male: maleSchockwellen },
    { ebene: 39, male: maleSprint },
    { ebene: 41, male: maleFlammen },
    { ebene: 42, male: maleDampf },
    { ebene: 45, male: maleMuendungsfeuer },
    { ebene: 49, male: maleStrahlen },
    { ebene: 52, male: maleImpulse },
    { ebene: 56, male: maleHeilung },
  ],
});

if (globalThis.location?.hash === '#waffen') schalteWaffentestEin();
if (globalThis.location?.hash === '#tools') schalteTooltestEin();
