import { system } from '../kern/systeme.js';
import './schlaeger.js';
import './springer.js';
import './einzelschuetze.js';
import './salvenschuetze.js';
import './faecherschuetze.js';
import './scharfschuetze.js';
import { maleWarnkreise, zuende } from './explodierer.js';
import { maleExplosionen, plane, rechneExplosionen } from './explosionen.js';
import { maleGegner } from './bild.js';
import { bewegeGegner } from '../kern/gegner/verhalten.js';
import { zweiterDabei, zweiterWeg } from './steigerung.js';
import { stelleAuf, stelleTestAuf, testlauf } from './aufstellen.js';

system({
  name: 'gegner',
  reihenfolge: 30,                    // nach "roboter" und "waffen"
  start(z) { z.gegnerZiele = []; z.gegnerWelle = 0; z.explosionen = []; },
  neuerSpieler: zweiterDabei,
  bei: {
    neueWelt(z) {
      z.gegnerZiele = [];
      z.explosionen = [];
      for (const p of z.welt.gegnerplaetze) stelleAuf(z, p);
    },
    stelleGegnerAuf(z, daten) { stelleAuf(z, daten); },
    spielerWeg: zweiterWeg,
    gestorben(z, { ziel, von }) { if (ziel.art === 'explodierer') plane(z, ziel, von); },
  },
  schritt(z) {
    if (testlauf() && z.spieler.length && !z.gegner.length && z.schritt % 120 === 0) stelleTestAuf(z);
    bewegeGegner(z);
    zuende(z);
    rechneExplosionen(z);
  },
  zeichnen: [
    { ebene: 20, male: maleWarnkreise },
    { ebene: 30, male: maleGegner },
    { ebene: 42, male: maleExplosionen },              // über den Robotern, unter den Geschossen
  ],
});
