import test from 'node:test';
import assert from 'node:assert/strict';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { schiesse } from '../src/kern/geschosse.js';
import { neueId, neuerGegner } from '../src/kern/schaden.js';
import { tempofaktor } from '../src/kern/wirkungen.js';
import { LEER } from '../src/kern/eingabe/format.js';

const nah = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} statt ${b}`);
const warte = (z, n) => { for (let i = 0; i < n; i++) spielSchritt(z, [LEER, null]); };
// Gegner mit 1000 Leben an diesen Stellen, vom Start aus gemessen
function spiel(orte, mehr = {}) {
  const z = neuesSpiel(1);
  setzeWelt(z, { ...leererRaum(), ...mehr });
  warte(z, 1);
  const { x, y } = z.welt.start;
  return { z, x, y, ziele: orte.map(([dx, dy, friert = true]) => neuerGegner(z, { art: 'x', x: x + dx, y: y + dy, radius: 20, leben: 1000, friert })) };
}
const schuss = ({ z, x, y }, mehr) => schiesse(z, { x, y, richtung: { x: 1, y: 0 }, team: 'spieler', schaden: 10, tempo: 900, ...mehr });
const verloren = ({ ziele }) => ziele.map((g) => 1000 - g.leben);

test('Fächer: Der erste Treffer zählt voll, jeder weitere derselben Gruppe 25 %', () => {
  const s = spiel([[100, 0], [200, 0]]);
  const gruppe = neueId(s.z);
  for (let i = 0; i < 3; i++) schuss(s, { gruppe, durchschlag: 1 });
  schuss(s, { gruppe: neueId(s.z), durchschlag: 1 });
  schuss(s, { durchschlag: 1 });
  warte(s.z, 40);
  assert.deepEqual(verloren(s), [35, 35]);
  assert.deepEqual(s.z.treffgruppen, []);
});

test('Fächer: Auch weitere Explosionen machen 25 % Schaden, ein direkter Treffer ohne Schaden zählt nicht', () => {
  const s = spiel([[100, 0], [100, 60]]), gruppe = neueId(s.z);
  for (let i = 0; i < 3; i++) schuss(s, { gruppe, schaden: 0, explosion: { radius: 100, schaden: 40 } });
  warte(s.z, 40);
  assert.deepEqual(verloren(s), [60, 60]);
});

test('Splitter fliegen hinter dem Getroffenen weiter, bei Explosionen rundum', () => {
  const s = spiel([[100, 0], [220, 0]]);
  schuss(s, { splitter: { anzahl: 3, anteil: 0.3 } });
  warte(s.z, 8);
  assert.equal(s.z.geschosse.length, 3);
  assert.ok(s.z.geschosse.every((g) => g.richtung.x > 0.8 && g.splitter === null));
  warte(s.z, 40);
  nah(verloren(s)[0], 10);
  nah(verloren(s)[1], 3);

  const e = spiel([[100, 0]]);
  schuss(e, { schaden: 0, explosion: { radius: 60, schaden: 40 }, splitter: { anzahl: 5, anteil: 0.3 } });
  warte(e.z, 8);
  assert.equal(e.z.geschosse.length, 5);
  for (const g of e.z.geschosse) { nah(g.richtung.x ** 2 + g.richtung.y ** 2, 1); nah(g.schaden, 12); }
  warte(e.z, 60);
  assert.deepEqual(verloren(e), [40]);
});

test('Kettenblitz springt der Reihe nach auf die nächsten, nicht weiter als 240 und nicht durch Wände', () => {
  const s = spiel([[100, 0], [100, 150], [100, 300], [100, -230], [500, 0]]);
  schuss(s, { blitz: { anzahl: 4, anteil: 0.4 } });
  warte(s.z, 8);
  assert.equal(s.z.blitze.length, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(s.z)), s.z);
  warte(s.z, 30);
  assert.deepEqual(verloren(s), [10, 4, 4, 0, 0]);
  assert.deepEqual(s.z.blitze, []);

  const raum = leererRaum(), wand = { x: raum.start.x, y: raum.start.y + 70, b: 300, h: 20 };
  const w = spiel([[100, 0], [100, 150]], { waende: [...raum.waende, wand] });
  schuss(w, { blitz: { anzahl: 4, anteil: 0.4 } });
  warte(w.z, 30);
  assert.deepEqual(verloren(w), [10, 0]);
});

test('Kettenblitz einer Explosion trifft nur, wen sie nicht selbst getroffen hat', () => {
  const s = spiel([[100, 0], [100, 60], [100, 250]]);
  schuss(s, { schaden: 0, explosion: { radius: 100, schaden: 50 }, blitz: { anzahl: 3, anteil: 0.4 } });
  warte(s.z, 30);
  assert.deepEqual(verloren(s), [50, 50, 20]);
});

test('Splitter und Kettenblitz geben Feuer und Frost voll weiter und lösen selbst nichts Neues aus', () => {
  const wirkung = { brennen: { schaden: 8, dauer: 180 }, frost: { anteil: 0.35, dauer: 120 } };
  const pruefe = (s) => assert.deepEqual(s.ziele.map((g) => [g.brennt?.stapel[0].schaden ?? 0, tempofaktor(s.z, g)]), s.ziele.map(() => [8, 0.65]));

  const splitter = spiel([[100, 0], [220, 0]]);
  schuss(splitter, { ...wirkung, splitter: { anzahl: 3, anteil: 0.3 } });
  warte(splitter.z, 25);
  pruefe(splitter);

  const blitz = spiel([[100, 0], [100, 150], [100, 300]]);
  schuss(blitz, { ...wirkung, blitz: { anzahl: 2, anteil: 0.4 } });
  warte(blitz.z, 10);
  pruefe(blitz);

  const explosion = spiel([[100, 0], [100, 250]]);
  schuss(explosion, { ...wirkung, schaden: 0, explosion: { radius: 100, schaden: 50 }, blitz: { anzahl: 1, anteil: 0.4 } });
  warte(explosion.z, 10);
  pruefe(explosion);

  // Beides zusammen: ein Blitz, drei Splitter, und auch wenn die Splitter treffen, kommt nichts dazu.
  const beides = spiel([[100, 0], [220, 0], [340, 0]]);
  schuss(beides, { ...wirkung, splitter: { anzahl: 3, anteil: 0.3 }, blitz: { anzahl: 1, anteil: 0.4 } });
  const blitze = new Set(), geschosse = new Set();
  for (let i = 0; i < 90; i++) {
    warte(beides.z, 1);
    beides.z.blitze.forEach((b) => blitze.add(b.id));
    beides.z.geschosse.forEach((g) => geschosse.add(g.id));
  }
  assert.deepEqual([blitze.size, geschosse.size], [1, 4]);
  assert.deepEqual(beides.z.geschosse, []);
});

test('Frost macht langsamer, der stärkere zählt, höchstens 70 %, und er wirkt nur mit friert', () => {
  const s = spiel([[100, 0], [200, 0, false]]);
  schuss(s, { durchschlag: 1, frost: { anteil: 0.35, dauer: 120 } });
  schuss(s, { durchschlag: 1, frost: { anteil: 0.2, dauer: 60 } });
  warte(s.z, 30);
  assert.deepEqual(s.ziele.map((g) => tempofaktor(s.z, g)), [0.65, 1]);
  schuss(s, { frost: { anteil: 2, dauer: 10 } });
  warte(s.z, 6);
  nah(tempofaktor(s.z, s.ziele[0]), 0.3);
  warte(s.z, 130);
  assert.equal(tempofaktor(s.z, s.ziele[0]), 1);
});

test('Feuer als Anteil: zusammen so viel vom Schaden des Treffers, auch bei Splittern, Blitzen und Explosionen', () => {
  const brennen = { anteil: 0.6, dauer: 180 }, feuer = (g) => (g.brennt?.stapel ?? []).reduce((n, s) => n + s.schaden * 3, 0);
  const s = spiel([[100, 0]]);
  schuss(s, { brennen });
  warte(s.z, 240);
  nah(verloren(s)[0], 16);

  const splitter = spiel([[100, 0], [220, 0]]);
  schuss(splitter, { brennen, splitter: { anzahl: 1, anteil: 0.4 } });
  warte(splitter.z, 25);
  splitter.ziele.forEach((g, i) => nah(feuer(g), [6, 2.4][i]));

  const blitz = spiel([[100, 0], [100, 150]]);
  schuss(blitz, { brennen, blitz: { anzahl: 1, anteil: 0.5 } });
  warte(blitz.z, 10);
  blitz.ziele.forEach((g, i) => nah(feuer(g), [6, 3][i]));

  // Direkter Treffer 10, erste Explosion 20 und zweite 5: Das Feuer gehört zu allen dreien.
  const knall = spiel([[100, 0], [100, 60]]);
  schuss(knall, { brennen, explosion: { radius: 100, schaden: 20, dazu: { radius: 100, schaden: 5 } } });
  warte(knall.z, 10);
  knall.ziele.forEach((g, i) => nah(feuer(g), [21, 15][i]));
});

test('Durchschlag mit Explosion: Am selben Gegner zählt nur die erste voll, jede weitere 25 %', () => {
  const s = spiel([[100, 0], [160, 0], [220, 0]]);
  schuss(s, { schaden: 0, durchschlag: 2, explosion: { radius: 100, schaden: 40 } });
  warte(s.z, 30);
  assert.deepEqual(verloren(s), [60, 60, 50]);         // die ersten beiden liegen in allen drei Kreisen, der letzte in zweien
});

test('Ein verfolgendes Geschoss kreist nicht endlos zwischen verteilten Gegnern', () => {
  const s = spiel([[330, 0], [300, 200], [500, 110]]);
  // Genau diese Lage kam im Spiel vor: Ohne die Grenze kreist der Schuss für immer.
  const g = schuss({ ...s, x: s.x + 550.39, y: s.y + 73 }, { richtung: { x: 0.28281, y: 0.95917 }, verfolgen: 6 });
  warte(s.z, 300);
  assert.ok(g.gedreht > 6);
  assert.deepEqual(s.z.geschosse, []);
});
