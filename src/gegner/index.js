import { system } from '../kern/systeme.js';
import './schlaeger.js';
import './springer.js';
import './einzelschuetze.js';
import './salvenschuetze.js';
import './faecherschuetze.js';
import './scharfschuetze.js';
import { maleGegner } from './bild.js';
import { bewegeGegner } from './verhalten.js';
import { stelleAuf, stelleTestAuf, testlauf } from './aufstellen.js';

system({
  name: 'gegner',
  reihenfolge: 30,                    // nach "roboter" und "waffen"
  start(z) { z.gegnerZiele = []; z.gegnerWelle = 0; },
  bei: {
    neueWelt(z) {
      z.gegnerZiele = [];
      for (const p of z.welt.gegnerplaetze) stelleAuf(z, p);
    },
    stelleGegnerAuf(z, daten) { stelleAuf(z, daten); },
  },
  schritt(z) {
    if (testlauf() && z.spieler.length && !z.gegner.length && z.schritt % 120 === 0) stelleTestAuf(z);
    bewegeGegner(z);
  },
  zeichnen: [{ ebene: 30, male: maleGegner }],
});
