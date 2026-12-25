import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/waffen/index.js';
import '../src/ablauf/index.js';
import '../src/anzeige/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { neuerGegner } from '../src/kern/schaden.js';
import { melde } from '../src/kern/systeme.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { alleSorten, beschreibung, einzigartigeSorten, neuerGegenstand, passtHinein } from '../src/kern/gegenstaende.js';
import { gibVerbesserung } from '../src/kern/verbesserungen.js';
import { menueVon } from '../src/anzeige/menues/logik.js';
import { teileVon, waffenVon } from '../src/anzeige/menues/statistik.js';
import { zahltext } from '../src/anzeige/menues/statistikbild.js';

const X = 1000, Y = 720, VOR = { x: 1, y: 0 }, L = { ...LEER, zielen: VOR, schulterL: true };
const ZIELT = { ...LEER, zielen: VOR, feuern: true };
const nah = (a, b, genau = 1e-6) => assert.ok(Math.abs(a - b) < genau, `${a} statt ${b}`);

function spiel(slots = {}, orte = [[200, 0]]) {
  const z = neuesSpiel(1);
  setzeWelt(z, { ...leererRaum(2600, 1600), startplaetze: [{ x: X, y: Y }, { x: X, y: Y + 300 }] });
  const los = { ...LEER, zielen: VOR };
  spielSchritt(z, [los, los]);
  const [s, t] = z.spieler, waffe = s.slots.standardwaffe;
  t.slots.standardwaffe = s.slots.standardwaffe = null;
  for (const [slot, [sorte, ...dazu]] of Object.entries(slots)) {
    const g = slot === 'standardwaffe' ? waffe : neuerGegenstand(z, sorte);
    g.erweiterungen = dazu.map((e) => neuerGegenstand(z, e));
    if (g === waffe) s.slots.standardwaffe = g; else melde(z, 'einbauen', { spieler: s, slot, gegenstand: g });
  }
  return { z, s, t, ziele: orte.map(([dx, dy]) => neuerGegner(z, { art: 'x', x: X + dx, y: Y + dy, radius: 20, leben: 1e6, friert: true })) };
}
const lauf = (z, n, e = LEER) => { for (let i = 0; i < n; i++) spielSchritt(z, [e, LEER]); };
const summe = (teile) => Object.values(teile).reduce((a, b) => a + b, 0);
// Die Zeilen aller Waffen sind zusammen genau der gemachte Schaden.
function stimmt(s) { nah(Object.values(s.statistik).reduce((a, w) => a + summe(w), 0), s.bilanz.gemacht, 1e-3); }

// 60 Sekunden Dauerfeuer: Anteile vom Grundschaden
function dauerfeuer(...erweiterungen) {
  const a = spiel({ standardwaffe: ['standardwaffe', ...erweiterungen] });
  lauf(a.z, 3600, ZIELT);
  stimmt(a.s);
  return a.s.statistik.standardwaffe;
}

test('Standardwaffe: Der Grundschaden bleibt gleich, egal was sie verstärkt', () => {
  const { grund } = dauerfeuer(), einzeln = {
    mehrSchaden: 0.4, doppelschuss: 0.5, schnellfeuer: 0.4, sniper: 0.2, brennen: 0.6, kettenblitz: undefined, frost: undefined, zielsucher: undefined, durchschlag: undefined,
  };
  for (const [sorte, soll] of Object.entries(einzeln)) {
    const teile = dauerfeuer(sorte);
    nah(teile.grund / grund, 1, 0.04);
    assert.deepEqual(Object.keys(teile).sort(), soll === undefined ? ['grund'] : [sorte, 'grund'].sort());
    if (soll !== undefined) nah(teile[sorte] / grund, soll, 0.04);
  }
  const alle = dauerfeuer('mehrSchaden', 'schnellfeuer', 'doppelschuss');
  nah(alle.grund / grund, 1, 0.04);
  nah(summe(alle) / grund, 1.4 * 1.4 * 1.5, 0.08);
});

test('Streuschuss und Strahl: bei nur einem Gegner im Minus, bei mehreren im Plus', () => {
  const treffe = (sorte, orte) => { const a = spiel({ standardwaffe: ['standardwaffe', sorte] }, orte); lauf(a.z, 600, ZIELT); stimmt(a.s); return a.s.statistik.standardwaffe[sorte]; };
  assert.ok(treffe('strahl', [[200, 0]]) < 0);
  assert.ok(treffe('strahl', [[200, 0], [300, 0]]) > 0);
  assert.ok(treffe('streuschuss', [[500, 0]]) < 0);
  assert.ok(treffe('streuschuss', [[200, 0], [200, 60], [200, -60]]) > 0);
});

