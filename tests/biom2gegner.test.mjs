// Die Gegner im Biom von Naduos: wer wo steht und was jede Art tut.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/gegner/index.js';
import '../src/funde/index.js';
import '../src/klang/index.js';
import '../src/biom2/index.js';
import { springeInsBiom } from '../src/level/index.js';
import { neueBiomMap } from '../src/level/biome.js';
import { WERTE } from '../src/biom2/gegner/werte.js';
import { HELFER, IM_DORF, UEBERALL } from '../src/biom2/gegner/verteilen.js';
import { HOECHSTENS } from '../src/biom2/gegner/pilzmutter.js';
import { KOMMT_DURCH } from '../src/biom2/gegner/blattwaechter.js';
import { artVon, artenIn } from '../src/kern/gegner/arten.js';
import { schiesse } from '../src/kern/geschosse.js';
import { verletze } from '../src/kern/schaden.js';
import { melde } from '../src/kern/systeme.js';
import { neuerZufall } from '../src/kern/zufall.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { tonVon } from '../src/klang/toene.js';

const maps = Array.from({ length: 10 }, (_, i) => neueBiomMap({ zufall: neuerZufall(i * 37 + 3) }, { biom: 'biom2', levelImRun: 7 + (i % 3) }));
const laufe = (z, n, tu) => { for (let i = 0; i < n; i++) { tu?.(z); spielSchritt(z, [LEER, LEER]); } };

// Leeres Feld ohne Wände, der Spieler steht bei (1500, 1500)
// Die Map zu bauen dauert, darum nur einmal, danach gibt es Kopien.
let vorlage = null;
const feld = () => structuredClone(vorlage ??= neuesFeld());
function neuesFeld() {
  const z = neuesSpiel(3);
  laufe(z, 1);
  z.phase = 'laeuft';
  springeInsBiom(z, 'biom2');
  laufe(z, 1);
  z.spieler.length = 1;
  z.gegner = []; z.hausgegner = []; z.tuerraeume = []; z.welt.waende = []; z.einrichtung = []; z.schnapper = [];
  const [s] = z.spieler;
  s.x = s.altX = 1500; s.y = s.altY = 1500; s.schonBis = 0;
  z.kamera.x = 1500; z.kamera.y = 1500;
  return z;
}
function stelle(z, art, x, y = 1500, staerke = 'mittel') {
  melde(z, 'stelleGegnerAuf', { x, y, art, staerke });
  const g = z.gegner.at(-1);
  g.leben = g.maxLeben = 1000 - 1;
  return g;
}
const schaden = (z) => { const [s] = z.spieler; const weg = s.maxLeben - s.leben; s.leben = s.maxLeben; return weg; };

test('Es gibt genau die 12 gewählten Arten, die Kleinen kommen nie von allein', () => {
  assert.equal(UEBERALL.length, 12);
  assert.deepEqual(artenIn('biom2').toSorted(), UEBERALL.toSorted());
});

test('Im Dorf leben nur Pilzwesen, im Wald alle Arten, Helfer etwa halb so oft', () => {
  const zahl = {};
  for (const m of maps) {
    for (const p of m.gegnerplaetze) {
      const dorf = m.raeume.find((r) => r.id === p.raum)?.typ === 'dorf';
      assert.ok((dorf ? IM_DORF : UEBERALL).includes(p.art), p.art);
      if (p.haus) assert.ok(dorf);
      if (p.getarnt) assert.ok(!dorf);
      if (!dorf) zahl[p.art] = (zahl[p.art] ?? 0) + 1;
    }
    for (const g of m.tuerraeume.flatMap((t) => t.wellen.flat())) { assert.ok(UEBERALL.includes(g.art)); assert.equal(g.wie, artVon(g).auftritt[0]); zahl[g.art] = (zahl[g.art] ?? 0) + 1; }
  }
  const schnitt = (l) => l.reduce((a, n) => a + (zahl[n] ?? 0), 0) / l.length, verhaeltnis = schnitt(HELFER) / schnitt(UEBERALL.filter((a) => !HELFER.includes(a)));
  assert.ok(verhaeltnis > 0.3 && verhaeltnis < 0.65, `${verhaeltnis}`);
  const alle = maps.flatMap((m) => m.gegnerplaetze);
  assert.ok(alle.some((p) => p.haus) && alle.some((p) => p.getarnt));
});

