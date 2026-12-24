import { system } from '../kern/systeme.js';
import { alleBiome } from '../kern/biome.js';
import { bossStation } from '../kern/run.js';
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
  bei: {
    neueWelt: beginneNaechstes,
    // Entwicklermenü: z.run steht schon auf der Station davor. Ganz am Anfang beginnt es wie jeder Run im Gefängnis.
    springe(z) { setzeWelt(z, z.run.nummer ? naechsteMap(z) : neueBasis(z.zufall, { gefaengnis: true })); },
  },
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

// "#boss1" oder "#endboss1": Der Kern springt zum Boss (reihenfolge 500), danach bekommt die Arena hier ihre Aufzüge.
if (/^#(end)?boss\d$/.test(globalThis.location?.hash ?? '')) {
  system({ name: 'arenatest', reihenfolge: 501, start(z) { setzeWelt(z, naechsteMap(z)); } });
}

// "#biom1" führt direkt ins erste Level dieses Bioms, so als käme es im zweiten Abschnitt.
export function springeInsBiom(z, name) {
  const { biome, bosse } = z.run, wo = biome.indexOf(name);
  if (wo < 1) return;
  for (const liste of [biome, bosse]) [liste[1], liste[wo]] = [liste[wo], liste[1]];
  z.run.nummer = bossStation(1);
  setzeWelt(z, naechsteMap(z));
}
if (/^#biom\d$/.test(globalThis.location?.hash ?? '')) {
  system({
    name: 'biomtest', reihenfolge: 501,
    start(z) { const name = globalThis.location.hash.slice(1); if (alleBiome().includes(name)) springeInsBiom(z, name); },
  });
}
