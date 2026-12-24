import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { schiesse } from '../src/kern/geschosse.js';
import { neuerGegner } from '../src/kern/schaden.js';
import { explosionsschaden, EXPLOSIVFASS } from '../src/kern/einrichtung.js';
import { imWeg } from '../src/kern/kollision.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { neuerZufall, zufall } from '../src/kern/zufall.js';
import { baue } from '../src/kern/pixel/figur.js';
import { alsTruemmer, gefaerbt, mitRissen } from '../src/kern/pixel/schaeden.js';

const START = { x: 1280, y: 720 };
const kiste = (extra = {}) => ({ art: 'kiste', x: 1500, y: 720, b: 56, h: 56, hoch: true, haelt: 'mittel', ...extra });
const fass = (x, y = 720) => ({ art: 'fass', x, y, radius: 21, hoch: true, haelt: 'leicht', explosiv: EXPLOSIVFASS });
function spiel(einrichtung, mehr = {}) {
  const z = neuesSpiel(1);
  setzeWelt(z, { ...leererRaum(), start: START, startplaetze: [{ x: 1000, y: 720 }, { x: 1000, y: 900 }], einrichtung, ...mehr });
  spielSchritt(z, [LEER, null]);
  return z;
}
const warte = (z, n, e = LEER) => { for (let i = 0; i < n; i++) spielSchritt(z, [e, null]); };
const schuss = (z, extra = {}) => {
  schiesse(z, { x: 1400, y: 720, richtung: { x: 1, y: 0 }, team: 'spieler', schaden: 10, tempo: 900, ...extra });
  warte(z, 20);
};

test('Einrichtung zählt Schüsse, nicht Schaden: 2, 5 und 10', () => {
  for (const [haelt, n] of [['leicht', 2], ['mittel', 5], ['schwer', 10]]) {
    const z = spiel([kiste({ haelt })]);
    for (let i = 1; i < n; i++) schuss(z, { schaden: 999 });
    assert.equal(z.einrichtung.length, 1, haelt);
    schuss(z);
    assert.deepEqual([z.einrichtung.length, z.truemmer.length], [0, 1], haelt);
  }
});

test('Starke Waffen zählen als mehrere Schüsse, Unzerstörbares hält alles aus', () => {
  const z = spiel([kiste()]);
  schuss(z, { zaehltAls: 5 });
  assert.equal(z.einrichtung.length, 0);
  const fest = spiel([kiste({ haelt: undefined })]);
  schuss(fest, { zaehltAls: 500 });
  explosionsschaden(fest, { x: 1450, y: 720, radius: 130, schaden: 30, von: null });
  assert.equal(fest.einrichtung.length, 1);
});

test('Gegnerschüsse werden aufgehalten, beschädigen aber nichts', () => {
  const z = spiel([kiste({ x: 1200, haelt: 'leicht' })]);
  for (let i = 0; i < 5; i++) schuss(z, { richtung: { x: -1, y: 0 }, team: 'gegner' });
  assert.deepEqual([z.einrichtung[0].rest, z.spieler[0].leben, z.geschosse.length], [2, 100, 0]);
});

test('Über niedrige Dinge fliegen Schüsse hinweg, durchfahren geht nicht', () => {
  const z = spiel([kiste({ hoch: false })]);
  const g = neuerGegner(z, { art: 'x', x: 1600, y: 720, radius: 20, leben: 30 });
  schuss(z);
  assert.deepEqual([g.leben, z.einrichtung[0].rest], [20, 5]);
  const s = z.spieler[0];
  s.x = 1420; s.y = 720;
  warte(z, 60, { ...LEER, bewegen: { x: 1, y: 0 } });
  assert.ok(s.x <= 1500 - 28 - s.radius, `${s.x}`);
});

test('Ein Fass blinkt eine halbe Sekunde, trifft dann Spieler und Gegner und hinterlässt Trümmer', () => {
  const z = spiel([fass(1500)]);
  const s = z.spieler[0], g = neuerGegner(z, { art: 'x', x: 1500, y: 860, radius: 20, leben: 50 });
  s.x = 1500; s.y = 600;
  z.einrichtung[0].rest = 1;
  schiesse(z, { x: 1470, y: 720, richtung: { x: 1, y: 0 }, team: 'spieler', schaden: 10, tempo: 900 });
  warte(z, 1);
  assert.equal(z.einrichtung[0].knalltAb, z.schritt + 30);
  warte(z, 29);
  assert.deepEqual([s.leben, g.leben, z.einrichtung.length], [100, 50, 1]);
  warte(z, 1);
  assert.deepEqual([s.leben, g.leben, z.einrichtung.length, z.truemmer.length], [70, 20, 0, 1]);
  warte(z, 40);
  assert.equal(z.knalle.length, 0);
});