test('Jede Art hat ein Geräusch für ihr Ende', () => { for (const art of Object.keys(WERTE)) assert.ok(tonVon(`${art}Tod`), art); });

test('Alle, die angreifen, treffen einen stehenden Spieler, aber nie ohne Vorwarnung', () => {
  for (const art of UEBERALL.filter((a) => !['pilzmutter', 'pilzschamane'].includes(a))) {
    for (const staerke of ['schwach', 'mittel', 'zaeh']) {
      const z = feld(), g = stelle(z, art, 1720, 1500, staerke);
      laufe(z, 15);
      assert.equal(schaden(z), 0, `${art} trifft sofort`);
      let summe = 0;
      for (let i = 0; i < 700; i++) { laufe(z, 1); summe += schaden(z); }
      assert.ok(summe > 0, `${art} ${staerke} trifft nie`);
      assert.ok(summe < 330, `${art} ${staerke}: ${summe}`);
      assert.ok(Number.isFinite(g.x + g.y + g.blick.x + g.blick.y), art);
    }
  }
});

test('Gift trifft nur Spieler', () => {
  const z = feld(), g = stelle(z, 'sporenwerfer', 1800), o = stelle(z, 'bluetenauge', 1500, 1540);
  o.zustand = 'jagen'; o.bis = 1e9;
  laufe(z, 200, () => { z.spieler[0].schonBis = 0; });
  assert.ok(schaden(z) > 0);
  assert.equal(o.leben, o.maxLeben);
  assert.ok(g.zustand);
});

test('Der Schamane heilt andere, greift aber nicht an', () => {
  const z = feld(), g = stelle(z, 'pilzschamane', 1850), o = stelle(z, 'bluetenauge', 1850, 1600);
  o.bis = 1e9; o.leben = 200;
  laufe(z, 240);
  assert.ok(o.leben > 200);
  assert.equal(schaden(z), 0);
  assert.ok(!g.tot);
});

test('Die Pilzmutter ruft immer 2 bis 3 Pilzlinge auf einmal, aber nie mehr als 4', () => {
  const z = feld(), g = stelle(z, 'pilzmutter', 1800), kleine = () => z.gegner.filter((o) => o.art === 'pilzling' && !o.tot);
  const wuerfe = [];
  let meiste = 0, davor = 0;
  laufe(z, 6000, () => {
    z.spieler[0].leben = z.spieler[0].maxLeben;
    const n = kleine().length;
    if (n > davor) wuerfe.push(n - davor);
    meiste = Math.max(meiste, n);
    if (z.schritt % 700 === 0) for (const o of kleine()) verletze(z, o, 999);
    davor = kleine().length;
  });
  assert.ok(wuerfe.length > 5 && wuerfe.every((n) => n === 2 || n === 3), wuerfe.join());
  assert.ok(wuerfe.includes(2) && wuerfe.includes(3), wuerfe.join());
  assert.equal(meiste, HOECHSTENS);
  const vorher = z.funde.length + z.heilungen.length;
  for (let i = 0; i < 80; i++) { melde(z, 'stelleGegnerAuf', { x: 1500, y: 1200, art: 'pilzling', staerke: 'zaeh' }); verletze(z, z.gegner.at(-1), 999); }
  assert.equal(z.funde.length + z.heilungen.length, vorher, 'Pilzlinge lassen nichts fallen');
  assert.ok(!g.tot);
});

