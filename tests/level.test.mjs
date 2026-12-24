import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/level/index.js';
import { neueBasis } from '../src/level/basis.js';
import { messeWege } from '../src/level/wege.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { inWand } from '../src/kern/kollision.js';
import { neuerZufall } from '../src/kern/zufall.js';
import { LEER } from '../src/kern/eingabe/format.js';

// Mehr Maps prüfen: LEVEL_VON=100 LEVEL_ANZAHL=20 npm test
const VON = Number(process.env.LEVEL_VON ?? 1), ANZAHL = Number(process.env.LEVEL_ANZAHL ?? 8);
const maps = Array.from({ length: ANZAHL }, (_, i) => ({ nr: VON + i, welt: neueBasis(neuerZufall(VON + i)) }));
const jede = (f) => { for (const { nr, welt } of maps) f(welt, `Startwert ${nr}`); };
const BILD = 1280 * 720;

test('Gleicher Startwert ergibt genau dieselbe Map', () => {
  assert.equal(JSON.stringify(neueBasis(neuerZufall(VON))), JSON.stringify(maps[0].welt));
  assert.notEqual(JSON.stringify(maps[0].welt), JSON.stringify(maps[1].welt));
  assert.deepEqual(JSON.parse(JSON.stringify(maps[0].welt)), maps[0].welt);
});

test('18 bis 22 Räume in allen fünf Formen, halber bis zwei Bildschirme groß', () => {
  jede((w, nr) => {
    assert.ok(w.raeume.length >= 18 && w.raeume.length <= 22, nr);
    assert.deepEqual([...new Set(w.raeume.map((r) => r.form))].sort(), ['ellipse', 'l', 'rechteck', 'rund', 'trichter'], nr);
    for (const r of w.raeume) assert.ok(r.flaeche >= BILD / 2 - 1 && r.flaeche <= BILD * 2 + 1, `${nr}: ${r.flaeche}`);
  });
});

test('Gänge sind verschieden breit, mit Kurven, Winkeln und Kreuzungen', () => {
  jede((w, nr) => {
    const breiten = w.gaenge.map((g) => g.breite);
    assert.ok(breiten.some((b) => b < 104), nr);        // zwei Roboter (je 52) passen nicht nebeneinander
    assert.ok(breiten.some((b) => b >= 260), nr);       // fünf Roboter passen nebeneinander
    for (const f of ['kurven', 'winkel', 'kreuzungen']) assert.ok(w.gaenge.some((g) => g[f]), `${nr}: ${f}`);
    assert.ok(w.gaenge.some((g) => !g.kurven && !g.winkel), nr);
  });
});

test('Kein Gang ist viel länger als ein Bildschirm', () => {
  jede((w, nr) => { for (const g of w.gaenge) assert.ok(g.laenge <= 1360, `${nr}: Gang ${g.id} ist ${g.laenge} lang`); });
});

test('Auch in manchen Gängen stehen Gegner, aber höchstens 2', () => {
  jede((w, nr) => {
    const anzahl = w.gaenge.map((g) => w.gegnerplaetze.filter((p) => p.gang === g.id).length);
    assert.ok(anzahl.some((n) => n > 0) && anzahl.some((n) => n === 0) && Math.max(...anzahl) <= 2, `${nr}: ${anzahl}`);
  });
});

test('Räume überlappen sich nicht', () => {
  jede((w, nr) => {
    w.raeume.forEach((a, i) => w.raeume.slice(i + 1).forEach((b) =>
      assert.ok(a.x + a.b < b.x || b.x + b.b < a.x || a.y + a.h < b.y || b.y + b.h < a.y, nr)));
  });
});

test('Ein Roboter erreicht jeden Raum, jede Tür, alle Gegner und den Ausgang, aber nichts außerhalb', () => {
  jede((w, nr) => {
    const { weit, punkt, naechster } = messeWege(w, 10, 26);
    const erreicht = (r) => naechster(r, r.x + r.b / 2, r.y + r.h / 2) >= 0;
    for (const r of w.raeume) {
      assert.ok(erreicht(r), `${nr}: Raum ${r.id}`);
      for (const t of r.tueren) assert.ok(erreicht(t), `${nr}: Tür an Raum ${r.id}`);
    }
    for (const g of w.gaenge) for (const s of g.stuecke) assert.ok(erreicht(s), `${nr}: Gang ${g.id}`);
    for (const g of w.gegnerplaetze) {
      assert.ok(!inWand({ welt: w }, g.x, g.y, 31), nr);
      assert.ok(erreicht({ x: g.x - 10, y: g.y - 10, b: 20, h: 20 }), `${nr}: Gegner`);
    }
    assert.ok(erreicht(w.aufzuege[1]), `${nr}: Ausgang`);
    const boden = [...w.raeume, ...w.raeume.flatMap((r) => r.tueren), ...w.gaenge.flatMap((g) => g.stuecke), ...w.aufzuege,
      ...w.gaenge.filter((g) => g.kurven).flatMap((g) => g.stuecke.map((s) => ({ x: s.x - 200, y: s.y - 200, b: s.b + 400, h: s.h + 400 })))];
    weit.forEach((d, k) => {
      if (d < 0) return;
      const { x, y } = punkt(k);
      assert.ok(boden.some((r) => x >= r.x && y >= r.y && x <= r.x + r.b && y <= r.y + r.h), `${nr}: ${x},${y} ist außerhalb`);
    });
  });
});

test('Der Ausgang hängt am Raum mit dem weitesten Weg, der Start an einem anderen', () => {
  jede((w, nr) => {
    const [start, ausgang] = w.aufzuege;
    assert.deepEqual([start.zweck, ausgang.zweck], ['start', 'ausgang']);
    assert.notEqual(start.raum, ausgang.raum);
    const { weit, naechster } = messeWege(w);
    const weite = w.raeume.map((r) => weit[naechster(r, r.x + r.b / 2, r.y + r.h / 2)]);
    assert.equal(weite[ausgang.raum], Math.max(...weite), nr);
    assert.ok(w.raeume[start.raum].hauptweg && w.raeume[ausgang.raum].hauptweg, nr);
    assert.ok(w.raeume.some((r) => !r.hauptweg), nr);
  });
});

test('In jedem Raum stehen 2 bis 5 Gegner, aber nicht direkt am Startaufzug', () => {
  jede((w, nr) => {
    for (const r of w.raeume) {
      const n = w.gegnerplaetze.filter((g) => g.raum === r.id).length;
      assert.ok(n >= 2 && n <= 5, `${nr}: ${n} in Raum ${r.id}`);
    }
    for (const g of w.gegnerplaetze) assert.ok((g.x - w.start.x) ** 2 + (g.y - w.start.y) ** 2 >= 400 ** 2, nr);
  });
});

test('Das Spiel startet auf der neuen Map, beide Roboter stehen im Aufzug', () => {
  const z = neuesSpiel(5);
  assert.equal(z.welt.biom, 'basis');
  spielSchritt(z, [LEER, LEER]);
  for (const s of z.spieler) assert.ok(!inWand(z, s.x, s.y, s.radius));
  assert.equal(z.spieler.length, 2);
});
