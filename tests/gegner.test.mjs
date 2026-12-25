import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/gegner/index.js';
import { melde } from '../src/kern/systeme.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { schiesse } from '../src/kern/geschosse.js';
import { inWand } from '../src/kern/kollision.js';
import { LEER, stick } from '../src/kern/eingabe/format.js';
import { neuerZufall, zufall } from '../src/kern/zufall.js';
import { STAERKEN } from '../src/gegner/staerken.js';

const M = { x: 1280, y: 720 };
function spiel(waende = [], start = M) {
  const z = neuesSpiel(1);
  const welt = leererRaum();
  welt.start = start;
  welt.waende.push(...waende);
  z.run.nummer = 0;                    // bleibt so Level 1
  setzeWelt(z, welt);
  spielSchritt(z, [LEER, null]);
  return z;
}
const auf = (z, d) => { melde(z, 'stelleGegnerAuf', d); return z.gegner.at(-1); };
const warte = (z, n, e = LEER) => { for (let i = 0; i < n; i++) spielSchritt(z, [e, z.spieler[1] ? LEER : null]); };
const varianten = ['schlaeger', 'springer'].flatMap((art) => Object.keys(STAERKEN).map((staerke) => ({ art, staerke })));

test('Alle sechs Varianten treffen einen stehenden Spieler mit ihrem Schaden', () => {
  for (const v of varianten) {
    const z = spiel();
    const g = auf(z, { ...v, x: 1280, y: 450 });
    assert.equal(g.leben, STAERKEN[v.staerke].leben);
    let n = 0;
    while (z.spieler[0].leben === 100 && n++ < 400) warte(z, 1);
    assert.equal(z.spieler[0].leben, 100 - STAERKEN[v.staerke].schaden, JSON.stringify(v));
  }
});

test('Dem Ausholen kann man ausweichen', () => {
  const z = spiel();
  const g = auf(z, { art: 'schlaeger', staerke: 'mittel', x: 1280, y: 600 });
  while (g.zustand !== 'ausholen') warte(z, 1);
  while (g.zustand === 'ausholen') warte(z, 1, { ...LEER, bewegen: { x: 0, y: 1 } });
  assert.equal(z.spieler[0].leben, 100);
});

test('Gegner stehen still, bis sie auf dem Bildschirm sind', () => {
  const z = spiel();
  const g = auf(z, { ...varianten[0], x: 2300, y: 720 });
  warte(z, 120);
  assert.deepEqual([g.x, g.wach], [2300, false]);
  while (!g.wach) warte(z, 1, { ...LEER, bewegen: { x: 1, y: 0 } });
  assert.ok(Math.abs(g.x - z.kamera.x) <= 640);
  warte(z, 30);
  assert.ok(g.x < 2300);
});

// Zwei Räume nebeneinander, die Grenze liegt bei x = grenze. Der Spieler steht links.
function zweiRaeume(grenze, g) {
  const z = spiel(), welt = leererRaum(4000, 1440);
  welt.start = { x: 1280, y: 720 };
  welt.raeume = [{ id: 0, x: 40, y: 40, b: grenze - 40, h: 1360 }, { id: 1, x: grenze, y: 40, b: 3960 - grenze, h: 1360 }];
  setzeWelt(z, welt);
  spielSchritt(z, [LEER, null]);
  return { z, g: auf(z, { ...varianten[0], y: 720, ...g }) };
}

test('Im selben Gebiet kommen Gegner von bis zu 200 Pixel außerhalb, aus anderen Gebieten nicht', () => {
  const nah = zweiRaeume(3000, { x: 2060 }), fern = zweiRaeume(3000, { x: 2090 }), nebenan = zweiRaeume(2000, { x: 2060 });
  for (const { z } of [nah, fern, nebenan]) warte(z, 20);
  assert.ok(nah.g.wach && nah.g.x < 2060);
  assert.deepEqual([fern.g.wach, fern.g.x, nebenan.g.wach, nebenan.g.x], [false, 2090, false, 2060]);
  const oben = zweiRaeume(3000, { x: 1280, y: 170 }), zuHoch = zweiRaeume(3000, { x: 1280, y: 150 });
  for (const { z } of [oben, zuHoch]) warte(z, 5);
  assert.deepEqual([oben.g.wach, zuHoch.g.wach], [true, false]);
});

test('Ein Treffer weckt nur den Getroffenen', () => {
  const { z, g } = zweiRaeume(2000, { x: 2050, staerke: 'zaeh' }), anderer = auf(z, { ...varianten[0], x: 2050, y: 900 });
  schiesse(z, { x: 1400, y: 720, richtung: { x: 1, y: 0 }, team: 'spieler', schaden: 5, tempo: 900 });
  warte(z, 70);
  assert.ok(g.leben < g.maxLeben && g.wach && g.x < 2050);
  assert.deepEqual([anderer.wach, anderer.x], [false, 2050]);
});

