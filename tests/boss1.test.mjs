import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/waffen/index.js';
import '../src/level/index.js';
import '../src/funde/index.js';
import '../src/boss1/index.js';
import { DROHNEN, DROHNENLASER, LASER, LEBEN, LEBEN_ZU_ZWEIT, SPRUNG } from '../src/boss1/zahlen.js';
import { STERBEN } from '../src/boss1/kampf.js';
import { LOCH } from '../src/boss1/hangar.js';
import { abstand, drohnen, liegende } from '../src/boss1/zustand.js';
import { DUNKEL } from '../src/level/abfahrt.js';
import { naechsteMap } from '../src/level/naechste.js';
import { neuerBeobachter } from '../src/klang/beobachten.js';
import { TOENE } from '../src/klang/toene.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { bebe, bebenJetzt } from '../src/kern/kamera.js';
import { inWand } from '../src/kern/kollision.js';
import { bossStation } from '../src/kern/run.js';
import { verletze } from '../src/kern/schaden.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { melde, system } from '../src/kern/systeme.js';
import { setzeWelt } from '../src/kern/welt.js';

const gehoert = [], treffer = [];
const horcher = neuerBeobachter((name) => { assert.ok(TOENE[name], name); gehoert.push(name); });
system({ name: 'horcher', reihenfolge: 1000, bei: horcher.bei, schritt: horcher.schritt });
system({ name: 'mitschrift', reihenfolge: 1001, bei: { getroffen: (z, { ziel, weg, von }) => { if (ziel.team === 'spieler') treffer.push({ id: ziel.id, weg, von }); } } });

const laufe = (z, n) => { for (let i = 0; i < n; i++) spielSchritt(z, z.spieler.length > 1 ? [LEER, LEER] : [LEER, null]); };
function bis(z, fertig, hoechstens = 3000) {
  for (let i = 0; i < hoechstens; i++) { if (fertig()) return; laufe(z, 1); }
  assert.fail(`kam nie: ${fertig}`);
}
const boss = (z) => z.gegner.find((g) => g.art === 'kerkermeister');
const stelle = (s, x, y) => { s.x = s.altX = x; s.y = s.altY = y; };

function ankunft(zwei = true) {
  const z = neuesSpiel(1);
  spielSchritt(z, [LEER, zwei ? LEER : null]);
  z.phase = 'laeuft';
  z.run.nummer = bossStation(1) - 1;
  setzeWelt(z, naechsteMap(z));
  laufe(z, 1);
  gehoert.length = treffer.length = 0;
  return z;
}
function imKampf(zwei = true) {
  const z = ankunft(zwei);
  z.spieler.forEach((s, i) => { stelle(s, i ? 1050 : 230, 760); s.leben = s.maxLeben = 1e6; });
  bis(z, () => z.kerkermeister.zustand === 'steht');
  return z;
}
const bringeAuf = (z, anteil) => { const g = boss(z); verletze(z, g, g.leben - g.maxLeben * anteil, z.spieler[0].id); };
// Die Roboter schießen von selbst. So geht dabei keine Drohne kaputt.
const zaeheDrohnen = (z) => { for (const g of drohnen(z)) g.leben = g.maxLeben = 1e6; };

test('Er kommt erst, wenn alle aus dem Aufzug heraus sind, und ist bis zur Landung unverwundbar', () => {
  const z = ankunft(), t = z.welt.aufzuege[0].tuer;
  stelle(z.spieler[0], 300, 700);
  laufe(z, 60);
  assert.equal(z.kerkermeister.zustand, 'wartet');
  assert.ok(!inWand(z, t.x + t.b / 2, t.y + t.h / 2, 26));
  stelle(z.spieler[1], 900, 700);
  laufe(z, 2);
  assert.equal(z.kerkermeister.zustand, 'kommt');
  assert.ok(inWand(z, t.x + t.b / 2, t.y + t.h / 2, 26));
  bringeAuf(z, 0.5);
  assert.equal(boss(z).leben, LEBEN);
  assert.equal(drohnen(z).length, 0);
  bis(z, () => z.kerkermeister.zustand === 'steht');
  assert.equal(boss(z).maxLeben, LEBEN * LEBEN_ZU_ZWEIT);
  assert.equal(drohnen(z).length, 7);
});

