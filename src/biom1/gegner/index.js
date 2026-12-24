// Eigene Gegner dieses Bioms. Jeder hat eine eigene Datei, dazu kommt hier, was unabhängig von ihnen weiterläuft.
import { system } from '../../kern/systeme.js';
import './level1/kampfbot.js';
import './level1/koloss.js';
import './level1/roller.js';
import './level1/schuetze.js';
import './level1/werfer.js';
import './level1/zerleger.js';
import './level2/roboter.js';
import './level2/skorpion.js';
import './level2/tausendfuesser.js';
import './klang.js';
import { platzeAuf } from './level2/befallener.js';
import { maleLaser } from './level2/loewe.js';
import './level2/made.js';
import { malePfuetzen, rechnePfuetzen } from './saeure.js';
import { maleKabel } from './level1/kabelpaar.js';
import { legeTankHin, maleTanks, rechneTanks } from './level1/tankbot.js';
import { rechneKurven } from './kurven.js';
import { maleWuerfe, maleWurfkreise, rechneWuerfe } from './wuerfe.js';

system({
  name: 'biom1-gegner',
  reihenfolge: 31,                     // gleich nach "gegner"
  bei: { gestorben(z, { ziel }) { legeTankHin(z, ziel); platzeAuf(z, ziel); } },
  schritt(z) {
    rechneKurven(z);
    rechneWuerfe(z);
    rechneTanks(z);
    rechnePfuetzen(z);
  },
  zeichnen: [
    { ebene: 9, male: malePfuetzen },
    { ebene: 20, male: maleTanks },
    { ebene: 21, male: maleWurfkreise },
    { ebene: 29, male: maleKabel },
    { ebene: 39, male: maleLaser },
    { ebene: 45, male: maleWuerfe },
  ],
});
