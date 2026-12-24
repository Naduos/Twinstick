// Springer: duckt sich kurz, stürmt aus der Nähe schnell nach vorn und macht dann eine Pause.
import { kreiseTreffen } from '../kern/kollision.js';
import { verletze } from '../kern/schaden.js';
import { TAKT } from '../kern/werte.js';
import { gegnerArt } from '../kern/gegner/arten.js';
import { fahre, jage, wechsle } from '../kern/gegner/verhalten.js';
import { richtung } from '../kern/gegner/wegsuche.js';
import { maleKoerper, maleSprungbahn } from './nahbild.js';
import { springer } from './bilder/springer.js';

const DUCKEN = 20;         // Schritte, 60 = eine Sekunde
const PAUSE = 45;
const ENTFERNUNG = 230;    // ab hier springt er
const SPRUNG = 290;        // so weit springt er
const SCHNELLER = 3.2;     // Sprungtempo im Vergleich zum normalen Tempo

gegnerArt({
  name: 'springer',
  auftritt: ['decke'],
  neu(z, g) { wechsle(z, g, 'jagen'); },
  handle(z, g, lage) {
    if (g.zustand === 'jagen') {
      if (lage.frei && lage.weit < ENTFERNUNG) {
        g.blick = richtung(g, lage.ziel);
        wechsle(z, g, 'ducken', DUCKEN);
      } else jage(z, g, lage);
    } else if (g.zustand === 'springen') {
      const wand = fahre(z, g, g.blick, g.tempo * SCHNELLER);
      const opfer = lage.spieler.find((s) => kreiseTreffen(g, s));
      if (opfer) verletze(z, opfer, g.schaden, g.id);
      if (opfer || wand || z.schritt >= g.bis) wechsle(z, g, 'pause', PAUSE);
    } else if (z.schritt >= g.bis) {
      if (g.zustand === 'ducken') wechsle(z, g, 'springen', Math.round(SPRUNG / (g.tempo * SCHNELLER * TAKT)));
      else wechsle(z, g, 'jagen');
    }
  },
  warne(ctx, z, g, x, y) {                                        // dorthin springt er
    if (g.zustand === 'ducken') maleSprungbahn(ctx, z, g, x, y, SPRUNG);
  },
  malePixel(ctx, z, g, x, y) {
    const streck = g.zustand === 'springen' ? 1.3 : g.zustand === 'ducken' ? 0.7 : 1;
    maleKoerper(ctx, g, x, y, streck, (r) => springer(r, g, streck));
  },
});
