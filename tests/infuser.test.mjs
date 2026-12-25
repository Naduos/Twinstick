import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/waffen/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { melde, system } from '../src/kern/systeme.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { alleSorten, beschreibung, freiePlaetze, neuerGegenstand, passtHinein } from '../src/kern/gegenstaende.js';

let toene = 0;
system({ name: 'horcher', bei: { geraeusch(z, { name }) { if (name === 'pumpe') toene++; } } });
const nah = (a, b, genau = 1e-6) => assert.ok(Math.abs(a - b) < genau, `${a} statt ${b}`);
const FAHRT = { ...LEER, bewegen: { x: 1, y: 0 } };

function spiel(leben, mit = true) {
  const z = neuesSpiel(1);
  setzeWelt(z, { ...leererRaum(4000, 1600), startplaetze: [{ x: 1000, y: 720 }, { x: 1000, y: 920 }] });
  spielSchritt(z, [LEER, LEER]);
  const [s, t] = z.spieler;
  t.slots.standardwaffe = s.slots.standardwaffe = null;
  if (mit) melde(z, 'einbauen', { spieler: s, slot: 'ruecken', gegenstand: neuerGegenstand(z, 'infuser') });
  s.leben = s.maxLeben * leben;
  lauf(z, 1);
  return { z, s, t };
}
const lauf = (z, n, e = LEER) => { for (let i = 0; i < n; i++) spielSchritt(z, [e, LEER]); };
const ziel = (z) => neuerGegner(z, { art: 'x', x: 2000, y: 300, radius: 20, leben: 10000, friert: true });

test('Je weniger Leben, desto mehr Tempo und Schaden, ab 20 % Leben ganz', () => {
  for (const [leben, tempo, schaden] of [[1, 0, 0], [0.6, 0.15, 0.375], [0.2, 0.3, 0.75], [0.05, 0.3, 0.75]]) {
    const { z, s, t } = spiel(leben), ohne = spiel(leben, false), g = ziel(z), h = ziel(z), x = s.x;
    verletze(z, g, 100, s.id);
    verletze(z, h, 100, t.id);
    nah(10000 - g.leben, 100 * (1 + schaden));
    nah(10000 - h.leben, 100);                      // der Mitspieler hat nichts davon
    lauf(z, 30, FAHRT);
    lauf(ohne.z, 30, FAHRT);
    nah((s.x - x) / (ohne.s.x - x), 1 + tempo);
  }
});

test('Heilung nimmt den Bonus wieder weg, Ausbauen und Tod auch', () => {
  const { z, s } = spiel(0.2);
  s.leben = s.maxLeben;
  lauf(z, 1);
  assert.deepEqual([s.mehrTempo, s.mehrSchaden], [0, 0]);
  s.leben = s.maxLeben * 0.2;
  lauf(z, 1);
  nah(s.mehrSchaden, 0.75);
  melde(z, 'ausbauen', { spieler: s, slot: 'ruecken' });
  lauf(z, 1);
  assert.deepEqual([s.mehrTempo, s.mehrSchaden, s.infuser], [0, 0, null]);
  const b = spiel(0.2);
  b.s.schonBis = 0;
  verletze(b.z, b.s, 1e6);
  lauf(b.z, 1);
  assert.deepEqual([b.s.tot, b.s.mehrTempo, b.s.mehrSchaden, b.s.infuser], [true, 0, 0, null]);
});

test('Die Pumpe läuft mit weniger Leben schneller und zeigt dabei alle Bilder', () => {
  const zaehle = (leben) => {
    const { z, s } = spiel(leben), nr = new Set();
    toene = 0;
    for (let i = 0; i < 240; i++) { lauf(z, 1); nr.add(beschreibung({ sorte: 'infuser' }).animation(z, s)); }
    assert.deepEqual(JSON.parse(JSON.stringify(s.infuser)), s.infuser);
    return [toene, nr.size];
  };
  const [voll, halb, leer] = [1, 0.6, 0.2].map(zaehle);
  assert.ok(voll[0] <= 2 && voll[0] < halb[0] && halb[0] < leer[0], `${voll} ${halb} ${leer}`);
  assert.deepEqual([halb[1], leer[1]], [8, 8]);
});

test('Er hat keine Plätze, und keine Erweiterung passt hinein', () => {
  const { s } = spiel(1), g = s.slots.ruecken;
  assert.equal(freiePlaetze(g), 0);
  assert.deepEqual(alleSorten('erweiterung').filter((e) => passtHinein({ sorte: e }, g)), []);
});
