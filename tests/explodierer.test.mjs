import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/gegner/index.js';
import { melde } from '../src/kern/systeme.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { verletze } from '../src/kern/schaden.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { EXPLODIERER } from '../src/gegner/staerken.js';
import { maleWartende } from '../src/gegner/explosionen.js';
import { maleExplosionen } from '../src/kern/pixel/explosion.js';

function spiel(waende = [], start = { x: 1280, y: 720 }) {
  const z = neuesSpiel(1), welt = leererRaum();
  welt.start = start;
  welt.waende.push(...waende);
  z.run.nummer = 0;                    // bleibt so Level 1
  setzeWelt(z, welt);
  spielSchritt(z, [LEER, null]);
  return z;
}
const auf = (z, d) => { melde(z, 'stelleGegnerAuf', { art: 'explodierer', staerke: 'mittel', ...d }); return z.gegner.at(-1); };
const warte = (z, n, e = LEER) => { for (let i = 0; i < n; i++) spielSchritt(z, [e, null]); };
const bisZuenden = (z, g) => { let n = 0; while (g.zustand !== 'zuenden' && n++ < 400) warte(z, 1); assert.equal(g.zustand, 'zuenden'); };

test('Werte wie beschlossen', () => {
  assert.deepEqual(Object.values(EXPLODIERER).map((s) => [s.leben, s.schaden, s.tempo, s.reichweite / 52]),
    [[20, 20, 300, 2], [35, 30, 260, 2.5], [70, 45, 190, 3]]);
});

test('Bleibt stehen, wartet 0,7 Sekunden und trifft einen stehenden Spieler', () => {
  for (const staerke of Object.keys(EXPLODIERER)) {
    const z = spiel(), g = auf(z, { staerke, x: 1280, y: 450 });
    bisZuenden(z, g);
    const { x, y } = g;
    warte(z, 41);
    assert.deepEqual([g.x, g.y, z.spieler[0].leben, g.tot], [x, y, 100, false]);
    warte(z, 1);
    assert.equal(z.spieler[0].leben, 100 - EXPLODIERER[staerke].schaden);
    assert.equal(z.gegner.length, 0);
    warte(z, 60);
    assert.equal(z.explosionen.length, 0);
  }
});

test('Wer wegfährt, wird nicht getroffen, er explodiert trotzdem', () => {
  for (const staerke of Object.keys(EXPLODIERER)) {
    const z = spiel(), g = auf(z, { staerke, x: 1280, y: 450 });
    bisZuenden(z, g);
    warte(z, 45, { ...LEER, bewegen: { x: 0, y: 1 } });
    assert.deepEqual([z.gegner.length, z.explosionen.length, z.spieler[0].leben], [0, 1, 100], staerke);
  }
});

test('Abgeschossen explodiert er sofort und verletzt auch andere Gegner gleich stark', () => {
  const z = spiel(), g = auf(z, { x: 800, y: 400 });
  const nah = auf(z, { art: 'schlaeger', staerke: 'zaeh', x: 850, y: 400 });
  const rand = auf(z, { art: 'schlaeger', staerke: 'zaeh', x: 800, y: 545 });
  const fern = auf(z, { art: 'schlaeger', staerke: 'zaeh', x: 800, y: 200 });
  verletze(z, g, 999, z.spieler[0].id);
  warte(z, 1);
  assert.deepEqual([nah.leben, rand.leben, fern.leben], [70, 70, 100]);
});

test('Kettenreaktion: der nächste explodiert kurz danach', () => {
  const z = spiel(), a = auf(z, { x: 800, y: 400, staerke: 'schwach' });
  auf(z, { x: 880, y: 400, staerke: 'schwach' });
  const c = auf(z, { art: 'schlaeger', staerke: 'zaeh', x: 960, y: 400 });
  verletze(z, a, 999, z.spieler[0].id);
  warte(z, 5);
  assert.deepEqual([z.gegner.length, c.leben], [1, 100]);
  warte(z, 10);
  assert.equal(c.leben, 80);
});

// Ersatz für die Leinwand des Browsers: zählt nur, wie oft gemalt wird
function leinwandErsatz() {
  const ctx = {
    gemalt: 0, globalAlpha: 1, canvas: { width: 1280, height: 720 },
    getTransform: () => ({ a: 1, d: 1, e: 0, f: 0 }), setTransform() {}, save() {}, restore() {}, fillRect() {}, clearRect() {}, putImageData() {},
    createImageData: (b, h) => ({ data: new Uint8ClampedArray(b * h * 4) }),
    drawImage(bild, x, y, b, h) { assert.ok([x, y, b, h].every(Number.isFinite), `${[x, y, b, h]}`); ctx.gemalt++; },
  };
  return ctx;
}

test('Eine Kettenreaktion lässt sich in jeder Stärke und in jedem Schritt malen', (t) => {
  const vorher = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: leinwandErsatz }) };
  t.after(() => { globalThis.document = vorher; });
  for (const staerke of Object.keys(EXPLODIERER)) {
    const z = spiel(), a = auf(z, { x: 800, y: 400, staerke });
    auf(z, { x: 880, y: 400, staerke }).leben = 1;       // die erste Explosion zerstört ihn sicher
    verletze(z, a, 999, z.spieler[0].id);
    let gewartet = 0;
    for (let n = 0; n < 60; n++) {
      warte(z, 1);
      const ctx = leinwandErsatz();
      maleWartende(ctx, z);
      maleExplosionen(ctx, z, { links: 0, oben: 0 });
      if (z.explosionen.some((e) => !e.knall)) { gewartet++; assert.ok(ctx.gemalt >= 3); }
    }
    assert.ok(gewartet > 0, staerke);
    assert.equal(z.explosionen.length, 0);
  }
});

test('Wände schützen', () => {
  const z = spiel([{ x: 1200, y: 640, b: 160, h: 20 }]), g = auf(z, { x: 1280, y: 600 });
  verletze(z, g, 999, null);
  warte(z, 3);
  assert.equal(z.spieler[0].leben, 100);
});

test('Explodiert auch, wenn kein Spieler mehr lebt, und bleibt nach Speichern und Laden gleich', () => {
  let z = spiel();
  const g = auf(z, { x: 1280, y: 450 });
  bisZuenden(z, g);
  z.spieler[0].tot = true;
  z = JSON.parse(JSON.stringify(z));
  warte(z, 42);
  assert.deepEqual([z.gegner.length, z.explosionen.length], [0, 1]);
});

test('Zerstört Einrichtung, auch hinter anderer Einrichtung', () => {
  const kiste = (y) => ({ art: 'kiste', x: 1400, y, b: 56, h: 56, hoch: true, haelt: 'schwer' });
  const z = spiel();
  setzeWelt(z, { ...z.welt, start: { x: 700, y: 720 }, einrichtung: [kiste(460), kiste(400), kiste(1000)] });
  warte(z, 1);
  const g = auf(z, { x: 1400, y: 540 });
  verletze(z, g, g.leben, z.spieler[0].id);
  warte(z, 3);
  assert.deepEqual([z.einrichtung.map((d) => d.y), z.truemmer.length], [[1000], 2]);
});

test('Gegner fahren um Einrichtung herum', () => {
  const z = spiel();
  setzeWelt(z, { ...z.welt, start: { x: 1280, y: 900 }, einrichtung: [{ art: 'regal', x: 1235, y: 700, b: 400, h: 50, hoch: false }] });
  warte(z, 1);
  z.spieler[0].leben = 1e6;
  const g = auf(z, { x: 1235, y: 560 });
  bisZuenden(z, g);
  assert.ok(g.y > 725, `${g.y}`);
});
