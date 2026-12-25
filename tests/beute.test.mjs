import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/gegner/index.js';
import '../src/level/index.js';
import '../src/funde/index.js';
import '../src/waffen/index.js';
import '../src/anzeige/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { imWeg } from '../src/kern/kollision.js';
import { schiesse } from '../src/kern/geschosse.js';
import { beschreibung, einzigartigeSorten } from '../src/kern/gegenstaende.js';
import { STATIONEN, bossStation, stationVon } from '../src/kern/run.js';
import { melde } from '../src/kern/systeme.js';
import { BOSS_FUNDE, LEGENDAER_AB, NORMAL_VIELE, SELTEN, STEIGT_BIS, VOM_GEGNER, anteile, neueBeute, wenigerBeiVielen } from '../src/funde/beute.js';
import { kannOeffnen, truheVor, verriegelt } from '../src/funde/truhen.js';
import { WERKZEUGKISTEN } from '../src/funde/werkzeugkiste.js';

// Nummer der Station, in der dieses Level dran ist
const stationVonLevel = (level) => Array.from({ length: STATIONEN }, (_, i) => i + 1).find((n) => stationVon(n).art === 'level' && stationVon(n).levelImRun === level) ?? STATIONEN;
const NIMM = { ...LEER, aufheben: true };
const imRaum = (r, p) => p.x >= r.x && p.x <= r.x + r.b && p.y >= r.y && p.y <= r.y + r.h;

// Spiel mit einem Spieler direkt unter der ersten Truhe, Tür-Zustand frei wählbar
function vorTruhe(zustand, saat = 3) {
  const z = neuesSpiel(saat);
  spielSchritt(z, [LEER, LEER]);
  z.gegner = []; z.funde = [];
  const d = z.einrichtung.find((e) => e.art === 'truhe');
  z.tuerraeume.find((t) => imRaum(z.welt.raeume.find((r) => r.id === t.raum), d)).zustand = zustand;
  const s = z.spieler[0], t = z.spieler[1], stelle = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => ({ x: d.x + a * 90, y: d.y + b * 80 })).find((p) => !imWeg(z, p.x, p.y, 26));
  Object.assign(s, stelle, { altX: stelle.x, altY: stelle.y });
  Object.assign(t, stelle, { altX: stelle.x, altY: stelle.y });
  return { z, d, s, t };
}

test('Truhen bleiben verriegelt, bis der Kampf im Raum vorbei ist', () => {
  for (const zustand of ['wartet', 'kampf']) {
    const { z, d, s } = vorTruhe(zustand);
    assert.equal(truheVor(z, s), d);
    assert.ok(verriegelt(z, d));
    assert.equal(kannOeffnen(z, s), null);
  }
  const { z, d, s } = vorTruhe('frei');
  assert.equal(kannOeffnen(z, s), d);
});

test('Truhe öffnen: genau ein Fund liegt erreichbar davor und wird nicht sofort aufgehoben', () => {
  for (const saat of [3, 5, 8, 13]) {
    const { z, d, s } = vorTruhe('frei', saat), anzahl = z.einrichtung.length;
    spielSchritt(z, [NIMM, NIMM]);                 // beide im selben Schritt
    assert.equal(z.einrichtung.length, anzahl);
    assert.equal(z.einrichtung.find((e) => e.id === d.id).art, 'truheOffen');
    const offen = z.einrichtung.filter((e) => e.art === 'truheOffen').length;
    assert.equal(z.funde.length, offen);
    for (const f of z.funde) assert.ok(!imWeg(z, f.x, f.y, f.radius - 0.1));
    assert.ok(Math.hypot(z.funde[0].x - s.x, z.funde[0].y - s.y) < 120);
    spielSchritt(z, [LEER, LEER]);
    assert.deepEqual(JSON.parse(JSON.stringify(z)), z);
  }
});

test('Ein aufhebbarer Fund geht vor, die Truhe bleibt dann zu', () => {
  const { z, d, s } = vorTruhe('frei');
  spielSchritt(z, [NIMM, LEER]);
  assert.ok(z.einrichtung.some((e) => e.id === d.id && e.art === 'truheOffen'));
  const andere = z.einrichtung.find((e) => e.art === 'truhe');
  z.funde[0].x = s.x; z.funde[0].y = s.y;
  andere.x = d.x; andere.y = d.y;                  // zweite Truhe an derselben Stelle
  z.funde[0].gegenstand = { ...z.funde[0].gegenstand, sorte: 'panzerung', erweiterungen: [] };
  spielSchritt(z, [LEER, LEER]);
  spielSchritt(z, [NIMM, LEER]);
  assert.equal(z.funde.length, 0);
  assert.equal(z.umbau.fund.gegenstand.sorte, 'panzerung', 'das Umbau-Menü ist offen');
  assert.equal(z.einrichtung.find((e) => e.id === andere.id).art, 'truhe');
});