test('Schnellfeuer und Ladung zählen nur, wenn wirklich früher geschossen wird', () => {
  const rakete = (dazu, pausen) => {
    const a = spiel({ schulterL: ['raketenwerfer', dazu] });
    for (const p of pausen) { lauf(a.z, 1, L); lauf(a.z, p - 1); }
    lauf(a.z, 60); stimmt(a.s);
    return a.s.statistik.raketenwerfer;
  };
  assert.deepEqual(Object.keys(rakete('schnellfeuer', [300, 300])), ['grund']);
  const schnell = rakete('schnellfeuer', [180, 180, 180]);
  nah(schnell.grund, 60 * (1 + 0.75 * 2)); nah(schnell.schnellfeuer, 60 * 0.5);
  assert.deepEqual(Object.keys(rakete('ladung', [300, 300])), ['grund']);
  const ladung = rakete('ladung', [24, 60]);
  nah(ladung.grund, 60 * 1.1); nah(ladung.ladung, 60 * 0.9);
});

test('Jede Waffe steht mit eigenem Namen da, mit jeder passenden Erweiterung stimmt die Summe', () => {
  const orte = [[90, 0], [160, 30], [250, -20], [330, 10]];
  for (const waffe of ['standardwaffe', 'raketenwerfer', 'granatwerfer', 'flammenwerfer', 'schockwelle', 'sprint']) {
    const slot = waffe === 'standardwaffe' ? waffe : 'schulterL', z0 = neuesSpiel(1), g = neuerGegenstand(z0, waffe);
    const passend = [...alleSorten('erweiterung'), ...einzigartigeSorten('erweiterung')].filter((e) => passtHinein({ sorte: e }, g));
    for (const dazu of [[], ...passend.map((e) => [e]), passend]) {
      const a = spiel({ [slot]: [waffe, ...dazu] }, orte);
      for (let i = 0; i < 3; i++) { lauf(a.z, 30, { ...L, feuern: true, bewegen: VOR }); lauf(a.z, 170); }
      stimmt(a.s);
      assert.deepEqual(Object.keys(a.s.statistik), [waffe], `${waffe} mit ${dazu}`);
      for (const v of Object.values(a.s.statistik[waffe])) assert.ok(Number.isFinite(v));
      for (const teil of Object.keys(a.s.statistik[waffe])) assert.ok(teil === 'grund' || dazu.includes(teil), `${teil} bei ${waffe} mit ${dazu}`);
    }
  }
});

test('Flammenwerfer: Brennen ist eingebaut, Langzeit und Größe zählen für sich', () => {
  const brenne = (dazu, orte) => { const a = spiel({ schulterL: ['flammenwerfer', ...dazu] }, orte); lauf(a.z, 1, L); lauf(a.z, 400); stimmt(a.s); return a.s.statistik.flammenwerfer; };
  const ohne = brenne([]);
  assert.deepEqual(Object.keys(ohne), ['grund']);
  for (const e of ['langzeit', 'brennen']) { const mit = brenne([e]); nah(mit.grund, ohne.grund, 0.5); assert.ok(mit[e] > 0); }
  const weit = brenne(['groesse'], [[370, 0]]);
  assert.ok(weit.groesse > 0 && !weit.grund);
});

test('Drohne und Brandspur haben eigene Zeilen, der Infuser verstärkt alles, der Tankmode auch', () => {
  const a = spiel({ standardwaffe: ['standardwaffe', 'mehrSchaden'], ruecken: ['infuser'] });
  gibVerbesserung(a.z, a.s, 'drohne');
  a.s.leben = 30;
  lauf(a.z, 300, ZIELT); stimmt(a.s);
  assert.deepEqual(Object.keys(a.s.statistik).sort(), ['drohne', 'standardwaffe']);
  for (const w of Object.values(a.s.statistik)) assert.ok(w.grund > 0 && w.mehrSchaden > 0 && w.infuser > 0);
  const b = spiel({}, [[60, 0]]);
  gibVerbesserung(b.z, b.s, 'brandspur');
  lauf(b.z, 120, { ...LEER, bewegen: VOR }); stimmt(b.s);
  assert.deepEqual(Object.keys(b.s.statistik), ['brandspur']);
  const c = spiel({ standardwaffe: ['standardwaffe'], schulterL: ['tankmode'] });
  lauf(c.z, 1, L); lauf(c.z, 600, ZIELT); stimmt(c.s);
  nah(c.s.statistik.standardwaffe.tankmode / c.s.statistik.standardwaffe.grund, 1.25 * 1.5 - 1, 0.08);
});

