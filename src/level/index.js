import { system } from '../kern/systeme.js';
import { setzeWelt } from '../kern/welt.js';
import { beginneNaechstes, pruefeAbfahrt } from './abfahrt.js';
import { maleAusgang, maleDunkel, maleNummer } from './abfahrtbild.js';
import { neueBasis } from './basis.js';
import { naechsteMap } from './naechste.js';
import { maleAufzuege } from './bild.js';
import { maleBaender, schiebeAufBaendern } from './foerderband.js';
import { rechneAuftritte } from './auftritte.js';
import { maleAuftritteOben, maleAuftritteUnten, maleLuken } from './auftrittbild.js';
import { pruefeTueren } from './tueren.js';
import { maleTueren } from './tuerbild.js';
import { EINRICHTUNG } from './bilder/index.js';
import { DINGE } from './dinge.js';
import { einrichtungsbild } from '../kern/einrichtungsbild.js';

for (const art of Object.keys(DINGE)) einrichtungsbild(art, EINRICHTUNG[art]);

system({
  name: 'level',
  start(z) {
    z.level = { nummer: 0, seit: 0, abfahrt: null, aufzugAuf: null };
    z.tuerraeume = []; z.auftritte = [];
    if (globalThis.location?.hash === '#gegner') return;    // der Gegnertest braucht den leeren Raum
    setzeWelt(z, neueBasis(z.zufall, { gefaengnis: true }));
  },
  bei: { neueWelt: beginneNaechstes },
  schritt(z) { schiebeAufBaendern(z); pruefeTueren(z); rechneAuftritte(z); pruefeAbfahrt(z); },
  zeichnen: [
    { ebene: 5, male: maleAufzuege },
    { ebene: 6, male: maleBaender },
    { ebene: 7, male: maleLuken },
    { ebene: 12, male: maleAusgang },
    { ebene: 14, male: maleTueren },
    { ebene: 21, male: maleAuftritteUnten },           // am Boden, unter den Gegnern
    { ebene: 41, male: maleAuftritteOben },
    { ebene: 85, fest: true, male: maleDunkel },
    { ebene: 90, fest: true, male: maleNummer },
  ],
});

// "#boss1" und "#boss2": Der Kern springt zum Boss (reihenfolge 500), danach bekommt die Arena hier ihre Aufzüge.
if (/^#boss\d$/.test(globalThis.location?.hash ?? '')) {
  system({ name: 'arenatest', reihenfolge: 501, start(z) { setzeWelt(z, naechsteMap(z)); } });
}
