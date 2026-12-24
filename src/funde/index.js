import { system } from '../kern/systeme.js';
import { hebeAuf, waehleSchulter } from './aufheben.js';
import { legeHin } from './boden.js';
import { sammleHeilung, verteileHeilungen, vielleichtVomGegner } from './heilung.js';
import { maleBeschriftung, maleFunde, maleGeheilt, maleSchulterwahl } from './bild.js';
import { schalteFundtestEin } from './fundtest.js';

system({
  name: 'funde',
  reihenfolge: 150,                    // nach "roboter" und "level": Alle stehen, und die Türen sind gestellt
  start(z) { z.funde = []; z.heilungen = []; z.fundwahl = null; },
  neuerSpieler(z, s) { s.geheilt = null; },
  bei: {
    neueWelt(z) {                      // was liegen blieb, bleibt im alten Level
      z.funde = []; z.heilungen = [];
      verteileHeilungen(z);
    },
    gestorben: vielleichtVomGegner,
    toolAusgebaut(z, { spieler, gegenstand }) { legeHin(z, { gegenstand, x: spieler.x, y: spieler.y }); },
    legeFund: legeHin,
  },
  schritt(z) { sammleHeilung(z); hebeAuf(z); },
  pause: waehleSchulter,
  zeichnen: [
    { ebene: 19, male: maleFunde },
    { ebene: 56, male: maleGeheilt },
    { ebene: 60, male: maleBeschriftung },
    { ebene: 95, fest: true, male: maleSchulterwahl },
  ],
});

if (globalThis.location?.hash === '#funde') schalteFundtestEin();
