import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/gegner/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { melde } from '../src/kern/systeme.js';
import { friereEin } from '../src/kern/wirkungen.js';
import { LEER } from '../src/kern/eingabe/format.js';

test('Frost bremst Gegner beim Fahren, ihre Geschosse nicht', () => {
  const lauf = (art, anteil) => {
    const z = neuesSpiel(1);
    setzeWelt(z, leererRaum());
    spielSchritt(z, [LEER, null]);
    const { x, y } = z.welt.start;
    melde(z, 'stelleGegnerAuf', { x: x + 600, y, art, staerke: 'schwach' });
    const [g] = z.gegner;
    spielSchritt(z, [LEER, null]);
    if (anteil) friereEin(z, g, { anteil, dauer: 600 });
    const start = g.x;
    for (let i = 0; i < 30; i++) spielSchritt(z, [LEER, null]);
    const weg = start - g.x;
    let tempo = null;
    for (let i = 0; i < 400 && tempo === null; i++) { spielSchritt(z, [LEER, null]); tempo = z.geschosse[0]?.tempo ?? null; }
    return { weg, tempo };
  };
  for (const art of ['schlaeger', 'einzelschuetze']) {
    const normal = lauf(art, 0), kalt = lauf(art, 0.35);
    assert.ok(Math.abs(kalt.weg / normal.weg - 0.65) < 0.03, `${art}: ${kalt.weg} statt ${normal.weg}`);
    assert.equal(kalt.tempo, normal.tempo);
  }
  assert.equal(lauf('einzelschuetze', 0.35).tempo, 520);
});
