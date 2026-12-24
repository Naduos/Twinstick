import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/level/index.js';
import { neueBasis } from '../src/level/basis.js';
import { SCHUB, bandUnter } from '../src/level/foerderband.js';
import { dreh } from '../src/level/gruppen.js';
import { messeWege } from '../src/level/wege.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { imWeg, inWand } from '../src/kern/kollision.js';
import { neuerGegner } from '../src/kern/schaden.js';
import { setzeWelt } from '../src/kern/welt.js';
import { neuerZufall } from '../src/kern/zufall.js';
import { SICHT_B, SICHT_H } from '../src/kern/werte.js';
import { LEER } from '../src/kern/eingabe/format.js';

// Mehr Maps prüfen: LEVEL_VON=100 LEVEL_ANZAHL=20 npm test
const VON = Number(process.env.LEVEL_VON ?? 1), ANZAHL = Number(process.env.LEVEL_ANZAHL ?? 6);
const maps = Array.from({ length: ANZAHL }, (_, i) => VON + i).flatMap((nr) =>
  [false, true].map((gefaengnis) => ({ name: `Startwert ${nr}${gefaengnis ? ', erstes Level' : ''}`, gefaengnis, welt: neueBasis(neuerZufall(nr), { gefaengnis }) })));
const jede = (f) => { for (const m of maps) f(m.welt, m.name, m.gefaengnis); };
const erste = maps.filter((m) => m.gefaengnis);
const zustand = (welt) => ({ welt, einrichtung: welt.einrichtung });
const in_ = (r, p) => p.x >= r.x && p.x <= r.x + r.b && p.y >= r.y && p.y <= r.y + r.h;

test('Besondere Räume gibt es einmal, die anderen mehrfach, der Schatzraum liegt abseits', () => {
  jede((w, name, gefaengnis) => {
    const anzahl = (typ) => w.raeume.filter((r) => r.typ === typ).length;
    for (const typ of ['schatzraum', 'kommando', 'aussicht']) assert.equal(anzahl(typ), 1, `${name}: ${typ}`);
    for (const typ of ['lager', 'computer', 'waffenlager', 'fabrik']) assert.ok(anzahl(typ) >= 2, `${name}: ${typ}`);
    assert.equal(anzahl('gefaengnis'), gefaengnis ? 1 : 0, name);
    assert.ok(w.raeume.every((r) => r.typ), name);
    assert.equal(w.raeume.find((r) => r.typ === 'schatzraum').hauptweg, false, name);
  });
});

test('Auch das erste Level ist wiederholbar und reines JSON', () => {
  const { welt } = erste[0];
  assert.equal(JSON.stringify(neueBasis(neuerZufall(VON), { gefaengnis: true })), JSON.stringify(welt));
  assert.deepEqual(JSON.parse(JSON.stringify(welt)), welt);
});

test('Kein Raum bleibt leer', () => {
  jede((w, name) => { for (const r of w.raeume) assert.ok(w.einrichtung.filter((d) => in_(r, d)).length >= 4, `${name}: ${r.typ} ${r.id}`); });
});

test('Einrichtung steht nicht in der Wand und nicht in Türen, Fenster stecken in der Wand', () => {
  jede((w, name) => {
    for (const d of w.einrichtung) assert.equal(inWand({ welt: w }, d.x, d.y, 1), d.art === 'fenster', `${name}: ${d.art} ${d.x},${d.y}`);
    for (const t of w.raeume.flatMap((r) => r.tueren)) {
      assert.ok(!imWeg(zustand(w), t.x + t.b / 2, t.y + t.h / 2, 30), `${name}: Tür`);
    }
  });
});

test('Jeder Raum und der Ausgang sind mit Einrichtung erreichbar, auch alle Gegner stehen frei', () => {
  jede((w, name) => {
    const { naechster } = messeWege(w, 10, 26), erreicht = (r) => naechster(r, r.x + r.b / 2, r.y + r.h / 2) >= 0;
    for (const t of w.raeume.flatMap((r) => r.tueren)) assert.ok(erreicht(t), name);
    assert.ok(erreicht(w.aufzuege.at(-1)), name);
    for (const g of w.gegnerplaetze) {
      assert.ok(!imWeg(zustand(w), g.x, g.y, 31), name);
      assert.ok(erreicht({ x: g.x - 10, y: g.y - 10, b: 20, h: 20 }), name);
      assert.equal(bandUnter({ welt: w }, g), undefined, name);
    }
    for (const r of w.raeume) if (r.typ !== 'gefaengnis' && !w.tuerraeume.some((t) => t.raum === r.id)) assert.ok(w.gegnerplaetze.filter((g) => g.raum === r.id).length >= 2, `${name}: ${r.typ}`);
  });
});

