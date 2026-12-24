import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { bewegeKreis, inWand } from '../src/kern/kollision.js';
import { eckwand, ellipse } from '../src/kern/formen.js';
import { schiesse } from '../src/kern/geschosse.js';
import { testraum } from '../src/kern/testhilfe.js';
import { neuerZufall, zufall } from '../src/kern/zufall.js';
import { LEER, stick } from '../src/kern/eingabe/format.js';

const mit = (...waende) => { const w = leererRaum(); w.waende.push(...waende); return { welt: w }; };
// Lange Wand in 45 Grad: Linie y = x, die Wand liegt darunter.
const schraeg = [{ x: 400, y: 400 }, { x: 1200, y: 1200 }, { x: 1150, y: 1250 }, { x: 350, y: 450 }];

test('Eckwand: Reihenfolge der Ecken ist egal, Einbuchtungen werden abgelehnt', () => {
  const a = eckwand(schraeg), b = eckwand([...schraeg].reverse());
  for (const [x, y] of [[800, 820], [800, 700], [360, 360], [1000, 1010]]) {
    assert.equal(inWand(mit(a), x, y, 26), inWand(mit(b), x, y, 26));
  }
  assert.deepEqual([a.x, a.y, a.b, a.h], [350, 400, 850, 850]);
  assert.throws(() => eckwand([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 20, y: 20 }, { x: 0, y: 100 }]));
  assert.throws(() => eckwand([{ x: 0, y: 0 }, { x: 50, y: 50 }, { x: 100, y: 100 }]));
});

test('An einer schrägen Wand gleitet man entlang', () => {
  const z = mit(eckwand(schraeg)), k = { x: 700, y: 600, radius: 26 };
  for (let i = 0; i < 40; i++) bewegeKreis(z, k, 0, 6);      // nach unten gegen die Schräge
  const abstand = (k.x - k.y) / Math.SQRT2;
  assert.ok(Math.abs(abstand - 26) < 0.01, `Abstand ${abstand}`);
  assert.ok(k.x > 780, `kommt voran: ${k.x}`);
});

test('Wer mitten in einer Eckwand steckt, kommt heraus', () => {
  const z = mit(eckwand(schraeg));
  for (const [x, y] of [[800, 800], [800, 840], [775, 825], [401, 401]]) {
    const k = { x, y, radius: 26 };
    bewegeKreis(z, k, 0, 0);
    assert.ok(!inWand(z, k.x, k.y, 25.99), `${x},${y}`);
  }
});

test('In einem runden Raum kommt man überall am Rand herum und nie hinaus', () => {
  const innen = ellipse(1000, 700, 400, 250), aussen = ellipse(1000, 700, 440, 290);
  const z = mit(...innen.map((p, i) => { const j = (i + 1) % innen.length; return eckwand([p, innen[j], aussen[j], aussen[i]]); }));
  for (const p of innen) assert.ok(Math.abs(((p.x - 1000) / 400) ** 2 + ((p.y - 700) / 250) ** 2 - 1) < 1e-9);
  const k = { x: 1000, y: 700, radius: 26 }, viertel = new Set();
  for (let i = 0; i < 2000; i++) {                            // Druck nach außen, dabei im Kreis herum
    const w = i / 150;
    const vx = k.x, vy = k.y;
    bewegeKreis(z, k, Math.cos(w) * 6, Math.sin(w) * 6);
    assert.ok(!inWand(z, k.x, k.y, 25.99));
    assert.ok(((k.x - 1000) / 400) ** 2 + ((k.y - 700) / 250) ** 2 < 1);
    if (i > 200) viertel.add(`${k.x > 1000}${k.y > 700}`);
    assert.ok(Math.hypot(k.x - vx, k.y - vy) < 7, 'kein Sprung');
  }
  assert.equal(viertel.size, 4);
});

test('Im Trichter bleibt man stehen, wo es zu eng wird, und kommt wieder heraus', () => {
  const oben = eckwand([{ x: 200, y: 690 }, { x: 800, y: 400 }, { x: 800, y: 300 }, { x: 200, y: 600 }]);
  const unten = eckwand([{ x: 200, y: 710 }, { x: 800, y: 1000 }, { x: 800, y: 1100 }, { x: 200, y: 800 }]);
  const z = mit(oben, unten), k = { x: 700, y: 720, radius: 26 };
  for (let i = 0; i < 300; i++) { bewegeKreis(z, k, -6, 0); assert.ok(!inWand(z, k.x, k.y, 25.99), `Schritt ${i}`); }
  assert.ok(k.x < 300 && k.x > 200, `Ende bei ${k.x}`);
  const eng = k.x;
  for (let i = 0; i < 20; i++) bewegeKreis(z, k, 6, 0);
  assert.ok(k.x > eng + 100);
});

test('Schräge Wände stoppen Geschosse, auch sehr schnelle', () => {
  for (const tempo of [900, 9000]) {
    const z = neuesSpiel(1), w = leererRaum();
    w.waende.push(eckwand([{ x: 1500, y: 600 }, { x: 1700, y: 800 }, { x: 1690, y: 810 }, { x: 1490, y: 610 }]));
    setzeWelt(z, w);
    spielSchritt(z, [LEER, null]);
    const g = schiesse(z, { x: 1300, y: 700, richtung: { x: 1, y: 0 }, team: 'spieler', schaden: 1, tempo });
    for (let i = 0; i < 60; i++) spielSchritt(z, [LEER, null]);
    assert.ok(g.weg && g.x > 1570 && g.x < 1605, `Tempo ${tempo}: ${g.x}`);
  }
});

test('Zufällige Fahrten zwischen vielen schrägen Wänden: niemand steckt fest, alles bleibt wiederholbar', () => {
  for (let lauf = 0; lauf < 12; lauf++) {
    const q = neuerZufall(lauf + 1), w = leererRaum(4000, 3000);
    if (lauf === 0) w.waende = testraum().waende;
    else for (let i = 0; i < 120; i++) {
      const x = 100 + zufall(q) * 3700, y = 100 + zufall(q) * 2700;
      if (Math.abs(x - 2000) < 300 && Math.abs(y - 1500) < 300) continue;
      const pr = ellipse(x, y, 30 + zufall(q) * 90, 30 + zufall(q) * 90, 2).filter(() => zufall(q) < 0.7);
      if (pr.length >= 3) w.waende.push(eckwand(pr));
    }
    if (lauf === 0) { w.breite = 2560; w.hoehe = 1440; w.start = { x: 1280, y: 720 }; }
    const a = neuesSpiel(lauf), b = neuesSpiel(lauf);
    setzeWelt(a, w); setzeWelt(b, JSON.parse(JSON.stringify(w)));
    let e = [LEER, LEER];
    for (let i = 0; i < 1500; i++) {
      if (i % 30 === 0) e = [0, 1].map(() => ({ ...LEER, bewegen: stick(zufall(q) * 2 - 1, zufall(q) * 2 - 1) }));
      spielSchritt(a, e); spielSchritt(b, e);
      for (const s of a.spieler) assert.ok(!inWand(a, s.x, s.y, s.radius - 0.01), `Lauf ${lauf}, Schritt ${i}`);
    }
    assert.equal(JSON.stringify(a), JSON.stringify(b));
  }
});