test('Gegner eines Levels lassen im Schnitt etwa 15 Funde fallen, zähe am häufigsten', () => {
  const je = { schwach: 0, mittel: 0, zaeh: 0 };
  let summe = 0;
  const LEVEL = 60;
  for (let n = 1; n <= LEVEL; n++) {
    const z = neuesSpiel(n * 31);
    const wellen = z.welt.tuerraeume.flatMap((t) => t.wellen.flat());
    for (const { staerke } of [...z.gegner, ...wellen]) {
      z.funde = [];
      verletze(z, neuerGegner(z, { art: 'x', staerke, x: 0, y: 0, radius: 20, leben: 1 }), 1);
      je[staerke] += z.funde.length; summe += z.funde.length;
    }
  }
  assert.ok(Math.abs(summe / LEVEL - 15) < 1.5, `${summe / LEVEL}`);
  assert.ok(je.schwach < je.mittel && je.mittel < je.zaeh, JSON.stringify(je));
});

test('Seltenheit: Anteile stimmen in Level 1, 6 und 9, dazwischen wird Seltenes häufiger', () => {
  const LEVEL_9 = {
    gegner: { haeufig: 17.2, selten: 49.4, meisterlich: 23.4, legendaer: 10 },
    truhe: { haeufig: 0, selten: 33.6, meisterlich: 42.4, legendaer: 24 },
  };
  for (const quelle of ['gegner', 'truhe']) {
    for (const [soll, nummer] of [[SELTEN[quelle].anfang, 1], [SELTEN[quelle].ende, STEIGT_BIS], [LEVEL_9[quelle], 9]]) {
      const z = neuesSpiel(1), zahl = {}, N = 6000;
      z.run.nummer = stationVonLevel(nummer);
      let tools = 0;
      for (let i = 0; i < N; i++) {
        const g = neueBeute(z, quelle);
        zahl[g.seltenheit] = (zahl[g.seltenheit] ?? 0) + 1;
        assert.ok(beschreibung(g).art !== 'standardwaffe');
        if (beschreibung(g).art !== 'erweiterung') tools++;
      }
      for (const [s, p] of Object.entries(soll)) {
        if (p === 0) assert.equal(zahl[s], undefined, `${quelle} ${s}`);
        else assert.ok(Math.abs((zahl[s] / N) * 100 - p) < 2.5, `${quelle} ${nummer} ${s} ${zahl[s]}`);
      }
      assert.ok(Math.abs(tools / N - 1 / 5) < 0.03);
    }
    for (let n = 1; n < 9; n++) {
      const a = anteile(quelle, n), b = anteile(quelle, n + 1);
      assert.ok(Math.abs(Object.values(a).reduce((x, y) => x + y) - 1) < 1e-9);
      assert.ok(b.meisterlich > a.meisterlich && Object.values(b).every((x) => x >= 0));
      if (quelle === 'gegner' || n < 7) assert.ok(b.haeufig < a.haeufig && b.selten > a.selten);
      else assert.ok(b.haeufig < 1e-9);
      if (n < LEGENDAER_AB) assert.equal(a.legendaer, 0);
      assert.ok(n + 1 < LEGENDAER_AB || b.legendaer > a.legendaer);
    }
  }
});

test('Werkzeugkisten: zwei pro Level, nicht am Start oder in Türräumen, mit Platz rundherum', () => {
  for (let n = 1; n <= 15; n++) {
    const z = neuesSpiel(n), kisten = z.einrichtung.filter((d) => d.art === 'werkzeugkiste');
    assert.equal(kisten.length, WERKZEUGKISTEN);
    for (const k of kisten) {
      const r = z.welt.raeume.find((a) => imRaum(a, k));
      assert.ok(r && !imRaum(r, z.welt.startplaetze[0]) && !z.tuerraeume.some((t) => t.raum === r.id));
      for (const [a, b] of [[80, 0], [-80, 0], [0, 80], [0, -80]]) assert.ok(!imWeg(z, k.x + a, k.y + b, 26));
    }
  }
});

test('Zwei Schüsse öffnen eine Werkzeugkiste, normale Kisten sind leer', () => {
  const z = neuesSpiel(4);
  spielSchritt(z, [LEER, LEER]);
  for (const [art, heilt] of [['werkzeugkiste', 1], ['kiste', 0]]) {
    const k = z.einrichtung.find((d) => d.art === art);
    z.heilungen = []; z.funde = []; z.gegner = [];
    k.rest = 2;
    for (let i = 0; i < 2; i++) {
      Object.assign(z.kamera, { x: k.x, y: k.y });
      for (const s of z.spieler) Object.assign(s, { tot: true });
      z.geschosse = [];
      schiesse(z, { x: k.x, y: k.y, richtung: { x: 1, y: 0 }, team: 'spieler', schaden: 1, tempo: 60 });
      spielSchritt(z, [LEER, LEER]);
    }
    assert.ok(!z.einrichtung.some((d) => d.id === k.id), art);
    assert.deepEqual([z.heilungen.length, z.funde.length], [heilt, 0], art);
  }
});