test('Der Teilpilz zerfällt in zwei Kleine, die Kleinen nicht weiter', () => {
  const z = feld(), g = stelle(z, 'teilpilz', 1800);
  laufe(z, 2);
  verletze(z, g, 9999);
  laufe(z, 1);
  assert.deepEqual(z.gegner.map((o) => o.art), ['teilpilzKlein', 'teilpilzKlein']);
  assert.ok(Math.abs(z.gegner[0].y - z.gegner[1].y) + Math.abs(z.gegner[0].x - z.gegner[1].x) > 20);
  for (const o of [...z.gegner]) verletze(z, o, 9999);
  laufe(z, 1);
  assert.equal(z.gegner.length, 0);
});

test('Der Rankenpeitscher zieht den Getroffenen heran', () => {
  const z = feld(), [s] = z.spieler;
  stelle(z, 'rankenpeitscher', 1770);
  laufe(z, 90);
  assert.ok(s.x > 1560, `${s.x}`);
});

test('Der Wurzler ist unter der Erde unverwundbar und danach verwundbar', () => {
  const z = feld(), g = stelle(z, 'wurzler', 1850);
  const bis = (zustand) => { for (let i = 0; i < 600 && g.zustand !== zustand; i++) laufe(z, 1); assert.equal(g.zustand, zustand); };
  bis('unten');
  laufe(z, 2);
  assert.equal(verletze(z, g, 50), false);
  const radius = g.radius;
  bis('oben');
  laufe(z, 4);
  assert.ok(g.radius > radius && verletze(z, g, 50));
});

test('Die Blätter des Wächters halten Schüsse von vorne ab, von hinten nicht', () => {
  for (const [von, richtung, anteil] of [[1660, 1, KOMMT_DURCH], [1960, -1, 1]]) {
    const z = feld(), g = stelle(z, 'blattwaechter', 1800);
    laufe(z, 2);
    g.blick = { x: -1, y: 0 }; g.zustand = 'pause'; g.bis = 1e9;
    z.spieler[0].x = von;
    schiesse(z, { x: von, y: 1500, richtung: { x: richtung, y: 0 }, team: 'spieler', schaden: 100, tempo: 900, von: z.spieler[0].id });
    laufe(z, 20);
    assert.equal(g.maxLeben - g.leben, 100 * anteil);
  }
});

test('Der Wächter stellt sich zwischen den Spieler und einen anderen Gegner', () => {
  const z = feld(), o = stelle(z, 'bluetenauge', 1950), g = stelle(z, 'blattwaechter', 1950, 1650);
  o.bis = 1e9;
  laufe(z, 150);
  assert.ok(g.x < o.x - 30 && Math.abs(g.y - o.y) < 30, `${g.x} ${g.y}`);
});

test('Die Leuchtmotte fliegt über Einrichtung, aber nicht durch Wände', () => {
  const z = feld(), g = stelle(z, 'leuchtmotte', 1980);
  z.einrichtung = [{ id: 1, art: 'teich', x: 1800, y: 1500, b: 60, h: 1200, hoch: false }];
  laufe(z, 150);
  assert.ok(g.x < 1790, `${g.x}`);
  const y = feld(), w = stelle(y, 'leuchtmotte', 1980);
  y.welt.waende = [{ x: 1780, y: 0, b: 40, h: 3000 }];
  laufe(y, 200);
  assert.ok(w.x > 1820);
});

test('Schüsse in den Körper der Schlange zählen', () => {
  const z = feld(), g = stelle(z, 'giftschlange', 2050);
  laufe(z, 45);
  const p = g.spur.at(-2);
  assert.ok(Math.abs(p.x - g.x) > 40);
  schiesse(z, { x: p.x, y: p.y - 60, richtung: { x: 0, y: 1 }, team: 'spieler', schaden: 100, tempo: 900, von: z.spieler[0].id });
  laufe(z, 8);
  assert.equal(g.maxLeben - g.leben, 100);
});

