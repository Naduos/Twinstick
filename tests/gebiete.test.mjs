import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import '../src/roboter/index.js';
import '../src/gegner/index.js';
import '../src/level/index.js';
import '../src/anzeige/index.js';
import { gegnerInSicht } from '../src/anzeige/erkundung.js';
import { MASS, neueKarte } from '../src/anzeige/karte.js';
import { neueBasis } from '../src/level/basis.js';
import { ausserhalb, neueBiomMap } from '../src/level/biome.js';
import { raumLeer } from '../src/level/abfahrt.js';
import { sucheStellen } from '../src/level/gegnerplaetze.js';
import { alleBiome, biom } from '../src/kern/biome.js';
import { alleGebiete, gebieteBei, imGebiet } from '../src/kern/gebiete.js';
import { neuerGegner } from '../src/kern/schaden.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { setzeWelt } from '../src/kern/welt.js';
import { neuerZufall } from '../src/kern/zufall.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { probewelt } from './probebiom.mjs';

// Die echten Biome, sobald es sie gibt
const ordner = new URL('../src/', import.meta.url);
for (const d of readdirSync(ordner)) if (/^biom\d+$/.test(d) && existsSync(new URL(`${d}/index.js`, ordner))) await import(`../src/${d}/index.js`);
const echte = alleBiome();

// Zwei Winkel, die ineinandergreifen: Ihre umgebenden Rechtecke überlappen sich, sie selbst nicht.
const A = [{ x: 40, y: 40, b: 1200, h: 400 }, { x: 40, y: 440, b: 400, h: 960 }];
const B = [{ x: 440, y: 1000, b: 2080, h: 400 }, { x: 1240, y: 40, b: 1280, h: 960 }];
biom('winkel', { map: (z, station, hilfe) => ({ ...probewelt(station, hilfe), raeume: [{ id: 0, stuecke: A }, { id: 1, stuecke: B }], gegnerplaetze: [], tuerraeume: [] }) });
const stationVon = (name, levelImRun = 4) => ({ biom: name, levelImRun, abschnitt: levelImRun < 7 ? 2 : 3, level: ((levelImRun - 1) % 3) + 1 });

function spiel(welt, ...orte) {
  const z = neuesSpiel(3), eingaben = [LEER, orte.length > 1 ? LEER : null];
  setzeWelt(z, welt);
  spielSchritt(z, eingaben);
  z.gegner = [];
  orte.forEach((p, i) => Object.assign(z.spieler[i], { x: p.x, y: p.y, altX: p.x, altY: p.y }));
  return z;
}
const gegner = (z, x, y) => neuerGegner(z, { art: 'puppe', x, y, radius: 28, leben: 100 });
const ids = (z) => gegnerInSicht(z).map((g) => g.id);

test('Rote Punkte richten sich nach der echten Form, nicht nach dem Rechteck darum', () => {
  const welt = neueBiomMap(neuesSpiel(1), stationVon('winkel'));
  assert.deepEqual([welt.raeume[0].x, welt.raeume[0].y, welt.raeume[0].b, welt.raeume[0].h], [40, 40, 1200, 1360]);
  const z = spiel(welt, { x: 900, y: 200 }), a = gegner(z, 200, 1200), b = gegner(z, 800, 1200);
  assert.deepEqual(ids(z), [a.id, b.id]);          // die Räume gehen offen ineinander über, und b ist im Bild
  z.kamera.x = 9000;                                // weit weg zählt nur noch der eigene Raum
  assert.deepEqual(ids(z), [a.id]);
  z.spieler[0].x = 1800;
  assert.deepEqual(ids(z), [b.id]);
});

test('Die Karte zeigt aneinandergrenzende Gebiete in ihrer Form', () => {
  const { b, felder } = neueKarte(neueBiomMap(neuesSpiel(1), stationVon('winkel')));
  const wer = (x, y) => felder[Math.floor(y / MASS) * b + Math.floor(x / MASS)]?.map((w) => w.raum?.id);
  assert.deepEqual([wer(200, 1200), wer(900, 200), wer(800, 1200), wer(1800, 300)], [[0], [0], [1], [1]]);
});

test('Am Ausgang zählen nur Gegner aus dem Gebiet davor', () => {
  const z = spiel(neueBiomMap(neuesSpiel(1), stationVon('winkel')), { x: 1800, y: 700 }), a = z.welt.aufzuege[0];
  gegner(z, 200, 1300);
  z.welt.raeume[1].x = 40;                           // das Rechteck darum darf keine Rolle spielen
  assert.ok(raumLeer(z, a));
  gegner(z, 800, 1200);
  assert.ok(!raumLeer(z, a));
});

test('Stellen für Gegner liegen auch in schmalen, krummen Gebieten', () => {
  const stuecke = Array.from({ length: 20 }, (_, i) => ({ x: i * 100, y: i * 100, b: 100, h: 100 })), r = { x: 0, y: 0, b: 2000, h: 2000, stuecke };
  const stellen = sucheStellen(neuerZufall(4), r, 6, () => true);
  assert.equal(stellen.length, 6);
  assert.ok(stellen.every((p) => imGebiet(r, p)));
});

test('In der Basis sieht man in einem Gang die Gegner darin', () => {
  const welt = neueBasis(neuerZufall(3)), [g, anderer] = welt.gaenge.filter((q) => q.stuecke.length > 0);
  const mitte = (r) => ({ x: r.x + r.b / 2, y: r.y + r.h / 2 }), p = mitte(g.stuecke[0]), q = mitte(anderer.stuecke[0]);
  const z = spiel(welt, p), hier = gegner(z, p.x, p.y), dort = gegner(z, q.x, q.y);
  assert.ok(!gebieteBei(welt, q).includes(g));
  assert.deepEqual(ids(z), [hier.id]);
  Object.assign(z.spieler[0], q);
  assert.deepEqual(ids(z), [dort.id]);
});

test('Jeder Gegner der Basis steht in einem Raum oder Gang', () => {
  for (let n = 1; n <= 12; n++) {
    const welt = neueBasis(neuerZufall(n), { level: 6 });
    for (const p of welt.gegnerplaetze) assert.ok(alleGebiete(welt).some((g) => imGebiet(g, p)), `Map ${n}: ${JSON.stringify(p)}`);
  }
});

test('Gegner außerhalb aller Gebiete fallen auf', () => {
  const welt = neueBiomMap(neuesSpiel(1), stationVon('winkel'));
  assert.deepEqual(ausserhalb(welt), []);
  assert.deepEqual(ausserhalb({ ...welt, gegnerplaetze: [{ x: 20, y: 20 }] }), [{ x: 20, y: 20 }]);
  assert.equal(ausserhalb({ ...welt, tuerraeume: [{ raum: 0, wellen: [[{ x: 800, y: 1200 }]] }] }).length, 1);
});

for (const name of echte) {
  test(`${name}: Jeder Gegner und jede Welle steht in einem Gebiet`, () => {
    const erstes = name === 'biom1' ? 4 : 7;
    for (let level = erstes; level < erstes + 3; level++) {
      for (let n = 1; n <= 5; n++) assert.deepEqual(ausserhalb(neueBiomMap(neuesSpiel(n), stationVon(name, level))), [], `Level ${level}, Map ${n}`);
    }
  });
}
