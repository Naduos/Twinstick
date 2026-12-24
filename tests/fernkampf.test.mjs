import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/gegner/index.js';
import { melde } from '../src/kern/systeme.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { inWand } from '../src/kern/kollision.js';
import { LEER, stick } from '../src/kern/eingabe/format.js';
import { neuerZufall, zufall } from '../src/kern/zufall.js';
import { FERNKAMPF, STAERKEN } from '../src/gegner/staerken.js';

const ARTEN = ['einzelschuetze', 'salvenschuetze', 'faecherschuetze', 'scharfschuetze'];
const varianten = ARTEN.flatMap((art) => Object.keys(FERNKAMPF).map((staerke) => ({ art, staerke })));

function spiel(waende = [], start = { x: 1280, y: 720 }) {
  const z = neuesSpiel(1), welt = leererRaum();
  welt.start = start;
  welt.waende.push(...waende);
  z.run.nummer = 0;                    // bleibt so Level 1
  setzeWelt(z, welt);
  spielSchritt(z, [LEER, null]);
  return z;
}
const auf = (z, d) => { melde(z, 'stelleGegnerAuf', d); return z.gegner.at(-1); };
const warte = (z, n, e = LEER) => { for (let i = 0; i < n; i++) spielSchritt(z, [e, null]); };
const weit = (z, g) => Math.hypot(g.x - z.spieler[0].x, g.y - z.spieler[0].y);

test('Werte wie beschlossen, langsamer als Nahkämpfer', () => {
  assert.deepEqual(Object.values(FERNKAMPF).map((s) => [s.leben, s.schaden]), [[20, 8], [35, 12], [70, 20]]);
  for (const s of Object.keys(FERNKAMPF)) assert.ok(FERNKAMPF[s].tempo < STAERKEN[s].tempo);
});

test('Alle zwölf Varianten treffen einen stehenden Spieler mit ihrem Schaden', () => {
  for (const v of varianten) {
    const z = spiel();
    const g = auf(z, { ...v, x: 1700, y: 720 });
    assert.equal(g.leben, FERNKAMPF[v.staerke].leben);
    let n = 0;
    while (z.spieler[0].leben === 100 && n++ < 400) warte(z, 1);
    const mal = v.art === 'scharfschuetze' ? 2 : 1;
    assert.equal(z.spieler[0].leben, 100 - FERNKAMPF[v.staerke].schaden * mal, JSON.stringify(v));
  }
});

test('Schussmuster: einer, drei nacheinander, fünf zugleich, ein sehr schneller', () => {
  const muster = (art) => {
    const z = spiel(), schritte = new Map();
    auf(z, { art, staerke: 'mittel', x: 1500, y: 720 });
    const alt = new Set();
    for (let i = 0; i < 130; i++) {
      z.spieler[0].leben = 100;
      warte(z, 1);
      for (const s of z.geschosse) if (!alt.has(s.id)) { alt.add(s.id); schritte.set(i, [...(schritte.get(i) ?? []), s]); }
    }
    return [...schritte.values()];
  };
  assert.equal(muster('einzelschuetze')[0].length, 1);
  assert.deepEqual(muster('salvenschuetze').slice(0, 3).map((s) => s.length), [1, 1, 1]);
  const f = muster('faecherschuetze')[0];
  assert.equal(new Set(f.map((s) => s.richtung.y.toFixed(2))).size, 5);
  assert.ok(muster('scharfschuetze')[0][0].tempo > 2 * f[0].tempo);
});

test('Kommen auf Schussweite heran und bleiben auf dem Bildschirm', () => {
  for (const v of varianten) {
    for (const [x, y] of [[1850, 720], [1280, 1070]]) {
      const z = spiel();
      const g = auf(z, { ...v, x, y });
      for (let i = 0; i < 400; i++) { z.spieler[0].leben = 100; warte(z, 1); }
      assert.ok(weit(z, g) > 150 && weit(z, g) < 565, `${JSON.stringify(v)} ${weit(z, g)}`);
      assert.ok(Math.abs(g.y - z.kamera.y) < 360 && Math.abs(g.x - z.kamera.x) < 640);
    }
  }
});

test('Weichen zurück, wenn man ihnen zu nah kommt, auch mit einer Wand im Rücken', () => {
  for (const v of varianten) {
    for (const waende of [[], [{ x: 1480, y: 500, b: 40, h: 440 }]]) {
      const z = spiel(waende);
      const g = auf(z, { ...v, x: 1400, y: 720 });
      const vorher = weit(z, g);
      for (let i = 0; i < 400; i++) { z.spieler[0].leben = 100; warte(z, 1); assert.ok(!inWand(z, g.x, g.y, g.radius - 1)); }
      assert.ok(weit(z, g) > vorher + 20, `${JSON.stringify(v)} ${weit(z, g)}`);
    }
  }
});

test('Dem Scharfschützen kann man nach dem Zielen ausweichen', () => {
  const z = spiel();
  const g = auf(z, { art: 'scharfschuetze', staerke: 'mittel', x: 1700, y: 720 });
  while (g.zustand !== 'zielen') warte(z, 1);
  while (z.schritt < g.bis - 18) warte(z, 1);
  warte(z, 60, { ...LEER, bewegen: { x: 0, y: 1 } });
  assert.equal(z.spieler[0].leben, 100);
});

test('Schießen nicht durch Wände, sondern fahren außen herum', () => {
  for (const v of varianten) {
    const z = spiel([{ x: 1400, y: 560, b: 40, h: 320 }]);
    const g = auf(z, { ...v, x: 1600, y: 720 });
    warte(z, 10);
    assert.equal(g.zustand, 'bewegen');
    let n = 0;
    while (z.spieler[0].leben === 100 && n++ < 1200) warte(z, 1);
    assert.ok(z.spieler[0].leben < 100, JSON.stringify(v));
  }
});

test('Bleibt wiederholbar, auch nach Speichern und Laden mitten im Kampf', () => {
  const start = () => {
    const z = neuesSpiel(9), w = leererRaum();
    w.gegnerplaetze = varianten.map((v, i) => ({ ...v, x: 750 + i * 90, y: 450 }));
    setzeWelt(z, w);
    return z;
  };
  let a = start(), b = start();
  const q = neuerZufall(8);
  for (let i = 0; i < 700; i++) {
    const e = [{ ...LEER, bewegen: stick(zufall(q) * 2 - 1, zufall(q) * 2 - 1) }, null];
    for (const z of [a, b]) z.spieler.forEach((s) => { s.leben = 100; });
    spielSchritt(a, e); spielSchritt(b, e);
    if (i % 97 === 0) b = JSON.parse(JSON.stringify(b));
  }
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});
