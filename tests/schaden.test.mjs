import test from 'node:test';
import assert from 'node:assert/strict';
import { system } from '../src/kern/systeme.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { schiesse } from '../src/kern/geschosse.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { SICHT_B, SICHT_H } from '../src/kern/werte.js';

const log = [];
system({ name: 'protokoll', bei: Object.fromEntries(['neueWelt', 'getroffen', 'gestorben', 'geschossAnWand'].map((n) => [n, () => log.push(n)])) });

const rechts = { x: 1, y: 0 };
function spiel(spieler = 1) {
  const z = neuesSpiel(1);
  spielSchritt(z, [LEER, spieler > 1 ? LEER : null]);
  log.length = 0;
  return z;
}
const warte = (z, n, e = [LEER, z.spieler.length > 1 ? LEER : null]) => { for (let i = 0; i < n; i++) spielSchritt(z, e); };
const schuss = (z, mehr) => schiesse(z, { x: 1280, y: 600, richtung: rechts, team: 'spieler', schaden: 30, tempo: 900, ...mehr });

test('Geschosse der Gegner enden am Bildschirmrand, die der Spieler 200 Pixel weiter draußen', () => {
  for (const [team, draussen] of [['gegner', 0], ['spieler', 200]]) {
    for (const [achse, richtung, sicht] of [['x', rechts, SICHT_B], ['y', { x: 0, y: -1 }, SICHT_H]]) {
      const z = spiel();
      setzeWelt(z, leererRaum(4000, 3000));
      warte(z, 1);
      const { x, y } = z.kamera, g = schuss(z, { x: x + 100, y: y - 100, team, richtung });
      let weitest = 0;
      while (z.geschosse.length) { weitest = Math.abs(g[achse] - z.kamera[achse]); warte(z, 1); }
      assert.ok(weitest <= sicht / 2 + draussen && weitest > sicht / 2 + draussen - 20, `${team} ${achse} ${weitest}`);
    }
  }
});

test('Wände stoppen, außer durchWaende ist gesetzt, auch bei sehr schnellen Geschossen', () => {
  for (const [durchWaende, tempo, trifft] of [[false, 900, false], [false, 9000, false], [true, 900, true]]) {
    const z = spiel();
    const welt = leererRaum();
    welt.waende.push({ x: 1400, y: 500, b: 10, h: 200 });
    setzeWelt(z, welt);
    warte(z, 1);
    const g = neuerGegner(z, { art: 'x', x: 1500, y: 600, radius: 20, leben: 100 });
    schuss(z, { durchWaende, tempo });
    warte(z, 60);
    assert.equal(g.leben, trifft ? 70 : 100);
    assert.equal(log.includes('geschossAnWand'), !trifft);
  }
});

test('Reichweite begrenzt den Flug', () => {
  const z = spiel();
  const g = schuss(z, { reichweite: 200 });
  warte(z, 60);
  assert.equal(z.geschosse.length, 0);
  assert.ok(Math.abs(g.x - 1480) < 0.01);
});

test('Spieler treffen sich nicht gegenseitig, Gegner schon', () => {
  const z = spiel(2);
  const [a, b] = z.spieler;
  Object.assign(a, { x: 1200, y: 600 }); Object.assign(b, { x: 1400, y: 600 });
  schuss(z, { x: 1240 });
  warte(z, 30);
  assert.equal(b.leben, 100);
  schuss(z, { x: 1240, team: 'gegner' });
  warte(z, 30);
  assert.equal(b.leben, 70);
});

test('Spieler sind nach einem Treffer eine halbe Sekunde geschützt, Gegner nicht', () => {
  const z = spiel();
  const s = z.spieler[0], g = neuerGegner(z, { art: 'x', x: 900, y: 500, radius: 20, leben: 100 });
  assert.equal(verletze(z, s, 10), true);
  assert.equal(verletze(z, s, 10), false);
  warte(z, 29); assert.equal(verletze(z, s, 10), false);
  warte(z, 1); assert.equal(verletze(z, s, 10), true);
  assert.equal(s.leben, 80);
  verletze(z, g, 10); verletze(z, g, 10);
  assert.equal(g.leben, 80);
});

test('Tod wird einmal gemeldet, tote Gegner verschwinden, tote Spieler bleiben', () => {
  const z = spiel();
  const g = neuerGegner(z, { art: 'x', x: 900, y: 500, radius: 20, leben: 10 });
  verletze(z, g, 99); verletze(z, g, 99); verletze(z, z.spieler[0], 999);
  warte(z, 1);
  assert.deepEqual(log, ['getroffen', 'gestorben', 'getroffen', 'gestorben']);
  assert.equal(z.gegner.length, 0);
  assert.equal(z.spieler.length, 1);
  assert.equal(z.spieler[0].leben, 0);
});

test('Kamera gleitet zum Lebenden und lässt ihn frei laufen', () => {
  const z = spiel(2);
  const [a, b] = z.spieler;
  Object.assign(a, { x: 800, y: 700 }); Object.assign(b, { x: 1800, y: 700 });
  warte(z, 60);
  assert.equal(z.kamera.x, 1300);
  a.tot = true;
  warte(z, 1);
  assert.ok(z.kamera.x > 1300 && z.kamera.x <= 1320);
  warte(z, 60);
  assert.equal(z.kamera.x, 1800);
  b.tot = true;
  warte(z, 10);
  assert.equal(z.kamera.x, 1800);
});

test('Neue Map: aufgeräumt, Spieler am Start, Ausgang und Gegnerplätze vorhanden', () => {
  const z = spiel();
  neuerGegner(z, { art: 'x', x: 900, y: 500, radius: 20, leben: 10 });
  schuss(z);
  setzeWelt(z, { ...leererRaum(4000, 3000), ausgang: { x: 3800, y: 2800, radius: 60 }, gegnerplaetze: [{ x: 500, y: 500 }] });
  warte(z, 1);
  assert.deepEqual([z.gegner.length, z.geschosse.length, log.filter((n) => n === 'neueWelt').length], [0, 0, 1]);
  assert.deepEqual([z.spieler[0].x, z.spieler[0].y, z.kamera.x, z.kamera.y], [1955, 1500, 1955, 1500]);
  assert.equal(z.welt.ausgang.radius, 60);
  assert.equal(z.welt.gegnerplaetze.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(z)), z);
});
