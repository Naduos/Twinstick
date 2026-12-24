import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/gegner/index.js';
import '../src/funde/index.js';
import '../src/biom2/index.js';
import { springeInsBiom } from '../src/level/index.js';
import { neueBiomMap } from '../src/level/biome.js';
import { messeWege } from '../src/level/wege.js';
import { alleBilder } from '../src/biom2/bilder.js';
import { ausblick, boden } from '../src/biom2/boden.js';
import * as schnapper from '../src/biom2/schnapper.js';
import * as sporen from '../src/biom2/sporen.js';
import { REIHEN } from '../src/kern/pixel/farben.js';
import { imWeg } from '../src/kern/kollision.js';
import { neuerZufall } from '../src/kern/zufall.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { LEER } from '../src/kern/eingabe/format.js';

const map = (saat, level = 4) => neueBiomMap({ zufall: neuerZufall(saat) }, { biom: 'biom2', levelImRun: level });
const weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const laufe = (z, n) => { for (let i = 0; i < n; i++) spielSchritt(z, [LEER, LEER]); };
const maps = Array.from({ length: 24 }, (_, i) => map(i * 31 + 7, 4 + (i % 6)));

test('Gleicher Zufall ergibt die gleiche Map', () => {
  assert.equal(JSON.stringify(map(5)), JSON.stringify(map(5)));
  assert.notEqual(JSON.stringify(map(5)), JSON.stringify(map(6)));
});

test('Jede Map hat 1 bis 2 Dörfer, 1 bis 2 riesige Lichtungen und einen Schatzraum', () => {
  const gesehen = new Set();
  for (const m of maps) {
    const zahl = (typ) => m.raeume.filter((r) => r.typ === typ).length;
    m.raeume.forEach((r) => gesehen.add(r.typ));
    assert.ok([1, 2].includes(zahl('dorf')), `${zahl('dorf')} Dörfer`);
    assert.ok([1, 2].includes(zahl('riesig')), `${zahl('riesig')} riesige`);
    assert.equal(zahl('pilzkreis'), 1);
    assert.ok([2, 3].includes(m.tuerraeume.length));
    assert.ok(m.tuerraeume.some((t) => m.raeume[t.raum].typ === 'pilzkreis'));
  }
  for (const typ of ['garten', 'teich', 'ruine', 'sporenfeld', 'absturz', 'lichtung']) assert.ok(gesehen.has(typ), typ);
});

test('Ausgang, Öffnungen, Truhen und Gegner sind erreichbar', () => {
  for (const m of maps) {
    const wege = messeWege(m, 20, 26);
    const da = (p, um) => wege.naechster({ x: p.x - um, y: p.y - um, b: 2 * um, h: 2 * um }, p.x, p.y) >= 0;
    assert.ok(da(m.ausgang, 20));
    for (const r of m.raeume) for (const t of r.tueren) assert.ok(da({ x: t.x + t.b / 2, y: t.y + t.h / 2 }, 20));
    const truhen = m.einrichtung.filter((d) => d.art === 'truhe');
    assert.ok(truhen.length >= 3);
    for (const t of truhen) assert.ok(da(t, 90));
    for (const p of m.gegnerplaetze) assert.ok(da(p, 20));
  }
});

test('Niemand wartet in der Wand, am Start oder neben einer Gefahr', () => {
  for (const m of maps) {
    const gefahren = m.einrichtung.filter((d) => ['schnapper', 'sporenpilz'].includes(d.art));
    for (const p of m.gegnerplaetze) {
      assert.ok(!imWeg({ welt: m, einrichtung: m.einrichtung }, p.x, p.y, 31));
      assert.ok(weit(p, m.start) >= 420);
      assert.ok(gefahren.every((g) => weit(g, p) >= 200));
    }
    assert.ok(gefahren.every((g) => weit(g, m.start) > schnapper.REICHWEITE));
  }
});

test('Im Dorf stehen deutlich mehr Gegner als in anderen Lichtungen', () => {
  const dicht = { dorf: [0, 0], rest: [0, 0] };
  for (const m of maps) {
    const kampf = new Set(m.tuerraeume.map((t) => t.raum));
    for (const r of m.raeume.filter((o) => !kampf.has(o.id) && o.id !== 0)) {
      const d = dicht[r.typ === 'dorf' ? 'dorf' : 'rest'];
      d[0] += m.gegnerplaetze.filter((p) => p.raum === r.id).length;
      d[1] += r.flaeche;
    }
  }
  assert.ok(dicht.dorf[0] / dicht.dorf[1] > 1.6 * (dicht.rest[0] / dicht.rest[1]));
});

test('Nichts im Biom explodiert, und auf den Wegen stehen keine Schnapper', () => {
  for (const m of maps) {
    assert.ok(m.einrichtung.every((d) => !/fass|explo/i.test(d.art)));
    for (const s of m.einrichtung.filter((d) => d.art === 'schnapper')) {
      assert.ok(m.raeume.some((r) => s.x > r.x && s.y > r.y && s.x < r.x + r.b && s.y < r.y + r.h));
    }
  }
});

