import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/gegner/index.js';
import { melde } from '../src/kern/systeme.js';
import { verletze } from '../src/kern/schaden.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { bossStation, stationVon } from '../src/kern/run.js';
import { neueArena } from '../src/kern/bosse.js';
import { empfange, holeZurueck, nimmHeraus } from '../src/kern/abwesend.js';
import { LEER } from '../src/kern/eingabe/format.js';

const fast = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} statt ${b}`);
const auf = (z, d) => { melde(z, 'stelleGegnerAuf', { x: 1280, y: 300, ...d }); return z.gegner.at(-1); };

function anStation(nummer, eingaben = [LEER, null]) {
  const z = neuesSpiel(1);
  z.run.nummer = nummer - 1;
  setzeWelt(z, leererRaum());
  spielSchritt(z, eingaben);
  return z;
}

test('Leben steigen bis Level 6 gleichmäßig auf das Doppelte, Schaden auf 120 %, danach genauso weiter, ab Level 4 ist der Panzer violett', () => {
  for (const nummer of [1, 2, 3, 5, 6, 7, 9, 11]) {
    const z = anStation(nummer), { levelImRun: l } = stationVon(nummer);
    for (const [art, leben, schaden] of [['schlaeger', 50, 15], ['scharfschuetze', 35, 12], ['explodierer', 35, 30]]) {
      const g = auf(z, { art, staerke: 'mittel' });
      fast(g.leben, leben * (1 + (l - 1) / 5));
      fast(g.maxLeben, g.leben);
      fast(g.schaden, schaden * (1 + (0.2 * (l - 1)) / 5));
      assert.equal(g.panzer, l >= 4 ? 'violett' : 'gegner');
    }
  }
});

test('Zu zweit haben Gegner 30 % mehr Leben, auch wenn einer tot ist', () => {
  const z = anStation(1, [LEER, LEER]);
  fast(auf(z, { art: 'schlaeger', staerke: 'zaeh' }).leben, 130);
  z.spieler[1].tot = true;
  const g = auf(z, { art: 'schlaeger', staerke: 'zaeh' });
  fast(g.leben, 130); fast(g.schaden, 25);
});

test('Wer schon steht, bevor der zweite Spieler dazukommt, bekommt die 30 % nachträglich', () => {
  const z = anStation(1);
  const g = auf(z, { art: 'springer', staerke: 'mittel' });
  fast(g.maxLeben, 50);
  spielSchritt(z, [LEER, LEER]);
  fast(g.maxLeben, 65); fast(g.leben, 65);
});

test('Bosse bleiben unverändert, ihre Werte legt ihr eigener Bereich fest', () => {
  const z = neuesSpiel(1);
  z.run.nummer = bossStation(1) - 1;
  setzeWelt(z, neueArena(z, 1));
  spielSchritt(z, [LEER, null]);
  const { maxLeben } = z.gegner[0];
  spielSchritt(z, [LEER, LEER]);
  assert.equal(z.gegner[0].maxLeben, maxLeben);
});

test('Ein zerstörter Explodierer behält seine Panzerfarbe, bis er in der Kettenreaktion explodiert', () => {
  const z = anStation(5), g = auf(z, { art: 'explodierer', staerke: 'mittel' });
  verletze(z, g, g.leben);
  assert.equal(z.explosionen.at(-1).panzer, 'violett');
});

test('Spielt einer nach einem Online-Abbruch allein weiter, sind alle Gegner so stark wie allein', () => {
  const z = anStation(1, [LEER, LEER]);
  const ganz = auf(z, { art: 'schlaeger', staerke: 'zaeh' }), halb = auf(z, { art: 'scharfschuetze', staerke: 'zaeh' });
  const voll = halb.maxLeben;
  halb.leben /= 2;
  z.phase = 'laeuft';
  nimmHeraus(z, 1);
  fast(ganz.leben, 100);
  fast(ganz.maxLeben, 100);
  fast(halb.maxLeben, voll / 1.3);
  fast(halb.leben, halb.maxLeben / 2);
  fast(auf(z, { art: 'schlaeger', staerke: 'zaeh' }).leben, 100);
  empfange(z, 1);
  holeZurueck(z);
  fast(auf(z, { art: 'schlaeger', staerke: 'zaeh' }).leben, 130);
});
