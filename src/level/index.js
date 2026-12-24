import { system } from '../kern/systeme.js';
import { setzeWelt } from '../kern/welt.js';
import { neueBasis } from './basis.js';
import { maleAufzuege } from './bild.js';

system({
  name: 'level',
  start(z) {
    if (globalThis.location?.hash === '#gegner') return;    // der Gegnertest braucht den leeren Raum
    setzeWelt(z, neueBasis(z.zufall));
  },
  zeichnen: [{ ebene: 5, male: maleAufzuege }],
});
