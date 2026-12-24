// Ein Biom bringt eigene Gegner und Geräusche mit, ohne dass jemand gemeinsame Dateien ändert.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/gegner/index.js';
import { biom } from '../src/kern/biome.js';
import { alleArten, artVon, artenIn, gegnerArt } from '../src/kern/gegner/arten.js';
import { jage } from '../src/kern/gegner/verhalten.js';
import { eck, geraeusche } from '../src/kern/klaenge.js';
import { verletze } from '../src/kern/schaden.js';
import { schiesse } from '../src/kern/geschosse.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { melde, system } from '../src/kern/systeme.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { neuerBeobachter } from '../src/klang/beobachten.js';
import { TOENE, alleToene, tonVon } from '../src/klang/toene.js';

const staerken = Object.fromEntries(['schwach', 'mittel', 'zaeh'].map((s) => [s, { leben: 40, schaden: 10, tempo: 100, radius: 20 }]));
const vorher = alleArten();
for (const name of ['testtierA', 'testtierB']) gegnerArt({ name, biom: 'testbiom', staerken, neu() {}, handle: jage, malePixel() {} });
geraeusche({ testtierA: { laut: 0.1, schichten: [eck(400, 100, 0.1, 2, 0.5)] }, testtierATod: { laut: 0.1, schichten: [eck(200, 50, 0.1, 2, 0.5)] }, testruf: { laut: 0.1, schichten: [eck(300, 90, 0.1, 2, 0.5)] } });
biom('testbiom', { map: leererRaum });
biom('leeresbiom', { map: leererRaum });

const gehoert = [];
const b = neuerBeobachter((name, wie) => { assert.ok(tonVon(name), name); gehoert.push({ name, ...wie }); });
system({ name: 'horcher', reihenfolge: 1000, bei: b.bei, schritt: b.schritt });

function imBiom(name, nummer = 5) {
  const z = neuesSpiel(1);
  z.run.biome = ['basis', name, name];
  z.run.nummer = nummer - 1;
  setzeWelt(z, leererRaum());
  spielSchritt(z, [LEER, null]);
  z.gegner = [];
  return z;
}
const stelleViele = (z) => { for (let i = 0; i < 60; i++) melde(z, 'stelleGegnerAuf', { x: 1280, y: 300 }); return new Set(z.gegner.map((g) => g.art)); };

test('Ohne Angabe kommen nur Gegner des eigenen Bioms, in der Basis nie fremde', () => {
  assert.deepEqual([...stelleViele(imBiom('testbiom'))].sort(), ['testtierA', 'testtierB']);
  assert.deepEqual([...stelleViele(imBiom('testbiom', 1))].sort(), vorher.toSorted());
});

test('Ein Biom ohne eigene Gegner und der Endboss bekommen die der Basis', () => {
  assert.deepEqual(artenIn('leeresbiom'), vorher);
  assert.deepEqual(artenIn(null), vorher);
  assert.deepEqual([...stelleViele(imBiom('leeresbiom'))].sort(), vorher.toSorted());
});

test('Gegner eines Bioms steigen genauso mit und fahren von selbst los', () => {
  const z = imBiom('testbiom', 11), [s] = z.spieler;
  melde(z, 'stelleGegnerAuf', { x: s.x + 300, y: s.y, art: 'testtierA', staerke: 'mittel' });
  const g = z.gegner[0], x = g.x;
  assert.ok(Math.abs(g.leben - 40 * 2.6) < 1e-9 && Math.abs(g.schaden - 13.2) < 1e-9);
  for (let i = 0; i < 20; i++) spielSchritt(z, [LEER, null]);
  assert.ok(g.wach && g.x < x);
});

test('Eigene Geräusche für Schuss, Tod und alles andere', () => {
  const z = imBiom('testbiom'), [s] = z.spieler;
  melde(z, 'stelleGegnerAuf', { x: s.x + 300, y: s.y, art: 'testtierA', staerke: 'mittel' });
  melde(z, 'stelleGegnerAuf', { x: s.x - 300, y: s.y, art: 'testtierB', staerke: 'mittel' });
  const [a, c] = z.gegner;
  gehoert.length = 0;
  schiesse(z, { x: a.x, y: a.y, richtung: { x: 0, y: 1 }, team: 'gegner', schaden: 1, tempo: 100, von: a.id });
  spielSchritt(z, [LEER, null]);
  verletze(z, a, 999);
  verletze(z, c, 999);
  melde(z, 'geraeusch', { name: 'testruf', x: 5, y: 6 });
  const namen = gehoert.map((g) => g.name);
  for (const n of ['testtierA', 'testtierATod', 'gegnerZerstoert', 'testruf']) assert.equal(namen.filter((o) => o === n).length, 1, n);
  assert.deepEqual(gehoert.at(-1), { name: 'testruf', x: 5, y: 6 });
  assert.ok(alleToene().includes('testruf') && !TOENE.testruf);
});

test('Doppelte Namen fallen sofort auf', () => {
  assert.throws(() => gegnerArt({ name: 'schlaeger' }));
  assert.throws(() => geraeusche({ testruf: {} }));
});

test('Jede Art sagt, wie sie in Türräumen auftaucht, ohne Angabe per Teleport', () => {
  const wie = (art) => artVon({ art }).auftritt;
  assert.deepEqual(['schlaeger', 'springer', 'explodierer', 'einzelschuetze', 'testtierA'].map(wie), [['luke'], ['decke'], ['luke', 'decke'], ['teleport'], ['teleport']]);
});
