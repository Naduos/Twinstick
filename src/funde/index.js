import { system } from '../kern/systeme.js';
import { hebeAuf, waehleSchulter } from './aufheben.js';
import { legeHin } from './boden.js';
import { legeHeilung, sammleHeilung, verteileHeilungen, vielleichtVomGegner } from './heilung.js';
import { beuteVomGegner } from './beute.js';
import { maleTruhen, maleTruhentext, oeffne, wollenOeffnen } from './truhen.js';
import { verteileWerkzeugkisten } from './werkzeugkiste.js';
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
      verteileWerkzeugkisten(z);
    },
    gestorben(z, daten) { vielleichtVomGegner(z, daten); beuteVomGegner(z, daten); },
    einrichtungZerstoert(z, { ding }) { if (ding.art === 'werkzeugkiste') legeHeilung(z, ding.x, ding.y); },
    toolAusgebaut(z, { spieler, gegenstand }) { legeHin(z, { gegenstand, x: spieler.x, y: spieler.y }); },
    legeFund: legeHin,
  },
  schritt(z) {
    sammleHeilung(z);
    const oeffnen = wollenOeffnen(z);
    hebeAuf(z);
    for (const w of oeffnen) oeffne(z, w);
  },
  pause: waehleSchulter,
  zeichnen: [
    { ebene: 16, male: maleTruhen },   // direkt über der Einrichtung
    { ebene: 19, male: maleFunde },
    { ebene: 56, male: maleGeheilt },
    { ebene: 60, male: maleBeschriftung },
    { ebene: 60, male: maleTruhentext },
    { ebene: 95, fest: true, male: maleSchulterwahl },
  ],
});

if (globalThis.location?.hash === '#funde') schalteFundtestEin();
