import test from 'node:test';
import assert from 'node:assert/strict';
import { fuegeEin, holeGetippt, lausche, tippe } from '../src/kern/eingabe/tippen.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { insMenueBitte } from '../src/kern/lauf.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { system } from '../src/kern/systeme.js';

test('Tippen sammelt Buchstaben, Löschen und Eingefügtes, aber nur wenn jemand zuhört', () => {
  assert.equal(tippe({ key: 'w' }), false, 'sonst fährt W den Roboter');
  fuegeEin('KWTR');
  lausche(true);
  assert.deepEqual(holeGetippt(), []);
  assert.equal(tippe({ key: 'w' }), true);
  assert.equal(tippe({ key: 'Backspace' }), true);
  for (const key of ['Enter', 'Escape', 'ArrowUp', ' ', '7']) assert.equal(tippe({ key }), false, key);
  fuegeEin('KWTR');
  assert.deepEqual(holeGetippt(), [{ zeichen: 'W' }, { loeschen: true }, { text: 'KWTR' }]);
  assert.deepEqual(holeGetippt(), []);
  tippe({ key: 'a' });
  lausche(false);
  lausche(true);
  assert.deepEqual(holeGetippt(), [], 'Altes ist beim nächsten Mal weg');
  lausche(false);
});

test('z.online bleibt im Startmenü nach einem Run erhalten', () => {
  let wunsch = false;
  system({ name: 'testmenue', menue(z) { if (wunsch) insMenueBitte(z); wunsch = false; }, pause() {} });
  const z = neuesSpiel(3, 'start');
  assert.equal(z.online, null);
  z.online = { merke: 1 };
  wunsch = true;
  spielSchritt(z, [LEER, LEER]);
  assert.equal(z.phase, 'start');
  assert.deepEqual(z.online, { merke: 1 });
});
