import { system } from '../kern/systeme.js';
import { rueckeVor } from '../kern/zeitstopp.js';
import { hebeAuf } from './aufheben.js';
import { legeHin, nebenFunden } from './boden.js';
import { nochKeine } from './einzigartig.js';
import { haltePlatzFrei } from './platz.js';
import { lasseHeilungFallen, sammleHeilung, verteileHeilungen, vielleichtVomGegner } from './heilung.js';
import { beuteVomBoss, beuteVomGegner } from './beute.js';
import { maleTruhen, maleTruhentext, oeffne, wollenOeffnen } from './truhen.js';
import { verteileWerkzeugkisten } from './werkzeugkiste.js';
import { maleBeschriftung, maleFunde, maleGeheilt } from './bild.js';
import { schalteFundtestEin } from './fundtest.js';

system({
  name: 'funde',
  reihenfolge: 150,                    // nach "roboter" und "level": Alle stehen, und die Türen sind gestellt
  imZeitstopp: true,                   // aufheben und Truhen öffnen geht auch, während die Zeit steht
  start(z) { z.funde = []; z.heilungen = []; z.einzigartige = nochKeine(); },
  neuerSpieler(z, s) { s.geheilt = null; },
  bei: {
    neueWelt(z) {                      // was liegen blieb, bleibt im alten Level
      z.funde = []; z.heilungen = [];
      verteileHeilungen(z);
      verteileWerkzeugkisten(z);
    },
    gestorben(z, daten) { vielleichtVomGegner(z, daten); beuteVomGegner(z, daten); },
    bossBesiegt: beuteVomBoss,
    einrichtungZerstoert(z, { ding }) { if (ding.art === 'werkzeugkiste') lasseHeilungFallen(z, ding.x, ding.y); },
    toolAusgebaut(z, { spieler, gegenstand }) { legeHin(z, { gegenstand, x: spieler.x, y: spieler.y }); },
    legeFund: legeHin,
  },
  schritt(z) {
    if (z.zeitstopp) for (const s of z.spieler) rueckeVor(s.geheilt, 'am');
    haltePlatzFrei(z, z.funde, (f) => nebenFunden(z, f));
    haltePlatzFrei(z, z.heilungen, () => undefined);
    sammleHeilung(z);
    const oeffnen = wollenOeffnen(z);
    hebeAuf(z);
    for (const w of oeffnen) oeffne(z, w);
  },
  zeichnen: [
    { ebene: 16, male: maleTruhen },   // direkt über der Einrichtung
    { ebene: 19, male: maleFunde },
    { ebene: 56, male: maleGeheilt },
    { ebene: 60, male: maleBeschriftung },
    { ebene: 60, male: maleTruhentext },
  ],
});

if (globalThis.location?.hash === '#funde') schalteFundtestEin();
