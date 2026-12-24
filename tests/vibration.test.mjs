import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import { staerke, vibriereBeiTreffer } from '../src/kern/eingabe/vibration.js';
import { leseEingaben } from '../src/kern/eingabe/plaetze.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { gibSchild, verletze } from '../src/kern/schaden.js';

const effekte = [];
const pad = {
  index: 0, id: 'Xbox', mapping: 'standard', connected: true, axes: [0, 0, 0, 0],
  buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 0 })),
  vibrationActuator: { playEffect: async (art, e) => { effekte.push(e.strongMagnitude); } },
};
Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [pad] }, configurable: true });

test('Mehr Schaden vibriert stärker, höchstens mit voller Kraft', () => {
  const werte = [8, 10, 20, 30, 45].map(staerke);
  werte.forEach((w, i) => assert.ok(i === 0 || w > werte[i - 1]));
  assert.ok(werte[0] > 0.3 && werte[0] < 0.4);
  assert.equal(staerke(45), 1);
  assert.equal(staerke(200), 1);
});

test('Jeder Treffer vibriert einmal, auch der tödliche mit vollem Schaden, ein Schild fängt es ab', () => {
  const z = neuesSpiel(1);
  spielSchritt(z, leseEingaben(() => null));
  const [s] = z.spieler;
  const treffer = (menge) => { s.schonBis = 0; effekte.length = 0; verletze(z, s, menge); vibriereBeiTreffer(); vibriereBeiTreffer(); return [...effekte]; };
  assert.deepEqual(treffer(10), [staerke(10)]);
  gibSchild(z, s, { leben: 50, dauer: 100 });
  assert.deepEqual(treffer(10), []);
  s.schild = null;
  s.leben = 5;
  assert.deepEqual(treffer(45), [1]);
  assert.equal(s.tot, true);
});
