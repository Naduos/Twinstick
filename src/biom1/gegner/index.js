// Eigene Gegner dieses Bioms. Jeder hat eine eigene Datei, dazu kommt hier, was unabhängig von ihnen weiterläuft.
import { system } from '../../kern/systeme.js';
import './level1/kampfbot.js';
import './level1/koloss.js';
import './level1/roller.js';
import './level1/schuetze.js';
import './level1/werfer.js';
import './level1/zerleger.js';
import './klang.js';
import { maleKabel } from './level1/kabelpaar.js';
import { legeTankHin, maleTanks, rechneTanks } from './level1/tankbot.js';
import { rechneKurven } from './kurven.js';
import { maleWuerfe, maleWurfkreise, rechneWuerfe } from './wuerfe.js';

system({
  name: 'biom1-gegner',
  reihenfolge: 31,                     // gleich nach "gegner"
  bei: { gestorben(z, { ziel }) { legeTankHin(z, ziel); } },
  schritt(z) {
    rechneKurven(z);
    rechneWuerfe(z);
    rechneTanks(z);
  },
  zeichnen: [
    { ebene: 20, male: maleTanks },
    { ebene: 21, male: maleWurfkreise },
    { ebene: 29, male: maleKabel },
    { ebene: 45, male: maleWuerfe },
  ],
});