test('Einrichtung in Gängen steht nur in breiten', () => {
  let anzahl = 0;
  jede((w, name) => {
    for (const d of w.einrichtung) {
      if (d.art === 'fenster' || w.raeume.some((r) => in_(r, d))) continue;
      anzahl++;
      assert.ok(w.gaenge.some((g) => g.breite >= 200 && g.stuecke.some((s) => in_(s, d))), `${name}: ${d.art}`);
      assert.ok(['kiste', 'fass', 'explosivfass'].includes(d.art), name);
    }
  });
  assert.ok(anzahl > 0);
});

test('Gefängnis: beide starten in verschiedenen offenen Zellen und kommen hinaus, die anderen sind zu', () => {
  for (const { welt: w, name } of erste) {
    const [r] = w.raeume, [a, b] = w.startplaetze, { naechster } = messeWege(w, 10, 26);
    assert.equal(r.form, 'rechteck');
    assert.ok(!w.aufzuege.some((x) => x.zweck === 'start'), name);
    for (const s of [a, b]) {
      assert.ok(in_(r, s) && !imWeg(zustand(w), s.x, s.y, 26), name);
      assert.ok(naechster({ x: s.x - 10, y: s.y - 10, b: 20, h: 20 }, s.x, s.y) >= 0, `${name}: kommt nicht hinaus`);
    }
    assert.ok(Math.abs(a.x - b.x) + Math.abs(a.y - b.y) >= 200, name);
    assert.ok(Math.abs(a.x - b.x) <= SICHT_B - 96 && Math.abs(a.y - b.y) <= SICHT_H - 96, name);
    // Von der Pritsche aus liegt die freie Mitte jeder Zelle an derselben Stelle.
    const erreichbar = w.einrichtung.filter((d) => d.art === 'pritsche').filter((d) => {
      const p = dreh(137, 36, d.viertel), x = d.x + p.x, y = d.y + p.y;
      return naechster({ x: x - 10, y: y - 10, b: 20, h: 20 }, x, y) >= 0;
    });
    assert.equal(erreichbar.length, 2, name);
    assert.ok(w.einrichtung.filter((d) => d.art === 'pritsche').length >= 4, name);
  }
});

test('Im Gefängnis und in den Gängen direkt daran stehen keine Gegner', () => {
  for (const { welt: w, name } of erste) {
    const nah = new Set(w.gaenge.filter((g) => g.enden.some((e) => e.raum === 0)).map((g) => g.id));
    for (const g of w.gegnerplaetze) assert.ok(g.raum !== 0 && !nah.has(g.gang), name);
  }
});

test('Ein Run beginnt im Gefängnis, beide Roboter stehen frei', () => {
  const z = neuesSpiel(5, 'start');
  assert.equal(z.welt.raeume[0].typ, 'gefaengnis');
  spielSchritt(z, [LEER, LEER]);
  assert.equal(z.spieler.length, 2);
  z.spieler.forEach((s, i) => {
    assert.deepEqual({ x: s.x, y: s.y }, z.welt.startplaetze[i]);
    assert.ok(!imWeg(z, s.x, s.y, s.radius));
  });
});

test('Das Förderband schiebt Spieler und Gegner, man kann dagegen anfahren', () => {
  const z = neuesSpiel(1);
  setzeWelt(z, { ...z.welt, waende: [], raeume: [], gaenge: [], aufzuege: [], tuerraeume: [], einrichtung: [], startplaetze: null, gegnerplaetze: [], start: { x: 1000, y: 1000 }, foerderbaender: [{ x: 1000, y: 1000, viertel: 0 }] });
  spielSchritt(z, [LEER, null]);
  const [s] = z.spieler, g = neuerGegner(z, { art: 'puppe', x: 960, y: 1000, radius: 20, leben: 10 });
  s.x = 960;
  for (let i = 0; i < 30; i++) spielSchritt(z, [LEER, null]);
  assert.ok(Math.abs(s.x - 960 - SCHUB / 2) < 0.01 && Math.abs(g.x - 960 - SCHUB / 2) < 0.01 && s.y === 1000);
  const vorher = s.x;
  for (let i = 0; i < 6; i++) spielSchritt(z, [{ ...LEER, bewegen: { x: -1, y: 0 } }, null]);
  assert.ok(s.x < vorher);
});
