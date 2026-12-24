import { system } from '../kern/systeme.js';
import { setzeWelt } from '../kern/welt.js';
import { beginneNaechstes, pruefeAbfahrt } from './abfahrt.js';
import { maleAusgang, maleDunkel, maleNummer } from './abfahrtbild.js';
import { neueBasis } from './basis.js';
import { maleAufzuege } from './bild.js';

system({
  name: 'level',
  start(z) {
    z.level = { nummer: 0, seit: 0, abfahrt: null };
    if (globalThis.location?.hash === '#gegner') return;    // der Gegnertest braucht den leeren Raum
    setzeWelt(z, neueBasis(z.zufall));
  },
  bei: { neueWelt: beginneNaechstes },
  schritt: pruefeAbfahrt,
  zeichnen: [
    { ebene: 5, male: maleAufzuege },
    { ebene: 12, male: maleAusgang },
    { ebene: 85, fest: true, male: maleDunkel },
    { ebene: 90, fest: true, male: maleNummer },
  ],
});