test('Mehr Gegner bringen etwas mehr Funde: bei doppelt so vielen 20 statt 15', () => {
  const funde = (mal) => 15 * mal * wenigerBeiVielen(NORMAL_VIELE * mal);
  assert.ok(Math.abs(funde(1) - 15) < 1e-9 && Math.abs(funde(1.5) - 17.5) < 1e-9 && Math.abs(funde(2) - 20) < 1e-9);
  assert.equal(wenigerBeiVielen(0), 1);
  // auch im Spiel: Die Gegner in Türräumen zählen mit
  const zaehle = (mal) => {
    const z = neuesSpiel(1), N = 4000;
    z.welt.gegnerplaetze = Array(NORMAL_VIELE / 2 * mal).fill({});
    z.welt.tuerraeume = [{ wellen: [Array(NORMAL_VIELE / 2 * mal).fill({})] }];
    let zahl = 0;
    for (let i = 0; i < N; i++) {
      z.funde = [];
      verletze(z, neuerGegner(z, { art: 'x', staerke: 'zaeh', x: 0, y: 0, radius: 20, leben: 1 }), 1);
      zahl += z.funde.length;
    }
    return zahl / N;
  };
  assert.ok(Math.abs(zaehle(1) - VOM_GEGNER.zaeh) < 0.025);
  assert.ok(Math.abs(zaehle(2) - VOM_GEGNER.zaeh * 2 / 3) < 0.025);
});

// Einzigartige Funde kommen beim Boss dazu, siehe einzigartigefunde.test.mjs. Hier sind schon alle gefunden.
const ohneEinzigartige = (z) => { z.einzigartige.gefunden = einzigartigeSorten(); return z; };

test('Der erste Boss lässt zwei Erweiterungen fallen, 70 % selten und 30 % meisterlich, der letzte nichts', () => {
  const z = ohneEinzigartige(neuesSpiel(2)), zahl = {}, N = 3000;
  for (let i = 0; i < N; i++) {
    z.funde = [];
    melde(z, 'bossBesiegt', { sorte: 'x', x: 300, y: 300, von: null, letzter: false });
    assert.equal(z.funde.length, BOSS_FUNDE);
    for (const { gegenstand } of z.funde) {
      assert.equal(beschreibung(gegenstand).art, 'erweiterung');
      zahl[gegenstand.seltenheit] = (zahl[gegenstand.seltenheit] ?? 0) + 1;
    }
  }
  assert.deepEqual(Object.keys(zahl).sort(), ['meisterlich', 'selten']);
  assert.ok(Math.abs(zahl.selten / (2 * N) - 0.7) < 0.03);
  z.funde = [];
  melde(z, 'bossBesiegt', { sorte: 'x', x: 300, y: 300, von: null, letzter: true });
  assert.equal(z.funde.length, 0);
});

test('Der zweite und dritte Boss lassen Besseres fallen, auch Legendäres', () => {
  for (const [abschnitt, soll] of [[2, { selten: 0.4, meisterlich: 0.5, legendaer: 0.1 }], [3, { selten: 0.1, meisterlich: 0.6, legendaer: 0.3 }]]) {
    const z = ohneEinzigartige(neuesSpiel(2)), zahl = {}, N = 3000;
    z.run.nummer = bossStation(abschnitt);
    for (let i = 0; i < N; i++) {
      z.funde = [];
      melde(z, 'bossBesiegt', { sorte: 'x', x: 300, y: 300, von: null, letzter: false });
      for (const { gegenstand: g } of z.funde) zahl[g.seltenheit] = (zahl[g.seltenheit] ?? 0) + 1;
    }
    assert.deepEqual(Object.keys(zahl).sort(), Object.keys(soll).sort());
    for (const [s, anteil] of Object.entries(soll)) assert.ok(Math.abs(zahl[s] / (2 * N) - anteil) < 0.03, `${abschnitt} ${s}`);
  }
});

test('Normale Gegner im Bosskampf lassen nur Heilung fallen', () => {
  const z = neuesSpiel(3);
  z.welt.boss = 'x';
  z.heilungen = []; z.funde = [];
  for (let i = 0; i < 500; i++) verletze(z, neuerGegner(z, { art: 'x', staerke: 'zaeh', x: 300, y: 300, radius: 20, leben: 1 }), 1);
  assert.equal(z.funde.length, 0);
  assert.ok(z.heilungen.length > 0);
});