test('Allein hat er weniger Leben und vier Drohnen', () => {
  const z = imKampf(false);
  assert.equal(boss(z).maxLeben, LEBEN);
  assert.equal(drohnen(z).length, 4);
});

test('Der Laser folgt beim Laden, steht dann fest und trifft einmal mit vollem Schaden', () => {
  const z = imKampf(false), [s] = z.spieler, b = z.kerkermeister;
  bis(z, () => b.laser.length);
  const [l] = b.laser, vorher = { ...l.r };
  stelle(s, 1000, 700);
  bis(z, () => z.schritt > l.feuerAb - LASER.fest);
  assert.notDeepEqual(l.r, vorher);
  const fest = { ...l.r };
  bis(z, () => !b.laser.length);
  assert.deepEqual(l.r, fest);
  assert.equal(treffer.filter((t) => t.weg === LASER.schaden).length, 1);
  assert.equal(gehoert.filter((n) => n === 'kerkerLaser').length, 1);
});

test('Wer rechtzeitig aus der Bahn fährt, wird vom Laser nicht getroffen', () => {
  const z = imKampf(false), b = z.kerkermeister;
  bis(z, () => b.laser.length && z.schritt > b.laser[0].feuerAb - LASER.fest + 2);
  stelle(z.spieler[0], 1000, 350);
  bis(z, () => !b.laser.length);
  assert.equal(treffer.filter((t) => t.weg === LASER.schaden).length, 0);
});

test('Im Stehen dreht sich nur die Kanone, der Körper erst im Sprung', () => {
  const z = imKampf(false), b = z.kerkermeister, koerper = { ...b.koerper }, blick = { ...b.blick };
  bis(z, () => b.zustand === 'springt');
  assert.deepEqual(b.koerper, koerper);
  assert.notDeepEqual(b.blick, blick);
  bis(z, () => b.zustand === 'steht');
  assert.notDeepEqual(b.koerper, koerper);
});

test('Er springt auf den weiter Entfernten. Im Umriss gibt es Schaden, knapp daneben einen Stoß', () => {
  const z = imKampf(), b = z.kerkermeister, [p, q] = z.spieler;
  stelle(q, 1100, 420);
  stelle(p, 560, 700);
  bis(z, () => b.zustand === 'springt');
  assert.equal(b.nach, null);
  bis(z, () => boss(z).x < 0);
  const ab = z.schritt;
  assert.ok(abstand(b.nach, q) < 60);
  const g = boss(z), leben = g.leben;
  verletze(z, g, 0, p.id);
  assert.equal(g.leben, leben);
  const x = b.nach.x - SPRUNG.umriss - 30, y = b.nach.y;
  stelle(p, x, y);
  treffer.length = 0;
  bis(z, () => b.zustand === 'steht');
  assert.equal(z.schritt - ab, 30);                      // eine halbe Sekunde zum Ausweichen
  laufe(z, 20);
  assert.deepEqual(treffer.filter((t) => t.weg === SPRUNG.schaden).map((t) => t.id), [q.id]);
  assert.ok(p.x < x - 60, `${p.x}`);
  assert.equal(gehoert.filter((n) => n === 'kerkerLandung').length, 2);
});

test('Drohnen kommen 15 Sekunden nach ihrem Tod wieder', () => {
  const z = imKampf(false), [g] = drohnen(z);
  zaeheDrohnen(z);
  verletze(z, g, 1e6, z.spieler[0].id);
  assert.equal(drohnen(z).length, 3);
  laufe(z, DROHNEN.wiederNach - 5);
  assert.equal(drohnen(z).length, 3);
  bis(z, () => drohnen(z).length === 4, 200);
});

