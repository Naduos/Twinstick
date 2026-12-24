import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { LEBENSREIHE } from '../src/kern/pixel/farben.js';
import { STARTSCHUTZ } from '../src/roboter/leben.js';
import { balkenfarbe } from '../src/roboter/lebensbalken.js';

const A = { ...LEER, a: true, start: true }, RECHTS = { ...LEER, bewegen: { x: 1, y: 0 } };
const warte = (z, n, e = [LEER, LEER]) => { for (let i = 0; i < n; i++) spielSchritt(z, e); };
function run() {
  const z = neuesSpiel(1, 'start');
  spielSchritt(z, [A, A]);
  assert.equal(z.phase, 'laeuft');
  return z;
}
const toete = (z, s) => { s.schonBis = 0; verletze(z, s, 9999); };

test('Am Levelanfang 3 Sekunden Schutz, auch im nächsten Level', () => {
  const z = run(), [s] = z.spieler;
  warte(z, STARTSCHUTZ - 1);
  assert.equal(verletze(z, s, 10), false);
  warte(z, 1);
  assert.equal(verletze(z, s, 10), true);
  setzeWelt(z, leererRaum());
  warte(z, STARTSCHUTZ);
  assert.equal(verletze(z, s, 10), false);
  warte(z, 1);
  assert.equal(verletze(z, s, 10), true);
  assert.equal(s.leben, 80);
});

test('Ein eigener Treffer verkürzt nur den eigenen Schutz auf 0,5 Sekunden', () => {
  const z = run(), [a, b] = z.spieler;
  warte(z, 10);
  const g = neuerGegner(z, { art: 'puppe', x: 100, y: 100, radius: 20, leben: 50 });
  verletze(z, g, 10, a.id);
  warte(z, 29);
  assert.equal(verletze(z, a, 10), false);
  warte(z, 1);
  assert.equal(verletze(z, a, 10), true);
  assert.equal(verletze(z, b, 10), false);
  const bis = a.schonBis;                          // spätere Treffer verlängern den Schutz nicht
  warte(z, 10);
  verletze(z, g, 10, a.id);
  assert.equal(a.schonBis, bis);
});

test('Tote fahren nicht und kommen im nächsten Level mit halben Leben wieder, Überlebende behalten ihres', () => {
  const z = run(), [a, b] = z.spieler;
  a.schonBis = 0;
  verletze(z, a, 30);
  toete(z, b);
  const x = b.x;
  warte(z, 30, [LEER, RECHTS]);
  assert.deepEqual([b.x, b.tot, z.phase], [x, true, 'laeuft']);
  setzeWelt(z, leererRaum());
  warte(z, 1);
  assert.deepEqual([a.leben, b.leben, b.tot, b.totSeit], [70, 50, false, null]);
  warte(z, 5, [LEER, RECHTS]);
  assert.ok(b.x > z.welt.start.x + 45);
});

test('Halbe Leben richten sich nach dem Höchstwert', () => {
  const z = run(), b = z.spieler[1];
  b.maxLeben = 150;
  toete(z, b);
  setzeWelt(z, leererRaum());
  warte(z, 1);
  assert.equal(b.leben, 75);
});

test('Balken geht von Grün über Gelb zu Rot', () => {
  const farben = [1, 0.8, 0.6, 0.45, 0.3, 0.1].map(balkenfarbe);
  assert.deepEqual(farben, [...LEBENSREIHE].reverse());
});
