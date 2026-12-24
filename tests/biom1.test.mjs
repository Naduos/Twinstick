import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/waffen/index.js';
import '../src/gegner/index.js';
import '../src/funde/index.js';
import '../src/level/index.js';
import '../src/biom1/index.js';
import { REIHEN, UMRISS } from '../src/kern/pixel/farben.js';
import { baue } from '../src/kern/pixel/figur.js';
import { PIXEL } from '../src/kern/pixel/bilder.js';
import { inWand } from '../src/kern/kollision.js';
import { neuerGegner } from '../src/kern/schaden.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { setzeWelt } from '../src/kern/welt.js';
import { neuerZufall } from '../src/kern/zufall.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { neueBiomMap } from '../src/level/biome.js';
import { messeWege } from '../src/level/wege.js';
import { BILDER } from '../src/biom1/bilder/index.js';
import { opferteile } from '../src/biom1/bilder/bau.js';
import { boden } from '../src/biom1/boden/index.js';
import { EIGENE, istEi } from '../src/biom1/dinge/arten.js';
import { ANTEIL, DAUER, WARNEN } from '../src/biom1/gefahren/eier.js';
import { GEDULD } from '../src/biom1/gefahren/treibsand.js';
import { LANGSAMER } from '../src/biom1/zustand.js';

const MAPS = 6;
const station = (level) => ({ biom: 'biom1', level, levelImRun: 3 + level, abschnitt: 2 });
const map = (level, saat, welt = {}) => neueBiomMap({ zufall: neuerZufall(saat * 7919 + level), welt }, station(level));
const maps = Object.fromEntries([1, 2, 3].map((l) => [l, Array.from({ length: MAPS }, (_, i) => map(l, i))]));
const laufe = (z, n, e = LEER) => { for (let i = 0; i < n; i++) spielSchritt(z, [e, null]); };

// Ein Spiel in einer eigenen Map dieses Bioms, ohne Gegner
function spiel(level, saat = 1) {
  const z = neuesSpiel(4);
  setzeWelt(z, map(level, saat));
  laufe(z, 1);
  z.gegner = [];
  return z;
}
const stelle = (o, x, y) => Object.assign(o, { x, y, altX: x, altY: y, schonBis: 0 });

test('Gleicher Zufall ergibt dieselbe Map, anderer eine andere', () => {
  for (const l of [1, 2, 3]) {
    assert.deepEqual(map(l, 3), maps[l][3]);
    assert.notDeepEqual(maps[l][0].waende, maps[l][1].waende);
  }
});

test('Der größte Gegner und beide Roboter kommen überall hin, auch zum Ausgang', () => {
  for (const l of [1, 2, 3]) for (const w of maps[l]) {
    const { naechster } = messeWege(w, 20, 31);
    for (const r of [...w.raeume, w.aufzuege.at(-1)]) assert.ok(naechster(r, r.x + r.b / 2, r.y + r.h / 2) >= 0, `Level ${l}`);
    for (const p of w.gegnerplaetze) assert.ok(!inWand({ welt: w }, p.x, p.y, 31));
    for (const dx of [-45, 45]) assert.ok(!inWand({ welt: w }, w.start.x + dx, w.start.y, 26), 'Startplatz');
  }
});

test('Die Levels sind etwa so voll wie in der Basis', () => {
  for (const l of [1, 2, 3]) for (const w of maps[l]) {
    const zahl = w.gegnerplaetze.length + w.tuerraeume.flatMap((t) => t.wellen.flat()).length;
    assert.ok(zahl >= 75 && zahl <= 170, `Level ${l}: ${zahl} Gegner`);
    assert.ok(w.raeume.length >= 11 && w.raeume.length <= 16, `Level ${l}: ${w.raeume.length} Bereiche`);
  }
});

test('Level 1 und 2: keine Türen, Truhen bewacht in einer Sackgasse, Treibsand nur in Level 2', () => {
  for (const l of [1, 2]) for (const w of maps[l]) {
    assert.equal(w.tuerraeume.length, 0);
    const schatz = w.raeume.filter((r) => r.schatz), truhen = w.einrichtung.filter((d) => d.art === 'truhe');
    assert.equal(schatz.length, 1);
    assert.ok(!schatz[0].hauptweg && truhen.length >= 4);
    const dichte = (r) => w.gegnerplaetze.filter((p) => p.raum === r.id).length / r.flaeche;
    const andere = w.raeume.filter((r) => r.id && !r.schatz);
    assert.ok(dichte(schatz[0]) > 1.2 * (andere.reduce((n, r) => n + dichte(r), 0) / andere.length), 'dort stehen besonders viele');
    assert.equal((w.treibsand ?? []).length > 0, l === 2);
  }
});

