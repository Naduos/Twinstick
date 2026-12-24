import test from 'node:test';
import assert from 'node:assert/strict';
import { system } from '../src/kern/systeme.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { ENDE_AB, beginneRun, insMenueBitte, neuerRunBitte, oeffneBeitritt } from '../src/kern/lauf.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { leseController } from '../src/kern/eingabe/controller.js';

let tu = null, rufe = 0;
const knopf = (z) => { rufe++; tu?.(z); tu = null; };
system({ name: 'probemenue', menue: knopf, pause: knopf });

const warte = (z, n = 1, e = [LEER, LEER]) => { for (let i = 0; i < n; i++) spielSchritt(z, e); };
const mache = (z, fn, e) => { tu = fn; warte(z, 1, e); };
const A = { ...LEER, a: true, start: true };
function run() {
  const z = neuesSpiel(4, 'start');
  mache(z, oeffneBeitritt, [LEER, null]);
  warte(z, 1);
  mache(z, beginneRun);
  return z;
}

test('Im Startmenü spielt niemand mit, erst ab dem Beitritt', () => {
  const z = neuesSpiel(4, 'start');
  warte(z, 5, [A, A]);
  assert.deepEqual([z.phase, z.spieler.length], ['start', 0]);
  mache(z, oeffneBeitritt, [LEER, null]);
  warte(z, 3, [LEER, null]);
  warte(z, 1);
  assert.deepEqual(z.spieler.map((s) => s.dabeiSeit), [7, 10]);
  mache(z, beginneRun);
  assert.deepEqual([z.phase, z.still], ['laeuft', 0]);
});

test('Aus der Pause: neuer Run mit denselben Spielern oder zurück ins Menü', () => {
  const z = run(), welt = z.welt;
  warte(z, 40);
  warte(z, 1, [{ ...LEER, pause: true }, LEER]);
  mache(z, neuerRunBitte);
  assert.deepEqual([z.phase, z.pause, z.spieler.length, z.wunsch], ['laeuft', null, 2, null]);
  assert.notEqual(z.welt, welt);
  warte(z, 40);
  warte(z, 1, [{ ...LEER, pause: true }, LEER]);
  mache(z, insMenueBitte);
  assert.deepEqual([z.phase, z.beitritt, z.spieler.length], ['start', false, 0]);
});

test('In einer Unterseite der Pause gehört die Pause-Taste dem Menü', () => {
  const z = run(), drueck = () => { warte(z, 1, [{ ...LEER, pause: true }, LEER]); warte(z, 1); };
  warte(z, 40);
  drueck();
  z.pause.tiefer = true;
  drueck();
  assert.ok(z.pause);
  z.pause.tiefer = false;
  drueck();
  assert.equal(z.pause, null);
});

test('Nach dem Ende kommt das Menü erst mit der Schrift', () => {
  const z = run();
  for (const s of z.spieler) { s.schonBis = 0; verletze(z, s, 9999); }
  warte(z, 1);
  rufe = 0;
  warte(z, ENDE_AB - 1);
  assert.deepEqual([z.phase, rufe], ['verloren', 0]);
  warte(z, 1);
  assert.equal(rufe, 1);
});

test('Bilanz pro Spieler zählt nur wirklich verlorene Leben', () => {
  const z = run(), [a, b] = z.spieler;
  const g = neuerGegner(z, { art: 'probe', x: 0, y: 0, radius: 20, leben: 30 });
  verletze(z, g, 20, a.id);
  verletze(z, g, 50, b.id);
  b.schonBis = 0;
  verletze(z, b, 130, g.id);
  assert.deepEqual(a.bilanz, { besiegt: 0, gemacht: 20, genommen: 0, tode: 0 });
  assert.deepEqual(b.bilanz, { besiegt: 1, gemacht: 10, genommen: 100, tode: 1 });
});

test('Menütasten am Controller: Steuerkreuz und Stick, A und B', () => {
  const lies = (nr, axes = [0, 0, 0, 0]) => leseController({ index: 0, id: 'Xbox', mapping: 'standard', axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === nr })) });
  assert.deepEqual([lies(12).hoch, lies(15).rechts, lies(0).waehlen, lies(1).zurueck], [true, true, true, true]);
  assert.deepEqual([lies(-1, [0, 1, 0, 0]).runter, lies(-1).runter], [true, false]);
});
