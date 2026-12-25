// Störimpuls und Flammenwerfer
import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/waffen/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { schiesse } from '../src/kern/geschosse.js';
import { melde } from '../src/kern/systeme.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { neuerGegenstand, werteVon } from '../src/kern/gegenstaende.js';

const X = 1000, Y = 720, L = { ...LEER, schulterL: true };
const nah = (a, b, d = 1e-6) => assert.ok(Math.abs(a - b) < d, `${a} statt ${b}`);

function spiel(sorte, stufe = 'haeufig', dazu = [], welt = {}) {
  const z = neuesSpiel(1), los = { ...LEER, zielen: { x: 1, y: 0 } };
  setzeWelt(z, { ...leererRaum(), startplaetze: [{ x: X, y: Y }, { x: X, y: Y + 200 }], ...welt });
  spielSchritt(z, [los, los]);
  z.geschosse = [];
  const [s, t] = z.spieler, g = neuerGegenstand(z, sorte, stufe);
  s.slots.standardwaffe = t.slots.standardwaffe = null;
  g.erweiterungen = dazu.map((e) => neuerGegenstand(z, e));
  melde(z, 'einbauen', { spieler: s, slot: 'schulterL', gegenstand: g });
  return { z, s, t, g };
}
const lauf = (z, n, e = LEER) => { for (let i = 0; i < n; i++) spielSchritt(z, [e, LEER]); };
const gegner = (z, dx, dy = 0, mehr = {}) => neuerGegner(z, { art: 'x', x: X + dx, y: Y + dy, radius: 20, leben: 1000, friert: true, ...mehr });
const weg = (g) => 1000 - g.leben;
const schuss = (z, dx, dy, team = 'gegner') => schiesse(z, { x: X + dx, y: Y + dy, richtung: { x: 0, y: 1 }, team, schaden: 10, tempo: 1, von: 0 });
const mitWand = () => ({ waende: [...leererRaum().waende, { x: X + 60, y: Y - 200, b: 10, h: 400 }] });

test('Störimpuls: löscht von innen nach außen gegnerische Schüsse, eigene bleiben, kein Schaden, 10 Sekunden', () => {
  const { z, g } = spiel('stoerimpuls'), o = gegner(z, 0, -100);
  schuss(z, 40, 0); schuss(z, -220, 0); schuss(z, 0, 300); schuss(z, 60, 0, 'spieler');
  lauf(z, 8, L);
  assert.equal(z.geschosse.length, 3);
  lauf(z, 20, L);
  assert.deepEqual(z.geschosse.map((s) => s.team).toSorted(), ['gegner', 'spieler']);
  assert.equal(weg(o), 0);
  assert.equal(g.bereitAb - g.benutztAm, 600);
  assert.deepEqual(JSON.parse(JSON.stringify(z)), z);
  lauf(z, 20);
  assert.deepEqual([z.spieler[0].impulse, z.spieler[0].verpufft], [[], []]);
});

test('Störimpuls: Wände halten ihn auf, legendär und mit Größe reicht er weiter', () => {
  const { z } = spiel('stoerimpuls', 'haeufig', [], mitWand());
  schuss(z, 120, 0); schuss(z, -120, 0);
  lauf(z, 26, L);
  assert.deepEqual(z.geschosse.map((s) => s.x), [X + 120]);
  nah(werteVon(spiel('stoerimpuls', 'legendaer').g).wellenradius, 420);
  nah(werteVon(spiel('stoerimpuls', 'haeufig', ['groesse']).g).wellenradius, 312);
});

test('Störimpuls mit Gedränge: jeder gelöschte Schuss spart 3 % Ladezeit, höchstens die Hälfte', () => {
  const ladezeit = (anzahl, dazu) => {
    const { z, g } = spiel('stoerimpuls', 'haeufig', dazu);
    for (let i = 0; i < anzahl; i++) schuss(z, 50 + i, 0);
    lauf(z, 30, L);
    return g.bereitAb - g.benutztAm;
  };
  assert.deepEqual([ladezeit(4, []), ladezeit(4, ['gedraenge']), ladezeit(40, ['gedraenge'])], [600, 528, 300]);
});

test('Flammenwerfer: 56 Schaden in 2 Sekunden und 34 durch Nachbrennen, nur vorn, nicht hinter Wänden', () => {
  const { z, s, t, g } = spiel('flammenwerfer'), vorn = gegner(z, 150), daneben = gegner(z, 60, 120), hinten = gegner(z, -60), fern = gegner(z, 240);
  t.x = X + 80; t.y = Y;
  lauf(z, 1, L);
  assert.deepEqual(JSON.parse(JSON.stringify(z)), z);
  lauf(z, 125);
  assert.deepEqual(s.flammen, {});
  assert.equal(g.bereitAb - g.benutztAm, 360);
  lauf(z, 200);
  nah(weg(vorn), 56 * 1.6, 1.5);
  assert.deepEqual([weg(daneben), weg(hinten), weg(fern), t.leben, s.leben], [0, 0, 0, 100, 100]);
  const w = spiel('flammenwerfer', 'haeufig', [], mitWand()), dahinter = gegner(w.z, 120);
  lauf(w.z, 130, L);
  assert.equal(weg(dahinter), 0);
});

test('Flammenwerfer folgt dem Zielen und macht Einrichtung kaputt', () => {
  const kiste = { art: 'kiste', x: X, y: Y - 110, b: 60, h: 60, hoch: true, haelt: 'mittel' }, { z } = spiel('flammenwerfer', 'haeufig', [], { einrichtung: [kiste] }), o = gegner(z, 0, -170);
  lauf(z, 1, L);
  lauf(z, 100, { ...LEER, zielen: { x: 0, y: -1 } });
  assert.ok(weg(o) > 20);
  assert.equal(z.einrichtung.length, 0);
});

test('Flammenwerfer: Langzeit, Größe und Gedränge wirken, Kettenblitz nur einmal pro Gegner', () => {
  const lang = spiel('flammenwerfer', 'haeufig', ['langzeit']);
  lauf(lang.z, 1, L);
  assert.equal(lang.s.flammen.schulterL.bis - lang.s.flammen.schulterL.ab, 168);
  const gross = spiel('flammenwerfer', 'haeufig', ['groesse']), fern = gegner(gross.z, 250);
  lauf(gross.z, 60, L);
  assert.ok(weg(fern) > 0);
  const voll = spiel('flammenwerfer', 'haeufig', ['gedraenge']), a = gegner(voll.z, 100), b = gegner(voll.z, 160);
  lauf(voll.z, 20, L);
  nah(weg(a), (56 / 12) * 2 * 1.15); nah(weg(b), weg(a));
  const { z } = spiel('flammenwerfer', 'haeufig', ['kettenblitz']), c = gegner(z, 150), aussen = gegner(z, 150, 200);
  lauf(z, 330, L);
  assert.ok(weg(c) > 85);
  nah(weg(aussen), 22.4 * 1.6, 0.5);
});

test('Flammenwerfer mit Nachladen: jeder besiegte Gegner 1 Sekunde länger, höchstens doppelt so lang', () => {
  const { z, s, t } = spiel('flammenwerfer', 'haeufig', ['nachladen']);
  lauf(z, 1, L);
  const f = s.flammen.schulterL, toete = () => verletze(z, gegner(z, 500, 300, { leben: 1 }), 10, t.id);
  toete();
  assert.equal(f.bis - f.ab, 180);
  toete(); toete();
  assert.equal(f.bis - f.ab, 240);
  verletze(z, s, 1000); lauf(z, 2);
  assert.deepEqual(s.flammen, {});
});
