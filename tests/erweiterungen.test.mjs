import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/waffen/index.js';
import '../src/funde/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { melde } from '../src/kern/systeme.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { alleSorten, beschreibung, neuerGegenstand, passtHinein, stecktSchon, werteVon } from '../src/kern/gegenstaende.js';
import { ladestand } from '../src/kern/ladungen.js';
import { EXPLOSION, FLAECHE } from '../src/waffen/treffer.js';
import { neueBeute } from '../src/funde/beute.js';
import { punktreihe } from '../src/anzeige/schulterfelder.js';

const X = 1000, Y = 720, L = { ...LEER, schulterL: true }, VOR = { x: 1, y: 0 }, FEUER = { ...LEER, zielen: VOR, feuern: true };
const nah = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} statt ${b}`);

// Spieler 1 zielt nach rechts. slots: { schulterL: ['raketenwerfer', 'ladung'] }, Erweiterungen auf Wunsch 'ladung:selten'
function spiel(slots = {}) {
  const z = neuesSpiel(1);
  setzeWelt(z, { ...leererRaum(), startplaetze: [{ x: X, y: Y }, { x: X, y: Y + 200 }] });
  const los = { ...LEER, zielen: VOR };
  spielSchritt(z, [los, los]);
  z.geschosse = [];
  const [s, t] = z.spieler;
  const waffe = s.slots.standardwaffe;
  t.slots.standardwaffe = s.slots.standardwaffe = null;
  for (const [slot, [sorte, ...dazu]] of Object.entries(slots)) {
    const g = slot === 'standardwaffe' ? waffe : neuerGegenstand(z, sorte);
    g.erweiterungen = dazu.map((e) => neuerGegenstand(z, ...e.split(':')));
    if (g === waffe) s.slots.standardwaffe = g; else melde(z, 'einbauen', { spieler: s, slot, gegenstand: g });
  }
  return { z, s, t, g: s.slots.schulterL };
}
const lauf = (z, n, e = LEER) => { for (let i = 0; i < n; i++) spielSchritt(z, [e, LEER]); };
const gegner = (z, dx, dy = 0, mehr = {}) => neuerGegner(z, { art: 'x', x: X + dx, y: Y + dy, radius: 20, leben: 10000, friert: true, ...mehr });
const weg = (g) => 10000 - g.leben;
const toete = (z, von) => verletze(z, gegner(z, 500, 300, { leben: 1 }), 10, von);

test('Alles mit Explosion oder Fläche hat die Werte dafür', () => {
  for (const sorte of [...alleSorten('schulter'), ...alleSorten('ruecken'), 'standardwaffe']) {
    const { keywords, werte } = beschreibung({ sorte }), soll = { ...(keywords.includes('flaeche') && FLAECHE), ...(keywords.includes('explosion') && EXPLOSION), ...(keywords.includes('projektil') && { knall: 0, ...FLAECHE, ...EXPLOSION }), ...(keywords.includes('cooldown') && sorte !== 'standardwaffe' && { ladungen: 0 }) };
    for (const [name, wert] of Object.entries(soll)) assert.deepEqual(werte[name], wert, `${sorte}: ${name}`);
  }
});

test('Ladung: Tool lässt sich mehrmals hintereinander benutzen, danach lädt eine nach der anderen', () => {
  const { z, g } = spiel({ schulterL: ['raketenwerfer', 'ladung:selten'] });
  for (let i = 0; i < 4; i++) { lauf(z, 1, L); lauf(z, 1); }
  assert.equal(z.geschosse.filter((o) => o.aussehen === 'rakete').length, 3);
  lauf(z, 233);
  assert.equal(ladestand(z, g).bereit, 1);
  lauf(z, 240);
  assert.equal(ladestand(z, g).bereit, 2);
});

test('Ladung: Standardwaffe spart in der Pause Schüsse an und feuert sie dreimal so schnell', () => {
  const { z, s } = spiel({ standardwaffe: ['standardwaffe', 'ladung:selten'] });
  const zaehle = (n) => { const ids = new Set(); for (let i = 0; i < n; i++) { lauf(z, 1, FEUER); for (const o of z.geschosse) ids.add(o.id); } return ids.size; };
  assert.equal(zaehle(60), 3);
  lauf(z, 15); assert.equal(s.feuer.gespart, 0);
  lauf(z, 200); assert.equal(s.feuer.gespart, 4);
  z.geschosse = [];
  assert.equal(zaehle(60), 4 + 2);                     // 4 im Abstand von 7 Schritten, dann wieder alle 20
  assert.equal(s.feuer.gespart, 0);
});

test('Explosiv: Standardwaffe knallt bei Gegnern und Wänden und bekommt die Keywords', () => {
  const { z, s, t } = spiel({ standardwaffe: ['standardwaffe', 'explosiv'] }), waffe = s.slots.standardwaffe;
  for (const e of ['nachbeben', 'streubombe', 'implosion', 'gedraenge', 'groesse']) assert.ok(passtHinein({ sorte: e }, waffe), e);
  const a = gegner(z, 200), b = gegner(z, 240, 70);
  lauf(z, 1, FEUER); lauf(z, 30);
  nah(weg(a), 11.8); nah(weg(b), 1.8);
  a.tot = b.tot = true;
  s.x = t.x = 2300;
  lauf(z, 120); z.knalle = [];
  lauf(z, 1, FEUER); lauf(z, 20);
  assert.equal(z.knalle.length, 1);
});

test('Explosiv in der Rakete: zwei Explosionen zugleich, jede mit ihrem Feuer', () => {
  const { z } = spiel({ schulterL: ['raketenwerfer', 'explosiv', 'brennen'] }), a = gegner(z, 200);
  lauf(z, 1, L); while (!z.knalle.length) lauf(z, 1);
  assert.equal(z.knalle.length, 2);
  nah(weg(a), 70.8);
  nah(a.brennt.stapel.reduce((n, o) => n + o.schaden * 3, 0), 70.8 * 0.6);
});

test('Nachbeben, Streubombe, Implosion und Gedränge zusammen in der Rakete', () => {
  const { z } = spiel({ schulterL: ['raketenwerfer', 'nachbeben', 'streubombe', 'implosion', 'gedraenge'] }), a = gegner(z, 200), b = gegner(z, 220, 80), vorher = b.y;
  lauf(z, 1, L); while (!z.knalle.length) lauf(z, 1);
  nah(weg(a), 69); nah(weg(b), 69);
  assert.equal(z.geschosse.filter((o) => o.aussehen === 'bombe').length, 3);
  lauf(z, 15); assert.ok(b.y < vorher - 25);
  lauf(z, 80);
  assert.ok(weg(a) > 69 + 27 && z.folgeknalle.length === 0);
  assert.deepEqual(JSON.parse(JSON.stringify(z)), z);
});

test('Gedränge in der Schockwelle: Alle im Kreis zählen sofort und bekommen gleich viel', () => {
  const { z } = spiel({ schulterL: ['schockwelle', 'gedraenge'] }), liste = [gegner(z, 60), gegner(z, -90), gegner(z, 0, -150)];
  lauf(z, 1, L); lauf(z, 40);
  for (const g of liste) nah(weg(g), 52);
});

test('Nachladen: Jeder besiegte Gegner verlängert beide Schilde um 1 Sekunde, voller werden sie nicht', () => {
  const { z, s, t } = spiel({ schulterL: ['schildgenerator', 'nachladen'] });
  lauf(z, 1, L);
  const bis = s.schild.bis;
  verletze(z, s, 10);
  toete(z, s.id); toete(z, t.id);
  assert.deepEqual([s.schild.bis - bis, t.schild.bis - bis, s.schild.rest], [120, 120, 25]);
});

test('Notfall: unter 35 % Leben heilt die Reparatur mehr und der Schild ist stärker, jeder für sich', () => {
  const r = spiel({ ruecken: ['reparatur', 'notfall'] });
  r.s.leben = 5;
  for (let i = 0; i < 5; i++) toete(r.z, r.s.id);
  assert.equal(r.s.leben, 41);
  for (let i = 0; i < 5; i++) toete(r.z, r.s.id);
  assert.equal(r.s.leben, 61);
  const { z, s, t } = spiel({ schulterL: ['schildgenerator', 'notfall'] });
  t.leben = 20;
  lauf(z, 1, L);
  nah(s.schild.rest, 35); nah(t.schild.rest, 63);
});

test('Notfall in der Panzerung: 25 % weniger Schaden, aber nur mit wenig Leben, und nur einer passt hinein', () => {
  const { z, s } = spiel({ ruecken: ['panzerung', 'notfall'] });
  lauf(z, 1); verletze(z, s, 20); assert.equal(s.leben, 130);
  s.leben = 40; s.schonBis = 0;
  lauf(z, 1); verletze(z, s, 20); assert.equal(s.leben, 25);
  assert.ok(stecktSchon({ sorte: 'notfall' }, s.slots.ruecken));
  for (const sorte of ['reparatur', 'schildgenerator']) assert.ok(!stecktSchon({ sorte: 'notfall' }, { sorte, erweiterungen: [{ sorte: 'notfall' }] }), sorte);
});

test('Teilen: Mitspieler bekommt 15 % von Panzerung und Reparatur dazu und einen stärkeren Schild, der Träger behält alles', () => {
  const p = spiel({ ruecken: ['panzerung', 'teilen'] });
  lauf(p.z, 1);
  assert.deepEqual([p.s.maxLeben, p.t.maxLeben, p.t.leben], [150, 108, 108]);
  p.s.slots.ruecken = null; lauf(p.z, 1);
  assert.deepEqual([p.s.maxLeben, p.t.maxLeben], [100, 100]);
  const r = spiel({ ruecken: ['reparatur', 'teilen'] });
  r.s.leben = r.t.leben = 40;
  for (let i = 0; i < 5; i++) toete(r.z, r.t.id);
  assert.deepEqual([r.s.leben, r.t.leben], [60, 43]);
  r.t.leben = 65;
  for (let i = 0; i < 5; i++) toete(r.z, r.t.id);
  assert.deepEqual([r.s.leben, r.t.leben], [66, 66]);
  const { z, s, t } = spiel({ schulterL: ['schildgenerator', 'teilen:legendaer'] });
  lauf(z, 1, L);
  nah(s.schild.rest, 35); nah(t.schild.rest, 50.75);
});

test('Teilen kommt nur zu zweit als Fund vor', () => {
  const { z } = spiel(), arten = () => new Set(Array.from({ length: 1500 }, () => neueBeute(z, 'truhe').sorte));
  assert.ok(arten().has('teilen'));
  z.spieler.pop();
  assert.ok(!arten().has('teilen'));
});

test('Strahl mit Gedränge und mit Explosiv', () => {
  const eins = spiel({ standardwaffe: ['standardwaffe', 'strahl', 'gedraenge'] }), a = [gegner(eins.z, 200), gegner(eins.z, 300)];
  lauf(eins.z, 1, FEUER); lauf(eins.z, 2);
  for (const g of a) nah(weg(g), 7 * 1.15);
  const zwei = spiel({ standardwaffe: ['standardwaffe', 'strahl', 'explosiv'] }), b = [gegner(zwei.z, 200), gegner(zwei.z, 260)];
  assert.equal(werteVon(zwei.s.slots.standardwaffe).knallradius, 56);
  lauf(zwei.z, 1, FEUER); lauf(zwei.z, 2);
  for (const g of b) nah(weg(g), 7 + 1.26 * 1.25);
});

test('Punkte für Ladungen passen immer in ihre Breite', () => {
  for (const b of [39, 110]) for (let n = 1; n <= 41; n++) {
    const r = punktreihe(n, b);
    if (n <= b / 2) assert.equal(new Set(r.map((p) => p.x)).size, n);
    assert.ok(r.at(-1).x + r.at(-1).dick <= b + 1, `${n} in ${b}`);
  }
});