test('Eine Explosion zerstört alles Zerstörbare im Kreis, Fässer zünden nacheinander', () => {
  const z = spiel([fass(1500), fass(1620), fass(1740), kiste({ y: 800, haelt: 'schwer' }), kiste({ y: 640, hoch: false }), kiste({ y: 1000 })]);
  schuss(z, { zaehltAls: 2 });
  const knalle = new Set();
  for (let i = 0; i < 120; i++) { warte(z, 1); for (const k of z.knalle) knalle.add(k.ab); }
  const [a, b, c] = [...knalle];
  assert.deepEqual([b - a, c - b, knalle.size], [30, 30, 3]);
  assert.deepEqual(z.einrichtung.map((d) => d.y), [1000]);
});

test('Nur Wände schützen vor Explosionen, Einrichtung nicht', () => {
  const e = { x: 1500, y: 720, radius: 130, schaden: 30, von: null };
  for (const [mehr, dinge, leben] of [
    [{}, [kiste({ x: 1420, haelt: undefined })], 70],
    [{ waende: [{ x: 1400, y: 500, b: 40, h: 440 }] }, [kiste({ x: 1370, y: 640 })], 100],
  ]) {
    const z = spiel(dinge, mehr);
    z.spieler[0].x = 1360; z.spieler[0].y = 720;
    explosionsschaden(z, e);
    assert.deepEqual([z.spieler[0].leben, z.einrichtung.length], [leben, 1]);
  }
});

test('Trümmer stehen nicht im Weg und sind im nächsten Level weg, der Weg wird sofort frei', () => {
  const z = spiel([kiste({ haelt: 'leicht' })]);
  assert.ok(imWeg(z, 1500, 720, 26));
  schuss(z); schuss(z);
  assert.ok(!imWeg(z, 1500, 720, 26));
  setzeWelt(z, leererRaum());
  warte(z, 1);
  assert.deepEqual([z.truemmer, z.einrichtung], [[], []]);
});

test('Jeder Spieler hat seinen eigenen Startplatz, sonst stehen sie nebeneinander', () => {
  const z = neuesSpiel(1);
  setzeWelt(z, { ...leererRaum(), startplaetze: [{ x: 1000, y: 500 }, { x: 1500, y: 800 }] });
  spielSchritt(z, [LEER, LEER]);
  z.spieler.forEach((s) => { s.x = 1200; });
  setzeWelt(z, { ...z.welt });
  spielSchritt(z, [LEER, LEER]);
  assert.deepEqual(z.spieler.map((s) => [s.x, s.y]), [[1000, 500], [1500, 800]]);
  setzeWelt(z, leererRaum());
  spielSchritt(z, [LEER, LEER]);
  assert.deepEqual(z.spieler.map((s) => s.x), [1235, 1325]);
});

test('Niemand steckt in runder oder eckiger Einrichtung, auch nach Speichern gleich', () => {
  const q = neuerZufall(4), dinge = [];
  for (let i = 0; i < 90; i++) {
    const x = 100 + zufall(q) * 2300, y = 100 + zufall(q) * 1200;
    if (Math.abs(x - 1000) < 150 && Math.abs(y - 720) < 150) continue;
    dinge.push(i % 2 ? fass(x, y) : kiste({ x, y, b: 40 + zufall(q) * 100, hoch: i % 4 === 0 }));
  }
  let a = spiel(dinge), b = spiel(dinge), e = LEER;
  for (let i = 0; i < 3000; i++) {
    if (i % 40 === 0) e = { ...LEER, bewegen: { x: zufall(q) * 1.4 - 0.7, y: zufall(q) * 1.4 - 0.7 } };
    if (i % 15 === 0) for (const z of [a, b]) schiesse(z, { x: z.spieler[0].x, y: z.spieler[0].y, richtung: { x: 1, y: 0 }, team: 'spieler', schaden: 1, tempo: 900 });
    warte(a, 1, e); warte(b, 1, e);
    const s = a.spieler[0];
    if (!s.tot) assert.ok(!imWeg(a, s.x, s.y, s.radius - 1), `${i}`);
    if (i === 300) b = JSON.parse(JSON.stringify(b));
  }
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});

test('Risse, Aufblitzen und Trümmer verändern das Bild und sind immer gleich', () => {
  const bild = baue(24, 24, [{ form: 'kasten', b: 20, h: 20, farbe: 'kiste', ton: 3 }]);
  for (const f of [mitRissen, alsTruemmer, (b) => gefaerbt(b, '#ffffff')]) {
    const neu = f(bild);
    assert.equal(neu.farben.length, bild.farben.length);
    assert.notDeepEqual(neu.farben, bild.farben);
    assert.deepEqual(f(bild), neu);
  }
});
