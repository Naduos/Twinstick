import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/waffen/index.js';
import '../src/ablauf/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { melde } from '../src/kern/systeme.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { alleSorten, beschreibung, einzigartigeSorten, freiePlaetze, neuerGegenstand, passtHinein, werteVon } from '../src/kern/gegenstaende.js';
import { gibVerbesserung } from '../src/kern/verbesserungen.js';
import { schiesse } from '../src/kern/geschosse.js';
import { baue } from '../src/kern/pixel/figur.js';

const X = 1000, Y = 720, VOR = { x: 1, y: 0 }, L = { ...LEER, schulterL: true }, R = { ...LEER, schulterR: true };
const ZIELT = { ...LEER, zielen: VOR, feuern: true }, FAHRT = { ...LEER, bewegen: VOR };
const nah = (a, b, genau = 1e-6) => assert.ok(Math.abs(a - b) < genau, `${a} statt ${b}`);

// Spieler 1 zielt nach rechts. slots: { schulterL: ['raketenwerfer', 'spiegeln'] }, ohne standardwaffe hat er keine
function spiel(slots = {}) {
  const z = neuesSpiel(1);
  setzeWelt(z, { ...leererRaum(2600, 1600), startplaetze: [{ x: X, y: Y }, { x: X, y: Y + 200 }] });
  const los = { ...LEER, zielen: VOR };
  spielSchritt(z, [los, los]);
  z.geschosse = [];
  const [s, t] = z.spieler, waffe = s.slots.standardwaffe;
  t.slots.standardwaffe = s.slots.standardwaffe = null;
  for (const [slot, [sorte, ...dazu]] of Object.entries(slots)) {
    const g = slot === 'standardwaffe' ? waffe : neuerGegenstand(z, sorte);
    g.erweiterungen = dazu.map((e) => neuerGegenstand(z, e));
    if (g === waffe) s.slots.standardwaffe = g; else melde(z, 'einbauen', { spieler: s, slot, gegenstand: g });
  }
  return { z, s, t, l: s.slots.schulterL, r: s.slots.schulterR };
}
const lauf = (z, n, e = LEER) => { for (let i = 0; i < n; i++) spielSchritt(z, [e, LEER]); };
const gegner = (z, dx, dy = 0, mehr = {}) => neuerGegner(z, { art: 'x', x: X + dx, y: Y + dy, radius: 20, leben: 10000, friert: true, ...mehr });
const weg = (g) => 10000 - g.leben;
const passtIn = (e) => [...alleSorten(), ...einzigartigeSorten()].filter((sorte) => beschreibung({ sorte }).art !== 'erweiterung' && passtHinein({ sorte: e }, { sorte })).sort();

test('Sechs einzigartige Gegenstände, jeder mit Bild und kurzer Zeile, Schulter-Tools mit 3 Plätzen, der Infuser ohne', () => {
  const { z } = spiel();
  assert.deepEqual(einzigartigeSorten().sort(), ['infuser', 'kernschmelze', 'spiegeln', 'standardisierung', 'tankmode', 'zeitstopp']);
  for (const sorte of einzigartigeSorten()) {
    const b = beschreibung({ sorte }), g = neuerGegenstand(z, sorte), zahl = (h, v) => baue(h, v, b.teile()).farben.filter(Boolean).length;
    assert.ok(b.kurz.length <= 35 && !b.kurz.includes('ß'), sorte);
    assert.ok(zahl(28, 18) > 40);
    if (b.art !== 'erweiterung') { assert.equal(freiePlaetze(g), b.art === 'schulter' ? 3 : 0); assert.equal(zahl(28, 18), zahl(40, 40), sorte); }
  }
});

test('Sie passen nur dort hinein, wo es abgesprochen ist', () => {
  assert.deepEqual(passtIn('spiegeln'), ['granatwerfer', 'raketenwerfer', 'standardwaffe']);
  assert.deepEqual(passtIn('standardisierung'), ['flammenwerfer', 'granatwerfer', 'raketenwerfer', 'schockwelle', 'sprint']);
  assert.deepEqual(passtIn('kernschmelze'), ['granatwerfer', 'raketenwerfer']);
  const in_ = (sorte) => alleSorten('erweiterung').filter((e) => passtHinein({ sorte: e }, { sorte })).sort();
  assert.deepEqual(in_('zeitstopp'), ['ladung', 'langzeit', 'nachladen', 'schnellfeuer']);
  assert.deepEqual(in_('tankmode'), ['ladung', 'schnellfeuer']);
});