test('Auch im Zeitstopp stimmt die Summe', () => {
  const a = spiel({ standardwaffe: ['standardwaffe'], schulterL: ['zeitstopp'], schulterR: ['flammenwerfer'] });
  lauf(a.z, 1, L); lauf(a.z, 1, { ...LEER, schulterR: true, zielen: VOR }); lauf(a.z, 700, ZIELT); stimmt(a.s);
  assert.deepEqual(Object.values(a.s.statistik).map((w) => Object.keys(w)), [['grund'], ['grund']]);
});

test('Zahlen haben Punkte, sortiert wird nach Schaden, der Grundschaden steht oben', () => {
  assert.deepEqual([zahltext(1234567), zahltext(999.6), zahltext(-1500), zahltext(-0.2)], ['1.234.567', '1.000', '-1.500', '0']);
  const s = { statistik: { a: { grund: 5, mehrSchaden: 9, streuschuss: -3, frost: 0.1 }, b: { brennen: 40 }, c: { grund: 0.2 } } };
  assert.deepEqual(waffenVon(s).map((w) => w.waffe), ['b', 'a']);
  assert.deepEqual(teileVon(s, 'a').map((t) => [t.teil, t.art]), [['grund', 'grund'], ['mehrSchaden', 'mehr'], ['streuschuss', 'minus']]);
});

const taste = (...t) => ({ ...LEER, ...Object.fromEntries(t.map((n) => [n, true])) });
test('Statistik öffnen, aufschlüsseln, blättern und zurück, im Pausemenü und auf dem Endscreen', () => {
  for (const [phase, start, runter] of [['laeuft', 'pause', 'runter'], ['verloren', 'ende', 'rechts']]) {
    const { z, s, t } = spiel(), druecke = (e) => { spielSchritt(z, [e, LEER]); spielSchritt(z, [LEER, LEER]); }, m = () => menueVon(z);
    s.statistik = { standardwaffe: { grund: 10 }, raketenwerfer: { grund: 30, sniper: -2 } };
    t.statistik = { drohne: { grund: 5 } };
    lauf(z, 60);
    z.phase = phase; z.still = 1e4;
    if (phase === 'laeuft') druecke(taste('zurueck', 'pause'));
    assert.equal(m().seite, start);
    druecke(taste(runter)); druecke(taste('waehlen'));
    assert.equal(m().seite, 'statistik');
    druecke(taste('runter')); druecke(taste('waehlen'));
    assert.deepEqual([m().seite, m().werSt, m().waffe], ['aufschluesselung', 0, 'standardwaffe']);
    druecke(taste('schulterR'));
    assert.deepEqual([m().werSt, m().waffe], [1, 'drohne']);
    druecke(taste('rechts'));
    assert.deepEqual([m().werSt, m().waffe], [0, 'raketenwerfer']);
    druecke(taste('schulterL')); druecke(taste('zurueck'));
    assert.deepEqual([m().seite, m().wahl], ['statistik', 2]);
    druecke(taste('zurueck'));
    assert.deepEqual([m().seite, m().wahl], [start, 1]);
  }
});

test('Ohne Schaden ist die Statistik leer und lässt sich trotzdem bedienen', () => {
  const { z } = spiel(), druecke = (e) => { spielSchritt(z, [e, LEER]); spielSchritt(z, [LEER, LEER]); };
  lauf(z, 60);
  z.phase = 'laeuft';
  druecke(taste('zurueck', 'pause')); druecke(taste('runter')); druecke(taste('waehlen'));
  for (const t of ['runter', 'rechts', 'waehlen', 'schulterR']) druecke(taste(t));
  assert.equal(menueVon(z).seite, 'statistik');
  assert.ok(beschreibung({ sorte: 'standardwaffe' }));
});