test('Getarnte warten, bis jemand nah kommt oder sie trifft', () => {
  const z = feld();
  const neu = (x) => { z.welt.gegnerplaetze = [{ x, y: 1500, art: 'dornenschleuder', getarnt: true }]; return stelle(z, 'dornenschleuder', x); };
  const a = neu(1950);
  laufe(z, 120);
  assert.equal(a.zustand, 'getarnt');
  verletze(z, a, 5);
  laufe(z, 2);
  assert.equal(a.zustand, 'erwacht');
  z.gegner = [];
  const b = neu(1650);
  laufe(z, 3);
  assert.equal(b.zustand, 'erwacht');
  laufe(z, 40);
  assert.ok(!['erwacht', 'getarnt'].includes(b.zustand));
});

test('Im Dorf kommen die Bewohner erst aus den Häusern, wenn jemand da ist', () => {
  const z = neuesSpiel(11);
  laufe(z, 1);
  z.phase = 'laeuft';
  springeInsBiom(z, 'biom2');
  laufe(z, 1);
  const { length } = z.hausgegner, plaetze = z.welt.gegnerplaetze.length, [s] = z.spieler;
  assert.ok(length > 0);
  assert.equal(z.gegner.length + length, plaetze);
  laufe(z, 200);
  assert.equal(z.hausgegner.length, length);
  const { raum } = z.hausgegner[0], r = z.welt.raeume.find((o) => o.id === raum), hier = () => z.hausgegner.filter((h) => h.raum === raum).length, vorher = hier();
  laufe(z, 1500, () => { s.x = s.altX = r.x + r.b / 2; s.y = s.altY = r.y + r.h / 2 + 150; s.leben = s.maxLeben; for (const g of z.gegner) if (g.wach && g.art !== 'pilzling' && z.schritt % 60 === 0) verletze(z, g, 999); });
  assert.ok(hier() < vorher && hier() === 0, `${vorher} -> ${hier()}`);
});

test('Gleiche Eingaben ergeben den gleichen Spielstand, und er ist sauberes JSON', () => {
  const spiele = [1, 2].map(() => { const z = feld(); UEBERALL.forEach((a, i) => stelle(z, a, 1150 + (i % 6) * 140, i < 6 ? 1250 : 1750, ['schwach', 'mittel', 'zaeh'][i % 3])); laufe(z, 500, () => { z.spieler[0].leben = 100; }); return JSON.stringify(z); });
  assert.equal(spiele[0], spiele[1]);
  assert.equal(JSON.stringify(JSON.parse(spiele[0])), spiele[0]);
});

test('Der Strahl des Blütenauges reicht weit, kommt aber nie ohne Warnung', () => {
  const z = feld(), g = stelle(z, 'bluetenauge', 2110), [s] = z.spieler;
  let gewarnt = 0, getroffen = 0;
  for (let i = 0; i < 400 && !getroffen; i++) {
    laufe(z, 1);
    if (g.zustand === 'oeffnet') { gewarnt++; assert.equal(s.leben, 100); }
    if (s.leben < 100) getroffen = i;
  }
  assert.ok(getroffen, 'auf 610 trifft er noch');
  assert.ok(gewarnt >= 45, `nur ${gewarnt} Schritte Warnung`);
});

test('Von vorne bekommt der Wächter 80 % weniger Schaden, egal womit', () => {
  for (const [x, durch] of [[1600, 10], [2000, 50]]) {
    const z = feld(), g = stelle(z, 'blattwaechter', 1800);
    laufe(z, 2);
    g.blick = { x: -1, y: 0 }; g.leben = g.maxLeben = 40;
    z.spieler[0].x = x;
    verletze(z, g, 50, z.spieler[0].id);
    assert.equal(g.leben, Math.max(0, 40 - durch));
    assert.equal(!!g.tot, durch > 40);
  }
});

test('Pilzlinge sind die Schnellsten, aber die Schwächsten', () => {
  for (const s of ['schwach', 'mittel', 'zaeh']) for (const [art, w] of Object.entries(WERTE)) {
    if (art === 'pilzling') continue;
    assert.ok(WERTE.pilzling[s].tempo > w[s].tempo && WERTE.pilzling[s].leben < w[s].leben, `${art} ${s}`);
  }
});
