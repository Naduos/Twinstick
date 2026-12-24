import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/waffen/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { neuerGegner } from '../src/kern/schaden.js';
import { LEER, stick } from '../src/kern/eingabe/format.js';

const ziele = (w) => ({ ...LEER, zielen: stick(Math.cos(w), Math.sin(w)) });

test('Schießt dauerhaft 3 Mal pro Sekunde, auch ohne Taste und mit losgelassenem Stick', () => {
  const z = neuesSpiel(1);
  const ids = new Set();
  for (let i = 0; i < 600; i++) {
    spielSchritt(z, [i === 0 ? ziele(0) : LEER, null]);
    for (const g of z.geschosse) { ids.add(g.id); assert.ok(g.richtung.x > 0.99); }
  }
  assert.equal(ids.size, 30);
});

test('Trifft in allen Richtungen in Reichweite, dahinter nicht, 10 Schaden pro Treffer', () => {
  for (let grad = 0; grad < 360; grad += 15) {
    const w = (grad * Math.PI) / 180;
    for (const [abstand, trifft] of [[250, true], [760, false]]) {
      const z = neuesSpiel(grad);
      spielSchritt(z, [LEER, null]);
      const s = z.spieler[0];
      z.geschosse = [];
      const g = neuerGegner(z, { art: 'x', x: s.x + Math.cos(w) * abstand, y: s.y + Math.sin(w) * abstand, radius: 28, leben: 100 });
      for (let i = 0; i < 60; i++) spielSchritt(z, [ziele(w), null]);
      if (trifft) assert.ok(g.leben <= 80 && g.leben % 10 === 0, `${grad} Grad: ${g.leben}`);
      else assert.equal(g.leben, 100, `${grad} Grad`);
    }
  }
});

test('Streuung ist klein, aber vorhanden', () => {
  const z = neuesSpiel(5);
  const winkel = new Set();
  for (let i = 0; i < 1200; i++) {
    spielSchritt(z, [ziele(0), null]);
    for (const g of z.geschosse) winkel.add(Math.atan2(g.richtung.y, g.richtung.x) * 180 / Math.PI);
  }
  const alle = [...winkel];
  assert.ok(Math.max(...alle) > 1 && Math.min(...alle) < -1);
  assert.ok(alle.every((a) => Math.abs(a) < 2.5));
});

test('Tote Roboter schießen nicht', () => {
  const z = neuesSpiel(1);
  spielSchritt(z, [LEER, null]);
  z.spieler[0].tot = true;
  z.geschosse = [];
  for (let i = 0; i < 60; i++) spielSchritt(z, [LEER, null]);
  assert.equal(z.geschosse.length, 0);
});
