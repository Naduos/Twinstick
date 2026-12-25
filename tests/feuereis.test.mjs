import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/gegner/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { melde } from '../src/kern/systeme.js';
import { friereEin } from '../src/kern/wirkungen.js';
import { eismenge, feuerstaerke } from '../src/kern/wirkungsbild.js';
import { PIXEL } from '../src/kern/pixel/bilder.js';
import { lodere, speise } from '../src/kern/pixel/feuer.js';
import { kruste } from '../src/kern/pixel/raureif.js';
import { BREIT, neueSchicht, richteAus } from '../src/kern/pixel/schicht.js';
import { umrissAus } from '../src/kern/pixel/umriss.js';

const stapel = (...schaden) => ({ stapel: schaden.map((s) => ({ schaden: s })) });

test('Mehr Stapel, mehr Feuer, bis zu einer Obergrenze', () => {
  const eins = feuerstaerke(stapel(10)), drei = feuerstaerke(stapel(10, 10, 10));
  assert.ok(eins > 0 && eins < drei && drei < 1);
  assert.equal(feuerstaerke(stapel(...Array(6).fill(10))), 1);
  assert.equal(feuerstaerke(stapel(...Array(40).fill(10))), 1);
  assert.ok(feuerstaerke(stapel(10, 2.5, 2.5)) < feuerstaerke(stapel(10, 10)));       // weitere Treffer eines Fächers
});

test('Feuer lodert nach oben und geht von selbst aus', () => {
  const s = neueSchicht(), stelle = { x: 100 * PIXEL, y: 100 * PIXEL, radius: 18, staerke: 1 };
  for (let n = 0; n < 40; n++) { lodere(s, n); speise(s, [stelle], n); }
  assert.ok(s.warm.x1 >= 0 && s.warm.y0 < 94 && s.warm.y1 < 110);
  for (let n = 40; n < 200; n++) lodere(s, n);
  assert.equal(s.warm.x1, -1);
  assert.ok(s.feld.every((w) => w === 0));
});

test('Feuer bleibt in der Welt stehen, wenn die Kamera weiterfährt', () => {
  const s = neueSchicht();
  richteAus(s, 0, 0);
  const wo = (x, y) => (y - s.oy) * BREIT + x - s.ox;
  s.feld[wo(200, 150)] = 0.5; s.warm = { x0: 200 - s.ox, y0: 150 - s.oy, x1: 200 - s.ox, y1: 150 - s.oy };
  assert.ok(richteAus(s, 150 * PIXEL, 60 * PIXEL));
  assert.equal(s.feld[wo(200, 150)], 0.5);
  assert.deepEqual(s.warm, { x0: 200 - s.ox, y0: 150 - s.oy, x1: 200 - s.ox, y1: 150 - s.oy });
  richteAus(s, 5000, 5000);
  assert.equal(s.warm.x1, -1);
});

test('Raureif wächst mit der Menge und lässt die Mitte frei', () => {
  const n = 40, deckt = new Uint8Array(n * n);
  for (let i = 0; i < n * n; i++) if (Math.hypot((i % n) - 20, Math.floor(i / n) - 20) < 11) deckt[i] = 1;
  const maske = umrissAus(n, deckt), zaehle = (voll) => { const da = new Set(); kruste((a, b) => da.add(b * n + a), maske, 11 * PIXEL, voll, 3, 20); return da.size; };
  assert.ok(zaehle(0.3) < zaehle(0.7) && zaehle(0.7) < zaehle(1));
  assert.ok(zaehle(1) < deckt.reduce((a, b) => a + b, 0) * 0.9);
  assert.equal(umrissAus(n, new Uint8Array(n * n)), null);
});

test('Raureif kommt nur von Frost, nicht von allem, was bremst', () => {
  const z = neuesSpiel(1);
  spielSchritt(z, [null, null]);
  melde(z, 'stelleGegnerAuf', { x: 500, y: 500, art: 'schlaeger', staerke: 'mittel' });
  const [g] = z.gegner;
  friereEin(z, g, { anteil: 0.35, dauer: 200, eis: false });
  z.schritt += 50;
  assert.equal(eismenge(z, g.frost), 0);
  friereEin(z, g, { anteil: 0.2, dauer: 100 });
  friereEin(z, g, { anteil: 0.35, dauer: 400, eis: false });
  assert.equal(g.frost.anteil, 0.35);
  z.schritt += 50;
  assert.equal(eismenge(z, g.frost), 1);
  friereEin(z, g, { anteil: 0.2, dauer: 100 });               // noch einmal getroffen: Das Eis wächst nicht von vorn
  assert.equal(eismenge(z, g.frost), 1);
  z.schritt += 100;
  assert.equal(eismenge(z, g.frost), 0);
  assert.ok(g.frost.bis > z.schritt);
});
