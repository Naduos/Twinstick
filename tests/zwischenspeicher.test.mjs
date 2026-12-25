// Zwischenspeicher dürfen nur schneller machen, nie etwas ändern: Nach jeder Änderung an Wänden oder Einrichtung
// muss dasselbe herauskommen wie bei einem Computer, der den Spielstand gerade erst bekommen hat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXPLOSIVFASS } from '../src/kern/einrichtung.js';
import { merkeZiele, wegZumSpieler } from '../src/kern/gegner/wegsuche.js';
import { pruefsumme } from '../src/kern/netz/spielstand.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';

function spiel() {
  const z = neuesSpiel(1), welt = leererRaum();
  welt.waende.push({ x: 1500, y: 200, b: 40, h: 1000 });
  welt.einrichtung = [{ art: 'fass', x: 1400, y: 700, radius: 21, hoch: true, haelt: 'leicht', explosiv: EXPLOSIVFASS }, { art: 'kiste', x: 1450, y: 600, b: 60, h: 200, hoch: true }];
  setzeWelt(z, welt);
  spielSchritt(z, [LEER, null]);
  z.gegnerZiele = [];
  merkeZiele(z, z.spieler);
  return z;
}
const frisch = (z) => JSON.parse(JSON.stringify(z));
const wege = (z) => {
  const alle = [];
  for (let y = 60; y < 1400; y += 70) for (let x = 60; x < 2500; x += 70) alle.push(wegZumSpieler(z, { x, y }));
  return alle;
};
const aenderungen = [
  ['eine Tür geht zu', (z) => { z.welt.waende = [...z.welt.waende, { x: 1500, y: 1200, b: 40, h: 200, tuer: 'a' }]; }],
  ['und wieder auf', (z) => { z.welt.waende = z.welt.waende.filter((w) => !w.tuer); }],
  ['ein Ding geht kaputt', (z) => { z.einrichtung = z.einrichtung.slice(0, 1); }],
  ['eine Wand kommt in dieselbe Liste', (z) => { z.welt.waende.push({ x: 900, y: 300, b: 40, h: 900 }); }],
];

test('Wegsuche: nach jeder Änderung derselbe Weg wie frisch gerechnet', () => {
  const z = spiel();
  let vorher = wege(z);
  for (const [was, tu] of aenderungen) {
    tu(z);
    const jetzt = wege(z);
    assert.deepEqual(jetzt, wege(frisch(z)), was);
    assert.notDeepEqual(jetzt, vorher, `${was}: ändert den Weg`);
    vorher = jetzt;
  }
});

test('Online: Die Prüfsumme kennt neue Wände und einen neuen Bildrand in derselben Map', () => {
  const z = spiel();
  let vorher = pruefsumme(z);
  for (const [was, tu] of [aenderungen[0], aenderungen[1], aenderungen[3], ['neuer Bildrand', (y) => { y.welt.bildrand = { x: 0, y: 0, b: 1920, h: 1080 }; }]]) {
    tu(z);
    const jetzt = pruefsumme(z);
    assert.equal(jetzt, pruefsumme(frisch(z)), was);
    assert.notEqual(jetzt, vorher, was);
    vorher = jetzt;
  }
});
