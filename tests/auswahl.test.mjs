import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/waffen/index.js';
import { wuerfleRun } from '../src/kern/auswahl.js';
import { BASIS, biom } from '../src/kern/biome.js';
import { PLATZHALTER, boss, bossMitNummer, neueArena } from '../src/kern/bosse.js';
import { rekorde } from '../src/kern/rekorde.js';
import { SIEG_NACH, STATIONEN, bossStation, naechsteStation, station } from '../src/kern/run.js';
import { schreibe } from '../src/kern/speicher.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { LEER } from '../src/kern/eingabe/format.js';

// Die Tests bauen aufeinander auf: Nach und nach kommen Bosse und Biome dazu, wie später im Spiel.
const RUNS = Array.from({ length: 300 }, (_, i) => i * 7919);
const alle = () => RUNS.map(wuerfleRun);
const verschiedene = (werte) => [...new Set(werte.map(String))].sort();
const neuerBoss = (sorte, wo) => boss(sorte, {
  name: sorte, arena: () => leererRaum(), aufstellen: (z) => neuerGegner(z, { art: sorte, x: 300, y: 300, radius: 20, leben: 10 }), ...wo,
});
const laufe = (z, n) => { for (let i = 0; i < n; i++) spielSchritt(z, [LEER, LEER]); };
function vorBoss(nummer) {
  const z = neuesSpiel(3);
  laufe(z, 1);
  z.phase = 'laeuft';
  z.run.nummer = nummer - 1;
  setzeWelt(z, neueArena(z));
  laufe(z, 1);
  return z;
}
const besiege = (z) => { for (const g of [...z.gegner]) verletze(z, g, 1e6, z.spieler[0].id); };

test('Ganz ohne Bosse steht überall der Platzhalter', () => {
  assert.deepEqual(wuerfleRun(1), { biome: [BASIS, BASIS, BASIS], bosse: [PLATZHALTER, PLATZHALTER, PLATZHALTER], endboss: null });
});

test('Nur die Basis: erst beide Bosse in zufälliger Reihenfolge, dann einer davon noch einmal', () => {
  neuerBoss('a', { abschnitt: 1 });              // so melden sich die Bosse der Basis bis Paket 6.1 an
  neuerBoss('b', { biom: BASIS, nummer: 2 });
  assert.deepEqual(verschiedene(alle().map((r) => r.bosse)), ['a,b,a', 'a,b,b', 'b,a,a', 'b,a,b']);
  assert.deepEqual([1, 2, 3].map((n) => bossMitNummer(n)), ['a', 'b', PLATZHALTER]);
});

test('Gleicher Startwert, gleicher Run', () => {
  for (const s of RUNS.slice(0, 20)) assert.deepEqual(neuesSpiel(s).run, neuesSpiel(s).run);
});

test('Ein Biom: Es kommt an zweiter oder dritter Stelle, ohne eigenen Boss mit einem aus der Basis', () => {
  biom('eins', { map: () => leererRaum() });
  assert.throws(() => biom('eins', {}), /schon/);
  assert.throws(() => biom(BASIS, {}), /schon/);
  assert.deepEqual(verschiedene(alle().map((r) => r.biome)), ['basis,basis,eins', 'basis,eins,basis']);
  for (const { bosse } of alle()) assert.ok(bosse.every((b) => 'ab'.includes(b)) && bosse[0] !== bosse[1]);
});

test('Zwei Biome: beide kommen in zufälliger Reihenfolge, jedes mit einem seiner Bosse', () => {
  biom('zwei', { map: () => leererRaum() });
  neuerBoss('e1', { biom: 'eins' }); neuerBoss('e2', { biom: 'eins' }); neuerBoss('z1', { biom: 'zwei' });
  assert.deepEqual(verschiedene(alle().map((r) => r.biome)), ['basis,eins,zwei', 'basis,zwei,eins']);
  const erlaubt = { [BASIS]: ['a', 'b'], eins: ['e1', 'e2'], zwei: ['z1'] };
  for (const [name, bosse] of Object.entries(erlaubt)) {
    assert.deepEqual(verschiedene(alle().map((r) => r.bosse[r.biome.indexOf(name)])), bosse);
  }
  const z = neuesSpiel(5);
  z.run.nummer = 4;
  assert.deepEqual([station(z).biom, naechsteStation(z).biom], [BASIS, z.run.biome[1]]);
});

test('Ohne Endboss ist nach Boss 3 Schluss, mit Endboss geht es danach zu ihm', () => {
  const ohne = vorBoss(bossStation(3));
  assert.deepEqual([station(ohne).letzte, naechsteStation(ohne)], [true, null]);

  schreibe('rekorde', { allein: { zeit: 100, station: 12, besiegt: 5 }, stationen: 12 });
  assert.equal(rekorde().allein.zeit, 100);
  neuerBoss('ende1', { endboss: true, nummer: 1 }); neuerBoss('ende2', { endboss: true, nummer: 2 });
  assert.throws(() => neuerBoss('beides', { endboss: true, biom: BASIS }), /entweder/);
  assert.deepEqual(rekorde().allein, { zeit: null, station: 12, besiegt: 5 });
  assert.deepEqual(verschiedene(alle().map((r) => r.endboss)), ['ende1', 'ende2']);
  assert.equal(bossMitNummer(2, true), 'ende2');

  const z = vorBoss(bossStation(3));
  assert.equal(z.boss.sorte, z.run.bosse[2]);
  besiege(z);
  laufe(z, SIEG_NACH + 5);
  assert.deepEqual([z.phase, station(z).letzte, naechsteStation(z).endboss], ['laeuft', false, true]);
  setzeWelt(z, neueArena(z));
  laufe(z, 1);
  assert.deepEqual([z.run.nummer, z.boss.sorte, z.run.gilt, station(z).letzte], [STATIONEN, z.run.endboss, true, true]);
  assert.equal(z.spieler[0].slots.standardwaffe.plaetze, 5);      // der Endboss ist kein eigener Abschnitt
  besiege(z);
  laufe(z, SIEG_NACH + 1);
  assert.equal(z.phase, 'gewonnen');
});