test('Gegner finden um eine U-förmige Wand herum, auch durch einen engen Gang', () => {
  const u = [{ x: 1000, y: 560, b: 560, h: 30 }, { x: 1000, y: 260, b: 30, h: 300 }, { x: 1530, y: 260, b: 30, h: 300 }];
  const gang = [{ x: 40, y: 560, b: 1200, h: 30 }, { x: 1312, y: 560, b: 1208, h: 30 }];
  for (const waende of [u, gang]) {
    for (const v of varianten) {
      const z = spiel(waende, { x: 1280, y: 860 });
      const g = auf(z, { ...v, x: waende === u ? 1280 : 900, y: 520 });
      let n = 0;
      while (z.spieler[0].leben === 100 && n++ < 1500) { warte(z, 1); assert.ok(!inWand(z, g.x, g.y, g.radius - 1)); }
      assert.ok(z.spieler[0].leben < 100, `${JSON.stringify(v)} steckt bei ${g.x | 0},${g.y | 0}`);
    }
  }
});

test('Jagt den nächsten lebenden Spieler, tote werden ignoriert', () => {
  const z = neuesSpiel(1);
  spielSchritt(z, [LEER, LEER]);
  Object.assign(z.spieler[0], { x: 1000, y: 720 }); Object.assign(z.spieler[1], { x: 1700, y: 720 });
  spielSchritt(z, [LEER, LEER]);
  const g = auf(z, { ...varianten[0], x: 1300, y: 720 });
  warte(z, 20);
  assert.ok(g.x < 1300);
  z.spieler[0].tot = true;
  const x = g.x;
  warte(z, 20);
  assert.ok(g.x > x);
  z.spieler[1].tot = true;
  const steht = g.x;
  warte(z, 20);
  assert.equal(g.x, steht);
});

test('Gegnerplätze der Map werden besetzt', () => {
  const z = neuesSpiel(4);
  setzeWelt(z, { ...leererRaum(), gegnerplaetze: [{ x: 300, y: 300 }, { x: 500, y: 300, art: 'springer', staerke: 'zaeh' }] });
  spielSchritt(z, [LEER, null]);
  assert.equal(z.gegner.length, 2);
  assert.deepEqual([z.gegner[1].art, z.gegner[1].staerke], ['springer', 'zaeh']);
});

test('Bleibt wiederholbar, auch nach Speichern und Laden mitten im Kampf', () => {
  const start = () => {
    const z = neuesSpiel(9);
    const q = neuerZufall(2), w = leererRaum();
    for (let i = 0; i < 25; i++) w.waende.push({ x: 200 + zufall(q) * 2000, y: 200 + zufall(q) * 350, b: 60, h: 60 });
    w.gegnerplaetze = Array.from({ length: 20 }, (_, i) => ({ x: 750 + i * 55, y: 1000 }));
    setzeWelt(z, w);
    return z;
  };
  let a = start(), b = start();
  const q = neuerZufall(8);
  for (let i = 0; i < 700; i++) {
    const e = [{ ...LEER, bewegen: stick(zufall(q) * 2 - 1, zufall(q) * 2 - 1) }, null];
    a.spieler.forEach((s) => { s.leben = 100; }); b.spieler.forEach((s) => { s.leben = 100; });
    spielSchritt(a, e); spielSchritt(b, e);
    if (i % 97 === 0) b = JSON.parse(JSON.stringify(b));
  }
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});

test('80 Gegner in einer großen Map bleiben schnell genug', () => {
  const z = neuesSpiel(3), q = neuerZufall(1), w = leererRaum(8000, 6000);
  for (let i = 0; i < 400; i++) {
    const x = zufall(q) * 7800, y = zufall(q) * 5800;
    if (Math.abs(x - 4000) > 200 || Math.abs(y - 3000) > 200) w.waende.push({ x, y, b: 90, h: 90 });
  }
  w.gegnerplaetze = Array.from({ length: 80 }, (_, i) => ({ x: 3450 + (i % 10) * 120, y: 2700 + Math.floor(i / 10) * 80 }));
  setzeWelt(z, w);
  const t = performance.now();
  let schlimmster = 0;
  for (let i = 0; i < 600; i++) {
    z.spieler.forEach((s) => { s.leben = 100; });
    const a = performance.now();
    spielSchritt(z, [{ ...LEER, bewegen: { x: i % 200 < 100 ? 1 : -1, y: 0 } }, null]);
    schlimmster = Math.max(schlimmster, performance.now() - a);
  }
  const schnitt = (performance.now() - t) / 600;
  console.log(`Rechenzeit: im Schnitt ${schnitt.toFixed(2)} ms, höchstens ${schlimmster.toFixed(1)} ms`);
  assert.ok(schnitt < 8);
});

test('Hohe Einrichtung hält den Schlag auf, über niedrige schlägt er hinweg', () => {
  for (const [hoch, leben] of [[true, 100], [false, 85]]) {
    const z = spiel();
    z.run.nummer = 0;
    setzeWelt(z, { ...z.welt, startplaetze: [M, M], einrichtung: [{ art: 'x', x: 1280, y: 681, b: 100, h: 16, hoch }] });
    warte(z, 1);
    const g = auf(z, { art: 'schlaeger', staerke: 'mittel', x: 1280, y: 645 });
    Object.assign(g, { wach: true, zustand: 'ausholen', bis: z.schritt + 1, blick: { x: 0, y: 1 } });
    warte(z, 2);
    assert.equal(z.spieler[0].leben, leben, `hoch: ${hoch}`);
  }
});
