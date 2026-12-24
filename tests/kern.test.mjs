import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { setzeWelt, leererRaum } from '../src/kern/welt.js';
import { inWand } from '../src/kern/kollision.js';
import { neuerZufall, zufall } from '../src/kern/zufall.js';
import { LEER, stick } from '../src/kern/eingabe/format.js';
import { RAND, SICHT_B, SICHT_H } from '../src/kern/werte.js';

const fahr = (x, y) => ({ ...LEER, bewegen: { x, y } });
const zufaellig = (q) => ({ ...LEER, bewegen: stick(zufall(q) * 2 - 1, zufall(q) * 2 - 1), zielen: stick(zufall(q) * 2 - 1, zufall(q) * 2 - 1) });

test('Fahren und Zielen gehen in alle 360 Grad gleich schnell', () => {
  for (let grad = 0; grad < 360; grad++) {
    const w = (grad * Math.PI) / 180;
    const e = { ...LEER, bewegen: stick(Math.cos(w), Math.sin(w)), zielen: stick(Math.cos(w), Math.sin(w)) };
    const z = neuesSpiel(1);
    spielSchritt(z, [LEER, null]);
    const s = z.spieler[0], x = s.x, y = s.y;
    for (let i = 0; i < 30; i++) spielSchritt(z, [e, null]);
    const diff = (a) => Math.abs(((a - w + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    assert.ok(diff(Math.atan2(s.y - y, s.x - x)) < 0.002, `Fahrt ${grad}`);
    assert.ok(diff(Math.atan2(s.ziel.y, s.ziel.x)) < 0.002, `Ziel ${grad}`);
    assert.ok(Math.abs(Math.hypot(s.x - x, s.y - y) - 190) < 0.5, `Tempo ${grad}`);
  }
});

test('Halber Ausschlag fährt langsamer, Totzone steht still', () => {
  assert.deepEqual(stick(0.1, 0.1), { x: 0, y: 0 });
  const halb = stick(0.5, 0).x;
  assert.ok(halb > 0.3 && halb < 0.6);
});

test('Gleicher Startwert und gleiche Eingaben ergeben dasselbe Spiel, auch nach Speichern', () => {
  let a = neuesSpiel(7), b = neuesSpiel(7);
  const q = neuerZufall(3);
  for (let i = 0; i < 1000; i++) {
    const e = [zufaellig(q), i > 50 ? zufaellig(q) : null];
    spielSchritt(a, e); spielSchritt(b, e);
    if (i === 500) b = JSON.parse(JSON.stringify(b));
  }
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});

test('Niemand verlässt den Bildschirm oder steckt in Wänden, auch bei vielen Wänden', () => {
  for (let lauf = 0; lauf < 20; lauf++) {
    const z = neuesSpiel(lauf), q = neuerZufall(lauf + 100);
    const welt = leererRaum(4000, 3000);
    for (let i = 0; i < 150; i++) {
      const w = { x: zufall(q) * 3800, y: zufall(q) * 2800, b: 40 + zufall(q) * 160, h: 40 + zufall(q) * 160 };
      if (Math.abs(w.x + 80 - 2000) > 300 || Math.abs(w.y + 80 - 1500) > 300) welt.waende.push(w);
    }
    setzeWelt(z, welt);
    let e = [LEER, LEER];
    for (let i = 0; i < 3000; i++) {
      if (i % 40 === 0) e = [zufaellig(q), zufaellig(q)];
      spielSchritt(z, e);
      for (const s of z.spieler) {
        assert.ok(Math.abs(s.x - z.kamera.x) <= SICHT_B / 2 - s.radius && Math.abs(s.y - z.kamera.y) <= SICHT_H / 2 - s.radius, `Bild ${lauf}/${i}`);
        assert.ok(!inWand(z, s.x, s.y, s.radius - 1), `Wand ${lauf}/${i}`);
      }
    }
  }
});

test('Am Rand wird nur gestoppt, wer sich entfernt, niemand wird mitgezogen', () => {
  const z = neuesSpiel(1);
  for (let i = 0; i < 600; i++) spielSchritt(z, [LEER, fahr(1, 0)]);
  const [a, b] = z.spieler;
  assert.equal(b.x - a.x, SICHT_B - 2 * RAND);
  const ax = a.x;
  for (let i = 0; i < 60; i++) spielSchritt(z, [LEER, fahr(1, 0)]);
  assert.equal(a.x, ax);
  for (let i = 0; i < 20; i++) spielSchritt(z, [fahr(1, 0), fahr(1, 0)]);
  assert.ok(a.x > ax + 100);
});

test('Allein spielen: Kamera folgt einem Spieler', () => {
  const z = neuesSpiel(1);
  for (let i = 0; i < 30; i++) spielSchritt(z, [fahr(1, 0), null]);
  assert.equal(z.kamera.x, z.spieler[0].x);
});