test('Bilder, Boden und Ausblick bestehen nur aus echten Farben', () => {
  const echt = (f) => /^#[0-9a-f]{6}$/.test(f);
  for (const [name, bild] of Object.entries(alleBilder)) for (const t of bild.teile()) assert.ok(REIHEN[t.farbe]?.[t.ton], `${name}: ${t.farbe} ${t.ton}`);
  const farben = boden(maps[0], maps[0].start.x, maps[0].start.y, 64);
  assert.equal(farben.length, 64 * 64);
  assert.ok(farben.every(echt));
  const punkte = [];
  ausblick((x, y, b, h, farbe) => punkte.push(farbe), 68, 90);
  assert.equal(punkte.length, 68 * 90);
  assert.ok(punkte.every(echt));
});

function imBiom(dinge) {
  const z = neuesSpiel(3);
  laufe(z, 1);
  z.phase = 'laeuft';
  springeInsBiom(z, 'biom2');
  laufe(z, 1);
  z.gegner = [];
  z.tuerraeume = [];
  z.welt.waende = [];
  z.einrichtung = dinge;
  schnapper.stelleSchnapperAuf(z);
  z.spieler.forEach((s) => { s.schonBis = 0; });
  return z;
}
const stelle = (z, x, y) => z.spieler.forEach((s) => { s.x = s.altX = x; s.y = s.altY = y; });

test('Der Sporenpilz stößt im Takt eine Wolke aus, die schadet und wieder vergeht', () => {
  const pilz = { id: 9001, art: 'sporenpilz', x: 1500, y: 1500, radius: 34, leben: 30, takt: 0 };
  const z = imBiom([pilz]), [s] = z.spieler;
  pilz.takt = sporen.ZYKLUS - ((z.schritt + 90) % sporen.ZYKLUS);
  stelle(z, 1580, 1500);
  laufe(z, 60);
  assert.ok(sporen.blaehung(z, pilz) > 0, 'warnt vorher');
  assert.equal(s.leben, s.maxLeben);
  laufe(z, 40);
  assert.equal(z.giftwolken.length, 1);
  laufe(z, 200);
  const verloren = s.maxLeben - s.leben;
  assert.ok(verloren >= 18 && verloren <= 24, `${verloren} Schaden`);
  laufe(z, 60);
  assert.equal(z.giftwolken.length, 0);
  z.einrichtung = [];
  laufe(z, sporen.ZYKLUS);
  assert.equal(z.giftwolken.length, 0, 'zerschossen kommt keine mehr');
});

test('Der Schnapper warnt, trifft den gezeigten Kreis und macht Pause', () => {
  const pflanze = { id: 9002, art: 'schnapper', x: 1500, y: 1500, radius: 30 };
  const z = imBiom([pflanze]), [s] = z.spieler;
  stelle(z, 1600, 1500);
  laufe(z, 5);
  assert.equal(z.schnapper[0].zustand, 'zielt');
  laufe(z, schnapper.WARNUNG - 10);
  assert.equal(s.leben, s.maxLeben);
  laufe(z, 10);
  assert.equal(s.maxLeben - s.leben, schnapper.SCHADEN);
  laufe(z, schnapper.PAUSE);
  assert.equal(s.maxLeben - s.leben, schnapper.SCHADEN, 'ruht erst einmal');

  const x = imBiom([{ ...pflanze }]);
  stelle(x, 100, 100);
  const gegner = { id: 7, art: 'laeufer', x: 1560, y: 1500, radius: 24, leben: 50, maxLeben: 50, team: 'gegner' };
  x.gegner = [gegner];
  schnapper.rechneSchnapper(x);
  assert.equal(x.schnapper[0].zustand, 'lauert', 'Gegner lassen ihn kalt');
  stelle(x, 1610, 1500);
  schnapper.rechneSchnapper(x);
  x.schritt += schnapper.WARNUNG;
  schnapper.rechneSchnapper(x);
  assert.equal(x.schnapper[0].zustand, 'beisst');
  assert.equal(gegner.leben, 50, 'trifft auch im Weg stehende Gegner nicht');

  const y = imBiom([{ ...pflanze }]);
  stelle(y, 1600, 1500);
  laufe(y, 5);
  stelle(y, 1600, 1700);
  laufe(y, schnapper.WARNUNG);
  assert.equal(y.spieler[0].leben, y.spieler[0].maxLeben, 'ausweichen klappt');
});

test('Ein Dorf hat einen Schrein, mindestens vier Häuser und zu jedem Eingang eine Straße', () => {
  for (const m of maps) {
    for (const r of m.raeume.filter((o) => o.typ === 'dorf')) {
      const hier = m.einrichtung.filter((d) => d.x > r.x && d.y > r.y && d.x < r.x + r.b && d.y < r.y + r.h), haeuser = hier.filter((d) => /haus/.test(d.art));
      assert.equal(hier.filter((d) => d.art === 'schrein').length, 1);
      assert.ok(haeuser.length >= 4, `${haeuser.length} Häuser`);
      for (const h of haeuser) assert.ok(m.gelaende.strassen.some((s) => weit(s.punkte[0], h) <= h.radius + 2));
    }
  }
});

test('In einer Map wachsen viele verschiedene Dinge auf verschiedenen Böden', () => {
  for (const m of maps) {
    assert.ok(new Set(m.einrichtung.map((d) => d.art)).size >= 25);
    assert.ok(new Set(m.gelaende.flecken.map((f) => f.art)).size >= 5);
  }
});

test('Sporenpilze kann man nicht zerstören', () => {
  const pilze = maps.flatMap((m) => m.einrichtung.filter((d) => d.art === 'sporenpilz'));
  assert.ok(pilze.length > 0 && pilze.every((d) => !d.haelt));
});