test('Zeitstopp: 3 Sekunden steht alles, der Spieler fährt, Schüsse hängen und fliegen danach', () => {
  const { z, s, l } = spiel({ schulterL: ['zeitstopp'], standardwaffe: ['standardwaffe'] }), g = gegner(z, 300);
  schiesse(z, { x: X, y: Y - 200, richtung: VOR, team: 'gegner', schaden: 1, tempo: 100 });
  lauf(z, 1, L);
  const da = z.schritt, kugel = z.geschosse[0].x;
  assert.ok(z.zeitstopp);
  lauf(z, 179, { ...FAHRT, zielen: VOR, feuern: true });
  assert.ok(z.zeitstopp);
  assert.equal(z.schritt, da);
  assert.equal(z.geschosse[0].x, kugel);
  assert.ok(s.x > X + 1000);
  assert.equal(weg(g), 0);
  assert.equal(z.geschosse.filter((o) => o.team === 'spieler').length, 9);     // 3 pro Sekunde
  lauf(z, 1);
  assert.equal(z.zeitstopp, null);
  nah(l.bereitAb - z.schritt, 25 * 60);                 // lädt erst danach
  lauf(z, 2);
  assert.ok(z.geschosse[0].x > kugel);
  assert.deepEqual(JSON.parse(JSON.stringify(z)), z);
});

test('Zeitstopp: Sprint und Flamme treffen erst am Ende, das andere Tool lädt weiter', () => {
  for (const [sorte, schaden] of [['sprint', 25], ['flammenwerfer', 70]]) {
    const { z, r } = spiel({ schulterL: ['zeitstopp'], schulterR: [sorte] }), a = gegner(z, 120), b = gegner(z, -500);
    lauf(z, 1, { ...L, bewegen: VOR });
    lauf(z, 1, { ...R, bewegen: VOR });
    lauf(z, 177);
    assert.deepEqual([weg(a), weg(b)], [0, 0], sorte);
    const rest = r.bereitAb - z.schritt;
    assert.equal(rest, (sorte === 'sprint' ? 240 : 360) - 177, sorte);
    lauf(z, 3);
    assert.ok(!z.zeitstopp && weg(a) >= schaden * 0.999, `${sorte}: ${weg(a)}`);
    assert.equal(weg(b), 0);
  }
});

test('Zeitstopp: Die Schockwelle läuft erst danach los, vom Ort, an dem sie ausgelöst wurde', () => {
  const { z, s } = spiel({ schulterL: ['zeitstopp'], schulterR: ['schockwelle'] }), direkt = gegner(z, 25), weiter = gegner(z, 130);
  lauf(z, 1, L);
  lauf(z, 1, R);
  lauf(z, 178, { ...LEER, bewegen: { x: -1, y: 0 } });
  assert.deepEqual([weg(direkt), weg(weiter), s.wellen.length], [0, 0, 1]);
  assert.ok(s.x < X - 500);
  lauf(z, 26);
  assert.deepEqual([weg(direkt), weg(weiter), s.wellen.length], [40, 40, 0]);
});

test('Zeitstopp mit Ladung: der nächste erst nach 3 Sekunden, mit Nachladen kürzer, höchstens halb so lang', () => {
  const a = spiel({ schulterL: ['zeitstopp', 'ladung'] });
  lauf(a.z, 1, L); lauf(a.z, 90); lauf(a.z, 1, L); lauf(a.z, 89);
  assert.equal(a.z.zeitstopp, null);
  lauf(a.z, 178); lauf(a.z, 1, L);
  assert.equal(a.z.zeitstopp, null);
  lauf(a.z, 1); lauf(a.z, 1, L);
  assert.ok(a.z.zeitstopp);
  const { z, l } = spiel({ schulterL: ['zeitstopp', 'nachladen'] }), toete = (n) => { for (let i = 0; i < n; i++) verletze(z, gegner(z, 500, 300, { leben: 1 }), 1, 1); };
  lauf(z, 1, L); lauf(z, 180);
  const voll = l.bereitAb;
  toete(3);
  assert.equal(voll - l.bereitAb, 180);
  toete(30);
  assert.equal(voll - l.bereitAb, 750);
  const c = spiel({ schulterL: ['zeitstopp', 'nachladen'] });
  lauf(c.z, 1, L); lauf(c.z, 180 + 181);
  const vorher = c.l.bereitAb;
  verletze(c.z, gegner(c.z, 500, 300, { leben: 1 }), 1, 1);
  assert.equal(c.l.bereitAb, vorher);
});

