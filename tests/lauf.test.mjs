import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/level/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { verletze } from '../src/kern/schaden.js';
import { VERLOREN_AB } from '../src/kern/lauf.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { kann } from '../src/kern/pixel/schrift.js';
import { leseController } from '../src/kern/eingabe/controller.js';

const A = { ...LEER, a: true }, START = { ...LEER, start: true };
const warte = (z, n, e) => { for (let i = 0; i < n; i++) spielSchritt(z, e); };
function run(eingaben = [A, A]) {
  const z = neuesSpiel(4, 'start');
  spielSchritt(z, eingaben);
  spielSchritt(z, eingaben.map((e) => e && START));
  return z;
}
const toete = (z, s) => { s.schonBis = 0; verletze(z, s, 9999); };

test('Startbildschirm: erst mit Start geht es los, beide stehen an verschiedenen Plätzen', () => {
  const z = neuesSpiel(4, 'start');
  spielSchritt(z, [null, null]);
  assert.equal(z.spieler.length, 0);
  warte(z, 100, [A, null]);
  warte(z, 100, [LEER, A]);
  assert.deepEqual([z.phase, z.schritt, z.spieler.length], ['start', 0, 2]);
  const [a, b] = z.spieler;
  assert.notDeepEqual([a.x, a.y], [b.x, b.y]);
  spielSchritt(z, [LEER, START]);
  assert.equal(z.phase, 'laeuft');
});

test('Mitten im Run kann niemand einsteigen', () => {
  const z = run([A, null]);
  warte(z, 60, [LEER, A]);
  assert.equal(z.spieler.length, 1);
});

test('Alle tot: alles steht still, erst ein neuer Druck auf A startet neu', () => {
  const z = run();
  warte(z, 10, [LEER, LEER]);
  toete(z, z.spieler[0]);
  warte(z, 10, [LEER, LEER]);
  assert.equal(z.phase, 'laeuft');
  toete(z, z.spieler[1]);
  spielSchritt(z, [LEER, LEER]);
  assert.equal(z.phase, 'verloren');
  const vorher = JSON.stringify([z.schritt, z.gegner.map((g) => [g.x, g.y])]), welt = JSON.stringify(z.welt);
  warte(z, VERLOREN_AB + 50, [A, LEER]);           // A schon zu früh gedrückt und gehalten
  assert.equal(z.phase, 'verloren');
  assert.equal(JSON.stringify([z.schritt, z.gegner.map((g) => [g.x, g.y])]), vorher);
  spielSchritt(z, [LEER, LEER]);
  spielSchritt(z, [LEER, A]);
  assert.equal(z.phase, 'laeuft');
  assert.notEqual(JSON.stringify(z.welt), welt);
  assert.deepEqual(z.spieler.map((s) => [s.leben, s.tot]), [[100, false], [100, false]]);
  warte(z, 5, [LEER, LEER]);
  assert.equal(z.phase, 'laeuft');
});

test('Nach der Niederlage kann der zweite Spieler mit A dazukommen', () => {
  const z = run([A, null]);
  toete(z, z.spieler[0]);
  warte(z, VERLOREN_AB + 1, [LEER, null]);
  spielSchritt(z, [LEER, A]);
  assert.deepEqual([z.phase, z.spieler.length], ['laeuft', 2]);
});

test('Gleiche Eingaben ergeben auch nach einem neuen Run dasselbe Spiel', () => {
  let a = run(), b = run();
  for (let i = 0; i < 200; i++) {
    if (i === 5) for (const z of [a, b]) z.spieler.forEach((s) => toete(z, s));
    if (i === 90) b = JSON.parse(JSON.stringify(b));
    const e = [i % 20 === 0 ? A : LEER, LEER];
    spielSchritt(a, e); spielSchritt(b, e);
  }
  assert.equal(a.phase, 'laeuft');
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});

test('A und Start am Controller, 8BitDo über Bluetooth hat Start auf 11', () => {
  const lies = (id, mapping, taste) => {
    const buttons = Array.from({ length: 18 }, (_, i) => ({ pressed: i === taste }));
    const { a, start } = leseController({ index: 8, id, mapping, axes: [0, 0, 0, 0], buttons });
    return [a, start];
  };
  assert.deepEqual(lies('Xbox 360 Controller', 'standard', 0), [true, false]);
  assert.deepEqual(lies('Xbox 360 Controller', 'standard', 9), [false, true]);
  assert.deepEqual(lies('8BitDo (Vendor: 2dc8)', '', 11), [false, true]);
});

test('Die Pixelschrift kennt alle benutzten Zeichen', () => {
  assert.ok(kann('Diese Vorschau sperrt Controller. Öffne die Datei: 100 / 100 äöü -!?,'));
});
