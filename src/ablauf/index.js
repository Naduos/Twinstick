import { system } from '../kern/systeme.js';
import './karten/index.js';
import { neueSpur, rechneSpur, maleSpur } from './karten/brandspur.js';
import { maleDrohnen } from './karten/drohne.js';
import { maleNotfall } from './karten/notfallkern.js';
import { maleFahrtwind } from './karten/speedboost.js';
import { merkeSieg, rechneNachBoss } from './nachboss.js';
import { merkeVerpasst, merkeWeg, merkeZurueck, rechneNachholen } from './nachholen.js';
import { rechneWahl } from './wahl.js';
import { maleWahl } from './wahlbild.js';
import { schalteKartentestEin } from './kartentest.js';

system({
  name: 'ablauf',
  reihenfolge: 900,                    // nach allen Bereichen, damit kein anderes Menü im selben Schritt aufgeht
  start(z) { z.nachBoss = null; z.kartenwahl = null; neueSpur(z); },
  neuerSpieler(z, s) { s.nachholen = 0; s.nachholenAb = 0; },
  bei: {
    neueWelt: neueSpur,
    bossBesiegt(z, daten) { merkeSieg(z, daten); merkeVerpasst(z, daten); },
    spielerWeg: merkeWeg,
    spielerZurueck: merkeZurueck,
  },
  schritt(z) {
    rechneSpur(z);
    rechneNachBoss(z);
    rechneNachholen(z);
  },
  pause: rechneWahl,
  zeichnen: [
    { ebene: 17, male: maleSpur },
    { ebene: 38, imZeitstopp: true, male: maleFahrtwind },
    { ebene: 48, imZeitstopp: true, male: maleDrohnen },
    { ebene: 57, imZeitstopp: true, male: maleNotfall },
    { ebene: 95, fest: true, male: maleWahl },
  ],
});

if (globalThis.location?.hash === '#karten') schalteKartentestEin();