test('Spiegeln: Vorn und hinten getauscht, gleiche Seite, 60 % Schaden, auch für die Drohne', () => {
  const { z } = spiel({ schulterL: ['raketenwerfer', 'spiegeln', 'explosiv'] });
  lauf(z, 1, L);
  const [v, h] = z.geschosse;
  assert.equal(z.geschosse.length, 2);
  nah(h.y, v.y); nah(h.richtung.y, v.richtung.y); nah(h.richtung.x, -v.richtung.x);
  assert.ok(v.x > X && h.x < X && Math.abs(v.y - Y) > 10);
  nah(h.explosion.schaden, v.explosion.schaden * 0.6);
  nah(h.explosion.dazu.schaden, v.explosion.dazu.schaden * 0.6);
  const d = spiel({ standardwaffe: ['standardwaffe', 'spiegeln', 'streuschuss'] });
  lauf(d.z, 1, ZIELT);
  assert.equal(d.z.geschosse.length, 6);
  assert.equal(d.z.geschosse.filter((g) => g.richtung.x < 0 && g.x < X).length, 3);
  const e = spiel({ standardwaffe: ['standardwaffe', 'spiegeln'] });
  gibVerbesserung(e.z, e.s, 'drohne');
  gegner(e.z, 300);
  lauf(e.z, 2);
  assert.equal(e.z.geschosse.length, 2);
});

test('Spiegeln: Die Granate landet genauso weit hinten, vor einer Wand kürzer', () => {
  const { z, s } = spiel({ schulterL: ['granatwerfer', 'spiegeln'] }), vorn = gegner(z, 320), hinten = gegner(z, -320);
  lauf(z, 21, { ...L, zielen: VOR });
  lauf(z, 1);
  assert.equal(z.geschosse.length, 2);
  const [v, h] = z.geschosse;
  nah(v.weit, h.weit); nah(v.y, h.y);
  lauf(z, 60);
  nah(weg(vorn), 45); nah(weg(hinten), 27);
  s.x = s.altX = 150;
  lauf(z, 300);
  lauf(z, 21, L); lauf(z, 1);
  assert.ok(z.geschosse[1].weit < 120 && z.geschosse[0].weit > 250);
});

test('Standardisierung: ein Drittel kürzer, löst nur beim Zielen von selbst aus, die Taste macht nichts', () => {
  const { z, l } = spiel({ schulterL: ['raketenwerfer', 'standardisierung'] });
  nah(1 / werteVon(l).schussrate, 4 * 2 / 3);
  lauf(z, 5, L);
  assert.equal(z.geschosse.length, 0);
  lauf(z, 1, ZIELT);
  assert.equal(z.geschosse.length, 1);
  z.geschosse = [];
  lauf(z, 159, ZIELT); assert.equal(z.geschosse.length, 0);
  lauf(z, 1, ZIELT); assert.equal(z.geschosse.length, 1);
  const w = spiel({ schulterL: ['schockwelle', 'standardisierung'] });
  lauf(w.z, 1);
  assert.equal(w.s.wellen.length, 1);
  const sprint = spiel({ schulterL: ['sprint', 'standardisierung'] });
  lauf(sprint.z, 3, { ...ZIELT, bewegen: { x: 0, y: 1 } });
  assert.ok(sprint.s.x > X + 50);
  nah(sprint.s.y, Y);
});

test('Standardisierung: Die Granate fliegt auf den nächsten Gegner auf der Ziellinie, sonst mittelweit', () => {
  const weit = (...wo) => {
    const { z } = spiel({ schulterL: ['granatwerfer', 'standardisierung'] });
    for (const [x, y] of wo) gegner(z, x, y);
    lauf(z, 1, ZIELT);
    return z.geschosse[0].x + z.geschosse[0].richtung.x * z.geschosse[0].rest - X;
  };
  nah(weit([440, 30], [200, 300], [-100, 0], [500, 0]), 440, 9);
  nah(weit(), 300, 9);
});

