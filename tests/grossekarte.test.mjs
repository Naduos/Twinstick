import test from 'node:test';
import assert from 'node:assert/strict';
import { karteOffen } from '../src/kern/grossekarte.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { entpacke, packe } from '../src/kern/netz/paket.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';

const KARTE = { ...LEER, karte: true };
function spiel(raeume = []) {
  const z = neuesSpiel(1);
  setzeWelt(z, { ...leererRaum(), raeume });
  spielSchritt(z, [LEER, LEER]);
  const druecke = (a, b) => { spielSchritt(z, [a ? KARTE : LEER, b ? KARTE : LEER]); spielSchritt(z, [LEER, LEER]); };
  return { z, druecke };
}

test('Einmal drücken öffnet, noch einmal schließt, egal wer drückt', () => {
  const { z, druecke } = spiel();
  assert.equal(karteOffen(z), false);
  druecke(true, false); assert.equal(karteOffen(z), true);
  druecke(false, true); assert.equal(karteOffen(z), false);
});

test('Gehalten zählt nur einmal, und das Spiel läuft weiter', () => {
  const { z } = spiel(), vorher = z.schritt;
  for (let i = 0; i < 5; i++) spielSchritt(z, [KARTE, LEER]);
  assert.equal(karteOffen(z), true);
  assert.equal(z.schritt, vorher + 5);
});

test('Online öffnet jeder nur seine eigene Karte', () => {
  const { z, druecke } = spiel();
  z.online = {};
  druecke(false, true); assert.deepEqual(z.karte, [false, true]);
  druecke(true, true); assert.deepEqual(z.karte, [true, false]);
});

test('In der Pause nicht zu sehen, in einer neuen Map wieder zu, ohne Räume gibt es keine', () => {
  const { z, druecke } = spiel();
  druecke(true);
  z.pause = { platz: 0, still: 0, taste: true };
  assert.equal(karteOffen(z), false);
  z.pause = null;
  assert.equal(karteOffen(z), true);
  setzeWelt(z, { ...leererRaum(), raeume: [] });
  spielSchritt(z, [LEER, LEER]);
  assert.equal(karteOffen(z), false);
  const ohne = spiel(null);
  ohne.druecke(true);
  assert.equal(karteOffen(ohne.z), false);
});

test('Die Taste kommt online beim anderen an', () => assert.equal(entpacke(packe(KARTE)).karte, true));