test('Level 3: alle Kammerarten, 2 bis 3 Beutekammern, nur eine mit Truhen, die letzte vor dem Ausgang', () => {
  for (const w of maps[3]) {
    const beute = w.raeume.filter((r) => r.art === 'beute');
    assert.ok(beute.length >= 2 && beute.length <= 3);
    assert.deepEqual(new Set(w.tuerraeume.map((t) => t.raum)), new Set(beute.map((r) => r.id)));
    assert.equal(beute.filter((r) => r.schatz).length, 1);
    const letzte = beute.find((r) => r.id === w.aufzuege.at(-1).raum);
    assert.ok(letzte && !letzte.schatz);
    for (const art of ['brut', 'schleim', 'kult']) assert.ok(w.raeume.some((r) => r.art === art), art);
    assert.ok(w.tuerraeume.every((t) => t.wellen.flat().every((g) => g.wie === 'kokon')));
    // Mit geschlossenen Türen ist jede Beutekammer wirklich zu.
    for (const r of beute) {
      const zu = { ...w, waende: [...w.waende, ...r.tueren.map(({ x, y, b, h }) => ({ x, y, b, h }))], einrichtung: [] }, { naechster } = messeWege(zu, 20, 14);
      assert.equal(naechster({ x: r.mitte.x - 60, y: r.mitte.y - 60, b: 120, h: 120 }, r.mitte.x, r.mitte.y), -1);
    }
  }
});

test('Nach dem Kerkermeister kommt man aus dem Loch, sonst aus einem Tor', () => {
  assert.deepEqual([map(1, 1, { loch: {} }).ankunft, map(1, 1).ankunft], ['loch', 'tor']);
});