test('Tankmode: 0,4 Sekunden Umbau im Stehen, dann halb so schnell, 0,4 zurück und 5 Sekunden Cooldown', () => {
  const { z, s, l } = spiel({ schulterL: ['tankmode'], schulterR: ['sprint'], standardwaffe: ['standardwaffe'] });
  lauf(z, 1, L);
  const e = { ...FAHRT, zielen: VOR, feuern: true };
  lauf(z, 24, e);
  assert.equal(z.geschosse.length, 0);
  assert.equal(s.tank.weit, 24);
  lauf(z, 35, e); assert.equal(z.geschosse.length, 0);
  lauf(z, 1, e); assert.equal(z.geschosse.length, 1);     // 0,6 Sekunden Anlauf
  nah(z.geschosse[0].schaden, 12.5);
  nah(s.feuer.bereitAb - z.schritt, 60 / 4.5, 1);
  lauf(z, 1, R);
  assert.equal(s.sprint, null);
  nah(s.x, X + 36 * 380 * 0.5 / 60, 0.01);              // beim Umbau stand er, der letzte Schritt war ohne Stick
  lauf(z, 1, L);
  const ab = z.schritt;
  z.geschosse = [];
  const stelle = s.x + 380 * 0.5 / 60;
  while (s.tank) { lauf(z, 1, e); assert.equal(z.geschosse.length, 0); }
  assert.ok(z.schritt - ab >= 23 && z.schritt - ab <= 25, `${z.schritt - ab}`);
  assert.equal(l.bereitAb - z.schritt, 300);
  assert.ok(s.x <= stelle + 0.01);
  lauf(z, 10, e);
  assert.ok(s.x > stelle + 50 && z.geschosse.length > 0);
  lauf(z, 1, L); assert.equal(s.tank, null);
  lauf(z, 300); lauf(z, 1, L); assert.ok(s.tank);
  melde(z, 'ausbauen', { spieler: s, slot: 'schulterL' });
  lauf(z, 50);
  assert.equal(s.tank, null);
});

test('Tankmode: Das andere Tool macht 25 % mehr Schaden, lädt schneller und schießt nicht beim Umbau', () => {
  const { z, r } = spiel({ schulterL: ['tankmode'], schulterR: ['raketenwerfer'] });
  lauf(z, 1, L); lauf(z, 1, R); lauf(z, 1);
  assert.equal(z.geschosse.length, 0);
  lauf(z, 100); lauf(z, 1, R);
  nah(z.geschosse[0].explosion.schaden, 75);
  let n = 0;
  while (z.schritt < r.bereitAb) { lauf(z, 1); n++; }
  nah(n, 160, 1.5);
});

test('Kernschmelze: Statt der Explosion macht eine Fläche in 3 Sekunden doppelt so viel Schaden', () => {
  const { z } = spiel({ schulterL: ['raketenwerfer', 'kernschmelze'] }), g = gegner(z, 300);
  lauf(z, 1, L);
  while (!z.flaechen.length) lauf(z, 1);
  assert.equal(weg(g), 0);
  lauf(z, 200);
  nah(weg(g), 120);
  assert.equal(z.flaechen.length, 0);
  const lang = neuerGegenstand(z, 'raketenwerfer');
  assert.ok(!passtHinein({ sorte: 'langzeit' }, lang));
  lang.erweiterungen = [neuerGegenstand(z, 'kernschmelze')];
  assert.ok(passtHinein({ sorte: 'langzeit' }, lang) && passtHinein({ sorte: 'nachladen' }, lang));
  lang.erweiterungen.push(neuerGegenstand(z, 'langzeit'));
  nah(werteVon(lang).schmelzdauer, 4.2);
});

test('Kernschmelze mit Nachladen: Jeder besiegte Gegner lässt sie eine Sekunde länger liegen', () => {
  const { z } = spiel({ schulterL: ['raketenwerfer', 'kernschmelze', 'nachladen'] });
  gegner(z, 300);
  lauf(z, 1, L);
  while (!z.flaechen.length) lauf(z, 1);
  const { bis } = z.flaechen[0];
  verletze(z, gegner(z, 500, 300, { leben: 1 }), 1, 1);
  assert.equal(z.flaechen[0].bis, bis + 60);
});

test('Tankmode: Mit Speed-Boost fährt er auch nur halb so schnell', () => {
  const { z, s } = spiel({ schulterL: ['tankmode'] });
  gibVerbesserung(z, s, 'speedboost');
  lauf(z, 1, L); lauf(z, 25);
  lauf(z, 60, FAHRT);
  nah(s.x - X, 380 * 1.25 * 0.5, 0.01);
});