test('Drohnen schießen schmale Laser: höchstens zwei auf einmal, 20 Schaden, die Bahn steht am Ende fest', () => {
  const z = imKampf(), b = z.kerkermeister, laden = () => drohnen(z).filter((g) => g.laser);
  zaeheDrohnen(z);
  bis(z, () => laden().length);
  const [g] = laden(), { laser: l } = g, ort = { x: g.x, y: g.y };
  bis(z, () => z.schritt > l.feuerAb - DROHNENLASER.fest);
  const fest = { ...l.r };
  bis(z, () => z.schritt >= l.bis - 1);
  assert.deepEqual([l.r, g.x, g.y], [fest, ort.x, ort.y]);
  assert.ok(gehoert.includes('drohnenladen') && gehoert.includes('drohnenlaser'));
  let meiste = 0;
  for (let i = 0; i < 1500; i++) {
    laufe(z, 1);
    meiste = Math.max(meiste, laden().length);
    if (b.zustand === 'springt') assert.equal(laden().length, 0);
  }
  assert.equal(meiste, DROHNENLASER.zugleich);
  const ihre = treffer.filter((t) => t.von !== b.id);
  assert.ok(ihre.length > 2);
  assert.ok(ihre.every((t) => t.weg === 20));
  assert.equal(z.geschosse.filter((s) => s.team === 'gegner').length, 0);
});

test('Wer die Drohne abschießt, verhindert ihren Schuss', () => {
  const z = imKampf(false);
  bis(z, () => drohnen(z).some((g) => g.laser));
  const g = drohnen(z).find((o) => o.laser), { feuerAb } = g.laser;
  verletze(z, g, 1e6, z.spieler[0].id);
  bis(z, () => z.schritt > feuerAb + DROHNENLASER.feuer);
  assert.ok(!treffer.some((t) => t.von === g.id));
});

// Welchen Teil seines Schadens heilen die Drohnen, wenn niemand eine abschießt?
function heilanteil(zwei, treffer) {
  const z = imKampf(zwei), g = boss(z);
  zaeheDrohnen(z);
  let schaden = 0, geheilt = 0;
  for (let i = 0; i < 4 * 540; i++) {
    let vorher = g.leben;
    if (i % 30 === 0 && g.x > 0) { verletze(z, g, treffer, z.spieler[0].id); schaden += vorher - g.leben; vorher = g.leben; }
    laufe(z, 1);
    if (drohnen(z).some((d) => d.heilt)) geheilt += Math.max(0, g.leben - vorher);
  }
  return geheilt / schaden;
}
test('Die Drohnen heilen spürbar, aber nie so viel, wie er abbekommt', () => {
  assert.ok(DROHNEN.heilt * DROHNEN.zugleich < 1);
  for (const zwei of [true, false]) {
    for (const treffer of [10, 30]) {
      const teil = heilanteil(zwei, treffer);
      assert.ok(teil > 0.15 && teil < 0.85, `${zwei} ${treffer}: ${teil}`);
    }
  }
  assert.ok(gehoert.includes('drohnenheilung'));
});

test('Ab der Hälfte: Schuss an die Decke, vier bis sechs Trümmer, gleich viele Drohnen, dreifacher Laser', () => {
  const z = imKampf(), b = z.kerkermeister;
  bringeAuf(z, 0.49);
  laufe(z, 2);
  assert.equal(b.zustand, 'decke');
  bis(z, () => b.zustand === 'springt');
  assert.ok(liegende(z).length >= 4 && liegende(z).length <= 6);
  for (const s of z.spieler) assert.ok(!inWand(z, s.x, s.y, 5));
  assert.equal(drohnen(z).length, 7);
  zaeheDrohnen(z);
  bis(z, () => b.zustand === 'steht');
  verletze(z, drohnen(z)[0], 1e7, z.spieler[0].id);
  assert.equal(drohnen(z).length, 6);
  laufe(z, DROHNEN.wiederNach * 0.75 - 5);
  assert.equal(drohnen(z).length, 6);
  bis(z, () => drohnen(z).length === 7, 100);
  bis(z, () => !b.laser.length);
  bis(z, () => b.laser.length);
  const strahlen = new Set();
  bis(z, () => { for (const l of b.laser) strahlen.add(l.feuerAb); return !b.laser.length; });
  assert.equal(strahlen.size, 3);
  assert.ok(boss(z).leben <= boss(z).maxLeben / 2);
  laufe(z, 1200);
  assert.ok(boss(z).leben <= boss(z).maxLeben / 2);
});

