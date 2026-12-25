import test from 'node:test';
import assert from 'node:assert/strict';
import { leseController } from '../src/kern/eingabe/controller.js';

const pad = (index, id, mapping, axes) => ({ index, id, mapping, axes, buttons: [] });
const modelle = {
  standard: (x, y) => pad(0, 'Xbox 360 Controller (XInput)', 'standard', [0, 0, x, y]),
  playstation: (x, y, l2, r2) => pad(1, 'Wireless Controller', '', [0, 0, x, l2, r2, y]),
  xboxOhneStandard: (x, y, l2, r2) => pad(2, 'Gamepad', '', [0, 0, l2, x, y, r2]),
};

for (const [name, bau] of Object.entries(modelle)) {
  test(`${name}: Zielen in 360 Grad, L2 und R2 ändern nichts`, () => {
    assert.equal(leseController(bau(0, 0, -1, -1)).feuern, false);
    for (const [l2, r2] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) {
      for (let grad = 0; grad < 360; grad += 5) {
        const w = (grad * Math.PI) / 180;
        const { zielen } = leseController(bau(Math.cos(w), Math.sin(w), l2, r2));
        assert.ok(Math.abs(zielen.x - Math.cos(w)) < 0.01 && Math.abs(zielen.y - Math.sin(w)) < 0.01, `${grad} Grad`);
      }
    }
  });
}

test('Noch keine Werte gemeldet: Name entscheidet, Fahrt- und Zielrichtung stimmen', () => {
  assert.equal(leseController(pad(5, 'Wireless Controller', '', [0, 0, 0, 0, 0, 1])).zielen.y, 1);
  assert.equal(leseController(pad(6, 'Xbox Controller', '', [0, 0, 0, 0, 1, 0])).zielen.y, 1);
});

test('L1 und R1: Standard auf 4 und 5, 8BitDo über Bluetooth auf 6 und 7', () => {
  const lies = (id, mapping, anzahl, taste) => {
    const buttons = Array.from({ length: anzahl }, (_, i) => ({ pressed: i === taste }));
    const { schulterL, schulterR } = leseController({ index: 9, id, mapping, axes: [0, 0, 0, -1, -1, 0], buttons });
    return [schulterL, schulterR];
  };
  const bitdo = '8BitDo Ultimate 2 Wireless (Vendor: 2dc8 Product: 6012)';
  assert.deepEqual(lies(bitdo, '', 18, 6), [true, false]);
  assert.deepEqual(lies(bitdo, '', 18, 7), [false, true]);
  assert.deepEqual(lies(bitdo, '', 18, 4), [false, false]);
  assert.deepEqual(lies(bitdo, 'standard', 17, 4), [true, false]);
  assert.deepEqual(lies('Xbox 360 Controller', 'standard', 17, 5), [false, true]);
});

test('A, B, X und Y: Standard, 8BitDo über Bluetooth, PlayStation und unbekannte Controller', () => {
  const lies = (id, mapping, taste) => {
    const buttons = Array.from({ length: 18 }, (_, i) => ({ pressed: i === taste }));
    const e = leseController({ index: 8, id, mapping, axes: [0, 0, 0, -1, -1, 0], buttons });
    return ['aufheben', 'fertig', 'ablegen', 'geben'].filter((t) => e[t]).join();
  };
  const alle = (id, mapping) => [0, 1, 2, 3, 4].map((t) => lies(id, mapping, t));
  assert.deepEqual(alle('Xbox 360 Controller', 'standard'), ['aufheben', 'fertig', 'ablegen', 'geben', '']);
  assert.deepEqual(alle('8BitDo Ultimate 2 Wireless (Vendor: 2dc8)', ''), ['aufheben', 'fertig', '', 'ablegen', 'geben']);
  assert.deepEqual(alle('Sony DualSense (Vendor: 054c)', ''), ['ablegen', 'aufheben', 'fertig', 'geben', '']);
  assert.deepEqual(alle('Gamepad', ''), ['aufheben', 'aufheben', 'fertig', 'ablegen', '']);
});

test('Select: Standard auf 8, 8BitDo über Bluetooth auf 10', () => {
  const lies = (id, mapping) => Array.from({ length: 18 }, (_, taste) => taste).filter((taste) => {
    const buttons = Array.from({ length: 18 }, (_, i) => ({ pressed: i === taste }));
    return leseController({ index: 7, id, mapping, axes: [0, 0, 0, -1, -1, 0], buttons }).karte;
  });
  assert.deepEqual(lies('Xbox 360 Controller', 'standard'), [8]);
  assert.deepEqual(lies('8BitDo Ultimate 2 Wireless (Vendor: 2dc8)', ''), [10]);
});