test('Boden und Wände: für jedes Stück lauter echte Farben, am Rand des Stücks nahtlos', () => {
  for (const l of [1, 2, 3]) {
    const w = maps[l][0], x = Math.floor(w.start.x / PIXEL), y = Math.floor(w.start.y / PIXEL), gross = boden(w, x, y, 48), klein = boden(w, x + 16, y + 16, 16);
    assert.ok(gross.length === 48 * 48 && gross.every((f) => /^#[0-9a-f]{6}$/.test(f)));
    for (let n = 0; n < 256; n++) assert.equal(klein[n], gross[(16 + Math.floor(n / 16)) * 48 + 16 + (n % 16)]);
  }
});

test('Jedes eigene Ding hat ein Bild, und keins davon ist rot, denn rot heißt explosiv', () => {
  assert.deepEqual(Object.keys(BILDER).sort(), [...EIGENE].sort());
  for (const [art, { b, h, teile }] of [...Object.entries(BILDER), ['opfer', { b: 44, h: 40, teile: opferteile }]]) {
    const farben = baue(b, h, teile()).farben.filter((f) => f && f !== UMRISS);
    assert.ok(farben.length > 20 && !farben.some((f) => REIHEN.rot.includes(f)), art);
  }
});

test('Ein Ei schwillt an, wenn man zu nah kommt, platzt und kostet 20 % der jetzigen Leben', () => {
  const z = spiel(3), s = z.spieler[0], ei = z.einrichtung.find(istEi);
  z.einrichtung = [ei];
  stelle(s, ei.x + 70, ei.y); s.leben = 50;
  laufe(z, 1);
  assert.ok(!z.einrichtung.includes(ei) && z.biom1.platzend.length === 1);
  laufe(z, WARNEN);
  assert.ok(s.verschleimt);
  assert.equal(s.leben, 50);
  laufe(z, DAUER + 2);
  assert.ok(Math.abs(s.leben - 50 * (1 - ANTEIL)) < 1e-9, `${s.leben}`);
  assert.equal(s.verschleimt, null);
});

test('Gegner allein lösen Eier nicht aus, werden aber getroffen. Zerschossene Eier platzen auch', () => {
  const z = spiel(3), s = z.spieler[0], ei = z.einrichtung.find(istEi);
  z.einrichtung = [ei];
  stelle(s, z.welt.start.x, z.welt.start.y);
  const g = neuerGegner(z, { art: 'puppe', x: ei.x + 60, y: ei.y, radius: 24, leben: 40, friert: true });
  laufe(z, 30);
  assert.equal(z.biom1.platzend.length, 0);
  z.geschosse = [];
  ei.rest = 1;
  z.einrichtung = [ei];
  // genau wie der Kern es meldet, wenn ein Schuss es zerstört
  z.einrichtung = [];
  return import('../src/kern/systeme.js').then(({ melde }) => {
    melde(z, 'einrichtungZerstoert', { ding: ei, von: s.id });
    laufe(z, WARNEN + 1);
    assert.ok(g.verschleimt && g.frost.anteil === LANGSAMER);
    laufe(z, DAUER + 2);
    assert.ok(Math.abs(g.leben - 32) < 1e-9);
    assert.equal(s.leben, s.maxLeben);
  });
});

test('Schaden aus Schleim schützt nicht vor anderen Treffern', () => {
  const z = spiel(3), s = z.spieler[0];
  stelle(s, z.welt.start.x, z.welt.start.y);
  s.verschleimt = { bis: z.schritt + 100, schaden: 2, offen: 1, naechster: 0 };
  laufe(z, 1);
  assert.equal(s.leben, 98);
  assert.ok(s.schonBis <= z.schritt);
});

test('Schleim am Boden bremst Spieler um 35 %, danach ist alles wieder normal', () => {
  const fahre = (schleim) => {
    const z = spiel(3), s = z.spieler[0], m = z.welt.raeume.find((r) => r.art === 'beute').mitte, e = { ...LEER, bewegen: { x: 1, y: 0 } };
    z.einrichtung = []; z.tuerraeume = []; z.welt.tuerraeume = [];
    z.welt.schleim = schleim ? [{ x: m.x, y: m.y, rx: 900, ry: 900 }] : [];
    stelle(s, m.x - 100, m.y);
    laufe(z, 20, e);
    assert.equal(e.bewegen.x, 1);
    return s.x - m.x + 100;
  };
  assert.ok(Math.abs(fahre(true) / fahre(false) - (1 - LANGSAMER)) < 0.01);
});

test('Treibsand zieht zur Mitte, tut erst nach 2 Sekunden weh und lässt einen wieder heraus', () => {
  const z = spiel(2), s = z.spieler[0], t = z.welt.treibsand[0];
  z.einrichtung = [];
  stelle(s, t.x + t.radius * 0.9, t.y);
  laufe(z, 60);
  assert.ok(s.x < t.x + t.radius * 0.6);
  stelle(s, t.x, t.y); z.biom1.imSand[0] = 0;
  laufe(z, GEDULD - 1);
  assert.equal(s.leben, s.maxLeben);
  laufe(z, 60);
  assert.ok(Math.abs(s.leben - s.maxLeben * 0.9) < 1e-9, `${s.leben}`);
  laufe(z, 60, { ...LEER, bewegen: { x: 1, y: 0 } });
  assert.ok(s.x > t.x + t.radius);
});

test('Die Haut vor dem Boss geht erst auf, wenn die letzte Beutekammer geschafft ist', () => {
  const z = spiel(3), { tuer, raum } = z.welt.aufzuege.at(-1), mitte = [tuer.x + tuer.b / 2, tuer.y + tuer.h / 2];
  assert.ok(inWand(z, ...mitte, 5));
  z.tuerraeume.find((t) => t.raum === raum).zustand = 'frei';
  laufe(z, 1);
  assert.ok(!inWand(z, ...mitte, 5));
  assert.notEqual(z.biom1.hautAuf, null);
});

test('Beutekammer: Türen gehen zu, Wellen kommen aus Kokons, danach ist sie frei', () => {
  const z = spiel(3), s = z.spieler[0], { raum } = z.welt.tuerraeume[0], m = z.welt.raeume.find((r) => r.id === raum).mitte;
  stelle(s, m.x, m.y);
  let gesehen = 0;
  for (let i = 0; i < 2400 && z.tuerraeume[0].zustand !== 'frei'; i++) {
    s.leben = s.maxLeben;
    laufe(z, 1);
    gesehen += z.gegner.length;
    z.gegner = [];
  }
  assert.equal(z.tuerraeume[0].zustand, 'frei');
  assert.equal(gesehen, z.welt.tuerraeume[0].wellen.flat().length);
});
