import test from 'node:test';
import assert from 'node:assert/strict';
import { REIHEN, SPIELERREIHE, UMRISS } from '../src/kern/pixel/farben.js';
import { baue } from '../src/kern/pixel/figur.js';
import { bodenstueck, lampenVon } from '../src/kern/pixel/boden.js';
import { EXPLOSIONSDAUER, bedeckt, deckkraftVon, explosionsbild } from '../src/kern/pixel/explosion.js';
import { eckwand } from '../src/kern/formen.js';
import { BILD, oberkoerper } from '../src/roboter/teile.js';
import { randVon } from '../src/roboter/spielerrand.js';
import { alsZahl } from '../src/kern/pixel/bilder.js';
import { schlaeger } from '../src/gegner/bilder/schlaeger.js';
import { springer } from '../src/gegner/bilder/springer.js';
import { EINRICHTUNG } from '../src/level/bilder/index.js';
import { DINGE } from '../src/level/dinge.js';
import { testraum } from '../src/kern/testhilfe.js';

const erlaubt = new Set([...Object.values(REIHEN).flat(), UMRISS]);
const pruefe = (farben) => assert.ok(farben.every((f) => f === null || erlaubt.has(f)));

test('Farbreihen haben immer 6 gültige Stufen', () => {
  for (const r of Object.values(REIHEN)) {
    assert.equal(r.length, 6);
    assert.ok(r.every((f) => /^#[0-9a-f]{6}$/.test(f)));
  }
});

test('Figuren drehen sich mit und haben einen Umriss', () => {
  const rohr = [{ form: 'kasten', x: 5, y: 0, b: 8, h: 2, farbe: 'metall', ton: 3 }];
  const mitte = (winkel) => {
    const { b, h, farben } = baue(24, 24, rohr, winkel);
    pruefe(farben);
    assert.ok(farben.includes(UMRISS));
    let x = 0, y = 0, n = 0;
    farben.forEach((f, i) => { if (f) { x += (i % b) + 0.5 - b / 2; y += Math.floor(i / b) + 0.5 - h / 2; n++; } });
    return [x / n, y / n];
  };
  assert.ok(mitte(0)[0] > 4 && Math.abs(mitte(0)[1]) < 0.6);
  assert.ok(mitte(Math.PI / 2)[1] > 4 && Math.abs(mitte(Math.PI / 2)[0]) < 0.6);
});

test('Boden passt an den Grenzen der Stücke zusammen und unterscheidet Wand und Raum', () => {
  const welt = testraum(), lampen = lampenVon(welt);
  assert.ok(lampen.length > 5);
  const gross = bodenstueck(welt, lampen, 0, 0, 64), klein = bodenstueck(welt, lampen, 32, 32, 32);
  pruefe(gross);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) assert.equal(klein[y * 32 + x], gross[(y + 32) * 64 + x + 32]);
  const wand = new Set([...REIHEN.wand, ...REIHEN.gelb]);
  assert.ok(wand.has(gross[8 * 64 + 30]));
  assert.ok(!wand.has(gross[40 * 64 + 40]));
});

test('Explosion ist am Anfang voll und am Ende fast weg', () => {
  const voll = (t) => { const { farben } = explosionsbild(20, t); pruefe(farben); return farben.filter(Boolean).length; };
  assert.ok(voll(0.2) > 400);
  assert.ok(voll(0.95) < voll(0.4) / 2);
});

test('Wände, die aneinanderstoßen, haben dazwischen keinen Rand', () => {
  const map = (waende) => ({ breite: 640, hoehe: 640, waende });
  const eine = map([{ x: 0, y: 0, b: 400, h: 400 }]);
  const viele = map([{ x: 0, y: 0, b: 200, h: 400 }, { x: 200, y: 0, b: 200, h: 200 },
    eckwand([{ x: 200, y: 200 }, { x: 400, y: 200 }, { x: 400, y: 400 }]), eckwand([{ x: 200, y: 200 }, { x: 400, y: 400 }, { x: 200, y: 400 }])]);
  assert.deepEqual(bodenstueck(viele, [], 0, 0, 200), bodenstueck(eine, [], 0, 0, 200));
});

test('Beide Spieler-Roboter sind klar zu unterscheiden und passen ins Bild', () => {
  for (const farbe of SPIELERREIHE) {
    const heil = baue(BILD, BILD, oberkoerper(farbe, false)), tot = baue(BILD, BILD, oberkoerper(farbe, true));
    pruefe(heil.farben);
    assert.ok(heil.farben.filter((f) => REIHEN[farbe].includes(f)).length > 25);
    assert.ok(!tot.farben.some((f) => REIHEN[farbe].includes(f)));
    for (let i = 0; i < BILD; i++) for (const k of [i, (BILD - 1) * BILD + i, i * BILD, i * BILD + BILD - 1]) assert.equal(heil.farben[k], null);
  }
});

test('Alle Bilder der Einrichtung benutzen nur erlaubte Farben und werden nicht abgeschnitten', () => {
  const nahtlos = ['gitter', 'foerderband', 'tuer', 'tuerOffen'];
  for (const [art, { b, h, teile, licht }] of Object.entries(EINRICHTUNG)) {
    const { farben } = baue(b, h, teile());
    pruefe(farben);
    assert.ok(!licht || REIHEN[licht.farbe], art);
    if (nahtlos.includes(art)) continue;
    farben.forEach((f, i) => {
      const x = i % b, y = Math.floor(i / b);
      if (x === 0 || y === 0 || x === b - 1 || y === h - 1) assert.ok(f === null || f === UMRISS, art);
    });
  }
});

test('Schläger und Springer sehen in jeder Stärke, Haltung und Panzerfarbe anders aus', () => {
  const gesehen = new Set();
  for (const [mache, haltungen] of [[schlaeger, [-1, 0, 1]], [springer, [0.7, 1, 1.3]]]) {
    for (const staerke of ['schwach', 'mittel', 'zaeh']) {
      for (const h of haltungen) for (const wach of [true, false]) for (const panzer of ['gegner', 'violett']) {
        const { farben } = baue(48, 48, mache(9, { staerke, wach, panzer }, h));
        pruefe(farben);
        assert.equal(farben.includes(REIHEN.rot[4]), wach);
        gesehen.add(farben.join());
      }
    }
  }
  assert.equal(gesehen.size, 72);
});

test('Was explodieren kann, ist rot, alles andere nicht', () => {
  for (const [art, { explosiv }] of Object.entries(DINGE)) {
    const { b, h, teile } = EINRICHTUNG[art], { farben } = baue(b, h, teile(), 0);
    const anteil = farben.filter((f) => REIHEN.rot.includes(f)).length / farben.filter((f) => f && f !== UMRISS).length;
    assert.ok(explosiv ? anteil > 0.4 : anteil < 0.2, `${art}: ${Math.round(anteil * 100)} % rot`);
  }
});

test('Explosionen werden durchsichtiger, je mehr vom Bildschirm sie bedecken, aber nie unter 50 %', () => {
  const bild = { links: 1000, oben: 500 };
  // nebeneinander, wenn abstand reicht, sonst übereinander
  const stand = (anzahl, { abstand = 210, explosionen, ...anders } = {}) => ({
    schritt: 100, explosionen,
    knalle: Array.from({ length: anzahl }, (_, i) => ({ x: 1120 + i * abstand, y: 850, radius: 104, ab: 100, ...anders })),
  });
  const mit = (...a) => deckkraftVon(stand(...a), bild), flaeche = (...a) => bedeckt(stand(...a), bild);
  const nah = (ist, soll, um) => assert.ok(Math.abs(ist - soll) < um, `${ist} statt ${soll}`);
  nah(flaeche(1), (Math.PI * 104 ** 2) / (1280 * 720), 0.005);
  nah(flaeche(4), 4 * flaeche(1), 0.01);
  assert.equal(flaeche(20, { abstand: 0 }), flaeche(1));             // ein Stapel zählt wie eine
  assert.equal(mit(0), 1);
  assert.equal(mit(20, { abstand: 0 }), 1);
  assert.ok(mit(3) < 0.8 && mit(3) > 0.5);
  assert.equal(mit(5), 0.5);
  assert.equal(mit(5, { x: 5000 }), 1);                              // außerhalb vom Bild
  assert.equal(mit(5, { ab: 100 - EXPLOSIONSDAUER / 2 }), 0.5);      // bis zur Hälfte zählt sie ganz
  nah(flaeche(4, { ab: 100 - EXPLOSIONSDAUER * 0.75 }), flaeche(4) / 2, 1e-9);
  assert.equal(mit(5, { ab: 100 - EXPLOSIONSDAUER }), 1);            // schon vorbei
  const explodierer = { x: 1900, y: 1100, radius: 130, ab: 100 };
  assert.ok(flaeche(2, { explosionen: [{ ...explodierer, knall: true }] }) > flaeche(2));
  assert.equal(flaeche(2, { explosionen: [{ ...explodierer, knall: false }] }), flaeche(2));   // wartet noch
});

test('Der Umriss in Spielerfarbe geht nur außen herum und ist einen Bildpunkt breit', () => {
  const lage = (b, h) => {
    const bild = baue(b + 4, h + 4, [{ form: 'kasten', b, h, farbe: 'metall', ton: 3 }]);
    return { b: bild.b, h: bild.h, punkte: Uint32Array.from(bild.farben, (f) => (f ? alsZahl(f) : 0)) };
  };
  const rand = randVon([lage(12, 12), lage(4, 4)], 7, 20), an = [];
  rand.forEach((f, i) => { if (f) { assert.equal(f, 7); an.push([i % 20, Math.floor(i / 20)]); } });
  assert.equal(an.length, 48);                       // vier Seiten mit je 12, der Umriss des kleinen Kastens innen bleibt dunkel
  assert.ok(an.every(([x, y]) => x === 3 || x === 16 || y === 3 || y === 16));
});
