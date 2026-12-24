import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/level/index.js';
import { DUNKEL, ausgangsaufzug } from '../src/level/abfahrt.js';
import { dunkelheit, lampen } from '../src/level/abfahrtbild.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { LEER } from '../src/kern/eingabe/format.js';

const zwei = [LEER, LEER];
const stelle = (o, x, y) => { o.x = o.altX = x; o.y = o.altY = y; };
const mitte = (r) => [r.x + r.b / 2, r.y + r.h / 2];

// Beide Spieler stehen im Aufzug, es gibt keine Gegner, und der Kampf im letzten Raum ist vorbei.
function spiel(eingaben = zwei) {
  const z = neuesSpiel(1);
  spielSchritt(z, eingaben);
  const a = ausgangsaufzug(z), [x, y] = mitte(a);
  for (const t of z.tuerraeume) t.zustand = 'frei';
  z.spieler.forEach((s, i) => stelle(s, x + (i ? 40 : -40), y));
  return { z, a, x, y };
}
const laufe = (z, n, eingaben = zwei) => { for (let i = 0; i < n; i++) spielSchritt(z, eingaben); };
const farben = (z, a) => lampen(z, a).map((l) => l.art);

test('Beide im Aufzug: neue Map, Level 2, beide am Start', () => {
  const { z } = spiel();
  const alt = z.welt;
  assert.equal(z.level.nummer, 1);
  laufe(z, DUNKEL + 1);
  assert.equal(z.welt, alt);
  assert.equal(dunkelheit(z), 1);
  laufe(z, 1);
  assert.notEqual(z.welt, alt);
  assert.notDeepEqual(z.welt.raeume, alt.raeume);
  assert.equal(z.level.nummer, 2);
  assert.equal(z.level.abfahrt, null);
  for (const s of z.spieler) assert.ok(Math.abs(s.x - z.welt.start.x) < 60 && s.y === z.welt.start.y);
  assert.ok(dunkelheit(z) > 0.9);
  laufe(z, 60);
  assert.equal(dunkelheit(z), 0);
});

test('Einer allein reicht nicht, außer der andere ist tot', () => {
  const { z, a } = spiel();
  const [x, y] = mitte(z.welt.raeume.find((r) => r.id === a.raum));
  stelle(z.spieler[1], x, y);
  laufe(z, 5);
  assert.equal(z.level.abfahrt, null);
  assert.deepEqual(farben(z, a), ['lampeAn', 'lampeAus']);
  verletze(z, z.spieler[1], 1000);
  assert.deepEqual(farben(z, a), ['lampeAn']);
  laufe(z, DUNKEL + 3);
  assert.equal(z.level.nummer, 2);
  assert.equal(z.spieler[1].leben, 50);
});

test('Allein geht es auch', () => {
  const { z } = spiel([LEER, null]);
  laufe(z, DUNKEL + 3, [LEER, null]);
  assert.equal(z.level.nummer, 2);
});

test('Ein Gegner im letzten Raum, in der Tür oder im Aufzug hält auf, einer woanders nicht', () => {
  const { z, a } = spiel();
  const g = neuerGegner(z, { art: 'puppe', x: 0, y: 0, radius: 20, leben: 10 });
  for (const r of [z.welt.raeume.find((r) => r.id === a.raum), a.tuer, a]) {
    stelle(g, ...mitte(r));
    laufe(z, 2);
    assert.equal(z.level.abfahrt, null);
    assert.deepEqual(farben(z, a), ['lampeRot', 'lampeRot']);
  }
  stelle(g, ...mitte(z.welt.raeume.find((r) => r.id !== a.raum)));
  assert.deepEqual(farben(z, a), ['lampeAn', 'lampeAn']);
  laufe(z, 1);
  assert.notEqual(z.level.abfahrt, null);
});

test('Während der Abfahrt kommt niemand hinaus und niemand wird verletzt', () => {
  const { z, a } = spiel();
  laufe(z, 1);
  const raus = [[-1, 0], [0, -1], [1, 0], [0, 1]][a.seite];
  const zurTuer = zwei.map((e) => ({ ...e, bewegen: { x: raus[0], y: raus[1] } }));
  const gegner = neuerGegner(z, { art: 'puppe', x: 0, y: 0, radius: 20, leben: 1000 });
  for (let i = 0; i < DUNKEL - 1; i++) {
    laufe(z, 1, zurTuer);
    verletze(z, gegner, 1, z.spieler[0].id);          // eigener Treffer verkürzt den Schutz nicht
    for (const s of z.spieler) {
      assert.equal(verletze(z, s, 50), false);
      assert.ok(s.x > a.x && s.x < a.x + a.b && s.y > a.y && s.y < a.y + a.h);
    }
  }
});