test('Sind alle Trümmer weg, schießt er nach zwei Sprüngen wieder an die Decke', () => {
  const z = imKampf(false), b = z.kerkermeister;
  bringeAuf(z, 0.49);
  bis(z, () => b.zustand === 'springt');
  bis(z, () => b.zustand === 'steht');
  z.einrichtung = z.einrichtung.filter((d) => !liegende(z).includes(d));
  let spruenge = 0, vorher = b.zustand;
  bis(z, () => {
    if (b.zustand === 'springt' && vorher !== 'springt') spruenge++;
    vorher = b.zustand;
    return b.zustand === 'decke';
  });
  assert.equal(spruenge, 2);
});

for (const zwei of [true, false]) {
  test(`Besiegt sprengt er ein Loch in die Wand, dahinter geht es zu Level 4 (${zwei ? 'zu zweit' : 'allein'})`, () => {
    const z = imKampf(zwei), t = LOCH.tuer, x = t.x + t.b / 2, y = t.y + t.h / 2;
    bringeAuf(z, 0);
    assert.equal(z.kerkermeister.zustand, 'stirbt');
    assert.ok(inWand(z, x, y, 26));
    laufe(z, STERBEN.knall - 2);
    assert.ok(boss(z));
    laufe(z, 4);
    assert.equal(z.kerkermeister.zustand, 'tot');
    assert.equal(z.gegner.length, 0);
    assert.equal(liegende(z).length, 0);
    assert.ok(!inWand(z, x, y, 26));
    assert.ok(z.funde.length >= 1);
    const hinein = (s, i) => stelle(s, x + (i ? 40 : -40), LOCH.y + 80);
    hinein(z.spieler[0], 0);
    laufe(z, 5);
    if (zwei) assert.equal(z.level.abfahrt, null);
    z.spieler.forEach(hinein);
    laufe(z, DUNKEL + 3);
    assert.equal(z.level.nummer, 4);
    assert.equal(z.kerkermeister, null);
  });
}

test('Der Spielstand lässt sich speichern, und gleicher Zufall gibt den gleichen Kampf', () => {
  const spiele = [0, 1].map(() => { const z = imKampf(); laufe(z, 900); bringeAuf(z, 0.4); laufe(z, 900); return z; });
  assert.deepEqual(spiele[0], spiele[1]);
  assert.deepEqual(JSON.parse(JSON.stringify(spiele[0])), spiele[0]);
});

test('Ein schwaches Beben unterbricht kein starkes', () => {
  const z = neuesSpiel(1);
  assert.equal(bebenJetzt(z, 0), 0);
  bebe(z, 12, 30);
  bebe(z, 5, 100);
  assert.equal(bebenJetzt(z, z.schritt + 15), 6);
  assert.equal(bebenJetzt(z, z.schritt + 40), 0);
});

// Wie der Kern, wenn einer nach einem Online-Abbruch allein weiterspielt
function gehtWeg(z, platz) {
  const spieler = z.spieler.find((s) => s.platz === platz);
  z.spieler = z.spieler.filter((s) => s !== spieler);
  z.abwesend = { spieler };
  melde(z, 'spielerWeg', { spieler });
  return spieler;
}

test('Online-Abbruch: Wer allein weiterspielt, kämpft sofort wie allein', () => {
  const z = imKampf();
  bringeAuf(z, 0.8);
  gehtWeg(z, 1);
  assert.equal(boss(z).maxLeben, LEBEN);
  assert.ok(Math.abs(boss(z).leben - LEBEN * 0.8) < 1);
  zaeheDrohnen(z);
  bis(z, () => drohnen(z).length === DROHNEN.allein);
  laufe(z, 600);
  assert.equal(drohnen(z).length, DROHNEN.allein);

  const vorher = ankunft();
  gehtWeg(vorher, 1);
  assert.equal(boss(vorher).maxLeben, LEBEN);
});
