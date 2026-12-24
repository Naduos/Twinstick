import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { schiesse } from '../src/kern/geschosse.js';
import { haltAn } from '../src/kern/lauf.js';
import { SIEG_NACH, STATIONEN, bossStation, naechsteStation, station, stationVon } from '../src/kern/run.js';
import { PLATZHALTER, UNVERWUNDBAR, boss, neueArena } from '../src/kern/bosse.js';
import { balkenVon } from '../src/kern/bossbalken.js';
import { gibVerbesserung, verbesserung } from '../src/kern/verbesserungen.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { system } from '../src/kern/systeme.js';
import { rekorde, letztesErgebnis, werteAus } from '../src/kern/rekorde.js';
import { lautstaerke, setzeLautstaerke } from '../src/kern/einstellungen.js';
import { vergiss } from '../src/kern/speicher.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { leseController } from '../src/kern/eingabe/controller.js';

const A = { ...LEER, a: true }, START = { ...LEER, start: true }, PAUSE = { ...LEER, pause: true };
const warte = (z, n, e = [LEER, LEER]) => { for (let i = 0; i < n; i++) spielSchritt(z, e); };
function run(eingaben = [A, A]) {
  const z = neuesSpiel(4, 'start');
  spielSchritt(z, eingaben);
  spielSchritt(z, eingaben.map((e) => e && START));
  warte(z, 40);
  return z;
}
const besiegtes = [];
system({ name: 'zuhoerer', bei: { bossBesiegt(z, d) { besiegtes.push(d); } } });

function inArena(z, abschnitt) {
  z.run.nummer = bossStation(abschnitt) - 1;
  setzeWelt(z, neueArena(z, abschnitt));
  warte(z, 1);
}
const toeteBoss = (z) => { for (const id of [...z.boss.ids]) verletze(z, z.gegner.find((g) => g.id === id), 99999, z.spieler[0].id); };

test('Ein Run: drei Level und ein Boss, das dreimal, dann der Endboss', () => {
  const alle = Array.from({ length: STATIONEN }, (_, i) => stationVon(i + 1));
  assert.deepEqual(alle.map((s) => `${s.abschnitt}${s.art === 'boss' ? 'B' : s.level}`), ['11', '12', '13', '1B', '21', '22', '23', '2B', '31', '32', '33', '3B', '3B']);
  assert.deepEqual(alle.map((s) => s.levelImRun), [1, 2, 3, 3, 4, 5, 6, 6, 7, 8, 9, 9, 9]);
  assert.deepEqual(alle.map((s) => s.endboss), alle.map((s, i) => i === 12));
});

test('Jede neue Map ist eine Station weiter, eine normale Map statt des Bosses zählt nicht für Rekorde', () => {
  const z = run();
  assert.equal(z.run.nummer, 1);
  for (let i = 0; i < 2; i++) { setzeWelt(z, leererRaum()); warte(z, 1); }
  assert.deepEqual([station(z).level, naechsteStation(z).art, z.run.gilt], [3, 'boss', true]);
  setzeWelt(z, leererRaum()); warte(z, 1);
  assert.equal(z.run.gilt, false);
});

test('Erst der dritte Boss beendet den Run, nach 3 Sekunden, solange nimmt niemand Schaden', () => {
  const z = run();
  besiegtes.length = 0;
  inArena(z, 1);
  assert.deepEqual([z.boss.sorte, z.boss.ids.length], [PLATZHALTER, 1]);
  toeteBoss(z);
  warte(z, SIEG_NACH + 5);
  assert.equal(z.phase, 'laeuft');
  for (const abschnitt of [2, 3]) { inArena(z, abschnitt); toeteBoss(z); }
  assert.deepEqual(besiegtes.map((b) => b.letzter), [false, false, true]);
  assert.equal(naechsteStation(z), null);
  z.spieler[0].schonBis = 0;
  assert.equal(verletze(z, z.spieler[0], 50), false);
  warte(z, SIEG_NACH - 1);
  assert.equal(z.phase, 'laeuft');
  warte(z, 2);
  assert.equal(z.phase, 'gewonnen');
  warte(z, 70);
  spielSchritt(z, [A, LEER]);
  assert.deepEqual([z.phase, z.run.nummer, z.run.siegAm, z.run.besiegt], ['laeuft', 1, null, 0]);
});

