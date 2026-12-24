import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/level/index.js';
import { DUNKEL, ausgangsaufzug } from '../src/level/abfahrt.js';
import { lampen, levelname, tuerZu } from '../src/level/abfahrtbild.js';
import { mitAufzuegen } from '../src/level/arena.js';
import { neueBasis } from '../src/level/basis.js';
import { naechsteMap } from '../src/level/naechste.js';
import { messeWege } from '../src/level/wege.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { SIEG_NACH, bossStation, station } from '../src/kern/run.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { inWand } from '../src/kern/kollision.js';
import { verletze } from '../src/kern/schaden.js';
import { neuerZufall } from '../src/kern/zufall.js';
import { LEER } from '../src/kern/eingabe/format.js';

const laufe = (z, n) => { for (let i = 0; i < n; i++) spielSchritt(z, [LEER, LEER]); };
const mitte = (r) => ({ x: r.x + r.b / 2, y: r.y + r.h / 2 });
const inAufzug = (z) => {
  const { x, y } = mitte(ausgangsaufzug(z));
  z.spieler.forEach((s, i) => { s.x = s.altX = x + (i ? 40 : -40); s.y = s.altY = y; });
};

function inDerArena(abschnitt) {
  const z = neuesSpiel(1);
  laufe(z, 1);
  z.phase = 'laeuft';
  z.run.nummer = bossStation(abschnitt) - 1;
  setzeWelt(z, naechsteMap(z));
  laufe(z, 1);
  return z;
}
const besiege = (z) => { for (const g of [...z.gegner]) verletze(z, g, 1e6, z.spieler[0].id); };

test('Ein ganzer Run: dreimal drei Level und ein Boss, dann Sieg', () => {
  const z = neuesSpiel(1), namen = [];
  laufe(z, 1);
  z.phase = 'laeuft';
  for (;;) {
    const s = station(z);
    namen.push(levelname(z));
    assert.equal(!!z.welt.boss, s.art === 'boss');
    assert.equal(z.level.nummer, s.levelImRun);
    if (s.art === 'boss') { besiege(z); laufe(z, 1); }
    if (s.letzte) break;
    z.gegner = [];
    for (const t of z.tuerraeume) t.zustand = 'frei';
    inAufzug(z);
    laufe(z, DUNKEL + 2);
  }
  assert.deepEqual(namen, ['Level 1', 'Level 2', 'Level 3', 'Platzhalter', 'Level 4', 'Level 5', 'Level 6', 'Platzhalter', 'Level 7', 'Level 8', 'Level 9', 'Platzhalter']);
  assert.equal(z.run.gilt, true);
  laufe(z, SIEG_NACH + 1);
  assert.equal(z.phase, 'gewonnen');
});

test('Der neue Aufzug ist zu, bis der Boss besiegt ist, und fährt erst, wenn beide drin stehen', () => {
  const z = inDerArena(1), a = ausgangsaufzug(z), t = mitte(a.tuer);
  assert.ok(inWand(z, t.x, t.y, 26));
  assert.equal(tuerZu(z, a), 1);
  assert.deepEqual(lampen(z, a).map((l) => l.art), ['lampeRot', 'lampeRot']);
  assert.ok(messeWege(z.welt, 20, 26).naechster(a, ...Object.values(mitte(a))) < 0);
  inAufzug(z);
  laufe(z, 5);
  assert.equal(z.level.abfahrt, null);

  const { start } = z.welt;
  z.spieler.forEach((s) => { s.x = start.x; s.y = start.y; });
  besiege(z);
  laufe(z, 30);
  assert.ok(!inWand(z, t.x, t.y, 26));
  assert.equal(tuerZu(z, a), 0);
  assert.ok(messeWege(z.welt, 20, 26).naechster(a, ...Object.values(mitte(a))) >= 0);
  assert.deepEqual(JSON.parse(JSON.stringify(z.level)), z.level);
  assert.equal(z.level.abfahrt, null);
  inAufzug(z);
  z.spieler[1].x = start.x; z.spieler[1].y = start.y;
  laufe(z, 3);
  assert.equal(z.level.abfahrt, null);
  inAufzug(z);
  laufe(z, DUNKEL + 2);
  assert.deepEqual([z.level.nummer, station(z).abschnitt, z.welt.aufzuege[0].zweck], [4, 2, 'start']);
});

test('Beim letzten Boss gibt es keinen Aufzug weiter', () => {
  const z = inDerArena(3);
  assert.deepEqual(z.welt.aufzuege.map((a) => a.zweck), ['start']);
  assert.equal(z.welt.ausgang, null);
});

test('Spieler kommen im Aufzug an und können hinausfahren, sonst ist die Arena dicht', () => {
  const arena = leererRaum(), w = { einrichtung: [], ...mitAufzuegen(arena, true) }, { weit, punkt, naechster } = messeWege(w, 20, 26);
  assert.ok(naechster({ x: 0, y: 0, b: arena.breite, h: arena.hoehe }, 1280, 720) >= 0);
  weit.forEach((n, k) => {
    if (n < 0) return;
    const p = punkt(k), drin = (r) => p.x >= r.x && p.x <= r.x + r.b && p.y >= r.y && p.y <= r.y + r.h;
    assert.ok([{ x: 40, y: 40, b: arena.breite - 80, h: arena.hoehe - 80 }, ...w.aufzuege, ...w.aufzuege.map((a) => a.tuer)].some(drin), `${p.x}/${p.y}`);
  });
  const eigene = { ...arena, aufzuege: [] };
  assert.equal(mitAufzuegen(eigene, true), eigene);
});

test('Die Gegner werden bis Level 6 doppelt so viele, überall gleichmäßig', () => {
  const N = 6, zaehle = (level) => {
    const n = { raum: 0, gang: 0, welle: 0, wellen: 0 };
    for (let i = 1; i <= N; i++) {
      const w = neueBasis(neuerZufall(i * 7), { level }), wellen = w.tuerraeume.flatMap((t) => t.wellen);
      const tuer = new Set(w.tuerraeume.map((t) => t.raum));
      n.raum += w.gegnerplaetze.filter((g) => g.raum !== undefined).length / (w.raeume.length - tuer.size);
      n.gang += w.gegnerplaetze.filter((g) => g.gang !== undefined).length / w.gaenge.length;
      n.welle += wellen.flat().length / wellen.length;
    }
    return n;
  };
  const eins = zaehle(1), vier = zaehle(4), sechs = zaehle(6);
  for (const wo of ['raum', 'welle']) {
    assert.ok(vier[wo] / eins[wo] > 1.35 && vier[wo] / eins[wo] < 1.85, `${wo}: ${vier[wo] / eins[wo]}`);
    assert.ok(sechs[wo] / eins[wo] > 1.7 && sechs[wo] / eins[wo] < 2.3, `${wo}: ${sechs[wo] / eins[wo]}`);
  }
  assert.ok(sechs.gang / eins.gang > 1.4, `Gang: ${sechs.gang / eins.gang}`);
});