test('Sterben im selben Moment der Boss und alle Spieler, ist der Run gewonnen', () => {
  const z = run();
  inArena(z, 3);
  for (const s of z.spieler) { s.schonBis = 0; verletze(z, s, 9999); }
  toeteBoss(z);
  warte(z, SIEG_NACH + 1);
  assert.equal(z.phase, 'gewonnen');
});

test('Ein Boss aus zwei Teilen ist erst besiegt, wenn beide weg sind', () => {
  const teil = (z, x) => neuerGegner(z, { art: 'zwilling', x, y: 300, radius: 20, leben: 10 });
  boss('zwillinge', { name: 'Zwillinge', biom: 'basis', arena: () => leererRaum(), aufstellen: (z) => [teil(z, 300), teil(z, 500)] });
  assert.throws(() => boss('nirgends', {}), /entweder biom oder endboss/);
  const z = run();
  besiegtes.length = 0;
  inArena(z, 1);
  verletze(z, z.gegner[0], 99);
  warte(z, 1);
  assert.equal(besiegtes.length, 0);
  verletze(z, z.gegner[0], 99);
  assert.equal(besiegtes[0].sorte, 'zwillinge');
  assert.equal(z.run.besiegt, 2);
});

test('Pause: jeder kann anhalten und jeder weiterspielen, Menüs bleiben unberührt', () => {
  const z = run();
  warte(z, 3, [PAUSE, LEER]);                         // gehalten zählt nur einmal
  assert.deepEqual([z.pause.platz, z.pause.taste], [0, true]);
  const { schritt } = z;
  warte(z, 20);
  assert.equal(z.schritt, schritt);
  warte(z, 1, [LEER, PAUSE]);
  assert.equal(z.pause, null);
  warte(z, 5);
  assert.equal(z.schritt, schritt + 5);
  haltAn(z, 0);
  warte(z, 1, [PAUSE, LEER]);
  assert.deepEqual([z.pause.platz, z.pause.taste], [0, false]);
});

test('Drücken am Anfang beide auf Start, hält das Spiel nicht gleich an', () => {
  const z = neuesSpiel(4, 'start');
  spielSchritt(z, [A, A]);
  const beides = { ...START, pause: true };
  spielSchritt(z, [beides, LEER]);
  warte(z, 5, [beides, LEER]);
  warte(z, 5, [beides, beides]);
  assert.deepEqual([z.phase, z.pause], ['laeuft', null]);
});

test('Start am Controller ist auch die Pause-Taste', () => {
  const buttons = Array.from({ length: 18 }, (_, i) => ({ pressed: i === 11 }));
  assert.equal(leseController({ index: 8, id: '8BitDo (Vendor: 2dc8)', mapping: '', axes: [0, 0, 0, 0], buttons }).pause, true);
});

test('Verbesserungen wirken nur für den, der sie hat', () => {
  verbesserung('probe', {
    name: 'Probe', text: 'Nur für den Test',
    neu(z, s, v) { v.treffer = 0; },
    schuss(z, s, v, schuss) { schuss.abprallen = (schuss.abprallen ?? 0) + 2; },
    einstecken: (z, s, v, menge) => menge / 2,
    schritt(z, s, v) { v.lief = true; },
    bei: { getroffen(z, s, v, { ziel }) { if (ziel === s) v.treffer++; } },
  });
  const z = run(), [a, b] = z.spieler;
  gibVerbesserung(z, a, 'probe');
  const schuss = (s) => schiesse(z, { x: s.x, y: s.y, richtung: { x: 1, y: 0 }, team: 'spieler', tempo: 1, von: s.id }).abprallen;
  assert.deepEqual([schuss(a), schuss(b)], [2, 0]);
  for (const s of [a, b]) { s.schonBis = 0; verletze(z, s, 20); }
  warte(z, 1);
  assert.deepEqual([a.leben, b.leben], [90, 80]);
  assert.deepEqual(a.verbesserungen, [{ sorte: 'probe', treffer: 1, lief: true }]);
  assert.deepEqual(JSON.parse(JSON.stringify(z.spieler)), z.spieler);
  assert.throws(() => gibVerbesserung(z, a, 'gibtsNicht'), /nicht angemeldet/);
});

function mitSpeicher(tu) {
  const daten = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => daten.get(k) ?? null, setItem: (k, v) => daten.set(k, v) } });
  vergiss();
  try { tu(daten); } finally { delete globalThis.localStorage; vergiss(); }
}
const ende = (phase, anzahl, r) => ({ phase, spieler: Array(anzahl).fill({}), run: { nummer: 1, besiegt: 0, siegAm: null, gilt: true, ...r } });

test('Rekorde: allein und zu zweit getrennt, nur Besseres zählt und bleibt gespeichert', () => mitSpeicher(() => {
  assert.deepEqual(werteAus(ende('verloren', 1, { nummer: 3, besiegt: 40 })).neu, ['station', 'besiegt']);
  werteAus(ende('gewonnen', 2, { nummer: 8, besiegt: 500, siegAm: 9000 }));
  assert.deepEqual(werteAus(ende('gewonnen', 2, { nummer: 8, besiegt: 400, siegAm: 8000 })).neu, ['zeit']);
  werteAus(ende('verloren', 2, { nummer: 8, besiegt: 999, gilt: false }));
  assert.deepEqual(letztesErgebnis().neu, []);
  vergiss();
  assert.deepEqual(rekorde(), { allein: { zeit: null, station: 3, besiegt: 40 }, zuZweit: { zeit: 8000, station: 8, besiegt: 500 } });
}));

test('Aus dem kürzeren Run bleibt alles außer dem schnellsten Sieg', () => mitSpeicher((daten) => {
  const alt = { allein: { zeit: 5000, station: 8, besiegt: 300 }, zuZweit: { zeit: null, station: 4, besiegt: 90 } };
  daten.set('twinstick.rekorde', JSON.stringify(alt)); vergiss();
  assert.deepEqual(rekorde(), { ...alt, allein: { ...alt.allein, zeit: null } });
  werteAus(ende('verloren', 1, { nummer: 9, besiegt: 10 })); vergiss();
  assert.deepEqual(rekorde().allein, { zeit: null, station: 9, besiegt: 300 });
  assert.deepEqual(werteAus(ende('gewonnen', 1, { nummer: 12, besiegt: 1, siegAm: 7000 })).neu, ['zeit', 'station']);
  vergiss();
  assert.equal(rekorde().allein.zeit, 7000);
}));

test('Lautstärke bleibt gespeichert, ohne Speicher oder mit kaputten Daten läuft alles weiter', () => {
  mitSpeicher((daten) => {
    assert.equal(lautstaerke(), 10);
    setzeLautstaerke(3); vergiss();
    assert.equal(lautstaerke(), 3);
    setzeLautstaerke(-5);
    assert.equal(lautstaerke(), 0);
    daten.set('twinstick.lautstaerke', '{kaputt'); daten.set('twinstick.rekorde', '7'); vergiss();
    assert.equal(lautstaerke(), 10);
    assert.equal(rekorde().allein.zeit, null);
  });
  setzeLautstaerke(4);
  assert.equal(lautstaerke(), 4);
});

test('Der Lebensbalken erscheint mit dem Kampf und zählt besiegte Teile mit', () => {
  const z = run();
  assert.equal(balkenVon(z), null);
  z.run.nummer = bossStation(1) - 1;
  setzeWelt(z, neueArena(z, 1));
  warte(z, 1);
  const [a, b] = z.boss.ids.map((id) => z.gegner.find((g) => g.id === id));
  a.schonBis = b.schonBis = UNVERWUNDBAR;
  assert.equal(balkenVon(z), null);
  a.schonBis = b.schonBis = 0;
  assert.deepEqual(balkenVon(z), { name: 'Zwillinge', anteil: 1, phasen: [], spaet: false });
  verletze(z, a, 1e6, z.spieler[0].id);
  warte(z, 1);
  assert.equal(balkenVon(z).anteil, b.leben / (a.maxLeben + b.maxLeben));
});

test('Die Kamera bleibt in welt.bildrand', () => {
  const z = run();
  setzeWelt(z, { ...leererRaum(1280, 1200), start: { x: 640, y: 1100 }, bildrand: { x: 0, y: 240, b: 1280, h: 720 } });
  warte(z, 5);
  assert.deepEqual([z.kamera.x, z.kamera.y], [640, 600]);
  z.welt.bildrand = null;
  warte(z, 60);
  assert.ok(z.kamera.y > 700);
});
