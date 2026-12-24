// Prüft Raumcode, Suche und Abweisen mit einem nachgemachten Vermittler, ohne Internet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUCHSTABEN, neuerCode } from '../src/online/code.js';
import { vergleiche } from '../src/online/fassung.js';
import { neuerVerbinder } from '../src/online/verbinder.js';

const warte = (ms = 0) => new Promise((r) => setTimeout(r, ms));
async function bis(fn) { for (let i = 0; i < 200 && !fn(); i++) await warte(10); assert.ok(fn(), 'kam nicht'); }

// Alle Zimmer mit demselben Code sehen sich, wie bei Trystero. Kanäle mit derselben Nummer gehören zusammen.
function netz() {
  const zimmer = new Map();
  let nr = 0;
  function tritt(_, code) {
    const ich = `p${nr++}`, hoert = { an: null, kommt: null, geht: null, fehler: null }, leute = {};
    const mitte = { ich, hoert, leute, kanal: {} };
    const andere = zimmer.get(code) ?? new Map();
    zimmer.set(code, andere);
    const verbindung = (wer) => ({
      createDataChannel() {
        const k = { readyState: 'connecting', send(t) { const g = andere.get(wer)?.kanal[ich]; queueMicrotask(() => g?.onmessage?.({ data: t })); }, close() { k.readyState = 'closed'; } };
        mitte.kanal[wer] = k;
        setTimeout(() => { if (k.readyState === 'connecting') { k.readyState = 'open'; k.onopen(); } });
        return k;
      },
    });
    const treffen = (a, b) => { a.leute[b.ich] = { connection: a.verbindung(b.ich) }; a.hoert.kommt?.({ peerId: b.ich }); };
    mitte.verbindung = verbindung;
    setTimeout(() => {
      for (const b of andere.values()) { treffen(mitte, b); treffen(b, mitte); }
      andere.set(ich, mitte);
    });
    return {
      makeAction: () => ({
        send: async (daten, { target }) => { setTimeout(() => andere.get(target)?.hoert.an?.(structuredClone(daten), { peerId: ich })); },
        onMessage: (fn) => { hoert.an = fn; },
      }),
      onPeerJoin: (fn) => { hoert.kommt = fn; }, onPeerLeave: (fn) => { hoert.geht = fn; }, onError: (fn) => { hoert.fehler = fn; },
      getPeers: () => leute,
      async leave() { andere.delete(ich); for (const b of andere.values()) { delete b.leute[ich]; b.hoert.geht?.({ peerId: ich }); } },
    };
  }
  return { tritt, sockets: () => ({ a: { readyState: 1 } }) };
}

const NEU = { kennung: 'neu', datum: '2026-12-24T12:00:00Z' }, ALT = { kennung: 'alt', datum: '2026-12-23T12:00:00Z' };
function mitspieler(n, fassung = NEU, suchzeit = 3000) {
  const log = [], m = { log, leitung: null, verbinder: neuerVerbinder({ ruhe: 60, gruss: 40, ...n, fassung, suchzeit }) };
  m.melde = { code: (c) => log.push(c), fehler: (g) => log.push(g), verbunden: (l, wer) => { m.leitung = l; m.wer = wer; log.push('verbunden'); } };
  return m;
}
async function offenerRaum(n, fassung) {
  const a = mitspieler(n, fassung);
  a.verbinder.erstelle(a.melde);
  await bis(() => a.log.length);
  return [a, a.log[0]];
}

test('Raumcode: 4 Buchstaben ohne I und O, jedes Mal ein anderer', () => {
  const codes = Array.from({ length: 300 }, neuerCode);
  for (const c of codes) assert.match(c, /^[A-HJ-NP-Z]{4}$/);
  assert.equal(BUCHSTABEN.length, 24);
  assert.ok(new Set(codes).size > 280);
});

test('Fassung: gleiche Kennung passt, sonst zählt das Datum', () => {
  assert.equal(vergleiche(NEU, { ...NEU, datum: ALT.datum }), null, 'wann gebaut wurde, ist bei gleichem Code egal');
  assert.equal(vergleiche(ALT, NEU), 'ichAlt');
  assert.equal(vergleiche(NEU, ALT), 'andererAlt');
  assert.equal(vergleiche(NEU, { ...ALT, datum: NEU.datum }), 'verschieden');
  assert.equal(vergleiche(NEU, undefined), 'verschieden');
});

test('Beitreten, reden, Dritter abgewiesen, gehen und wiederkommen', async () => {
  const n = netz(), [a, code] = await offenerRaum(n), b = mitspieler(n), c = mitspieler(n);
  b.verbinder.trittBei(code.toLowerCase(), b.melde);
  await bis(() => a.leitung && b.leitung);
  a.leitung.sende('eins'); a.leitung.sende('zwei');
  await warte(5);
  const kam = [];
  b.leitung.beiText = (t) => kam.push(t);
  assert.deepEqual(kam, ['eins', 'zwei'], 'was zu früh kommt, wird aufgehoben');

  c.verbinder.trittBei(code, c.melde);
  await bis(() => c.log.length);
  assert.deepEqual(c.log, ['voll']);
  assert.deepEqual(a.log, [code, 'verbunden'], 'die beiden merken nichts');

  let ende = null;
  a.leitung.beiEnde = (gegangen) => { ende = gegangen; };
  b.verbinder.brichAb();
  await bis(() => a.log.length === 3);
  assert.equal(ende, true);
  assert.equal(a.log[2], code, 'der Raum ist mit demselben Code wieder offen');
  b.verbinder.trittBei(code, b.melde);
  await bis(() => a.log.length === 4 && b.log.length === 2);

  a.verbinder.brichAb();
  await bis(() => b.log.length === 3);
  assert.equal(b.log[2], 'raumZu');
});

test('Verschiedene Dateien: beide erfahren, wer die ältere hat', async () => {
  const n = netz(), [a, code] = await offenerRaum(n), b = mitspieler(n, ALT);
  b.verbinder.trittBei(code, b.melde);
  await bis(() => a.log.length === 2 && b.log.length === 1);
  assert.deepEqual([a.log[1], b.log[0]], ['andererAlt', 'ichAlt']);
  assert.equal(a.leitung, null);
});

test('Suche endet: kein Raum, kein Netz, abgebrochen', async () => {
  const n = netz(), a = mitspieler(n, NEU, 30), b = mitspieler({ ...n, sockets: () => ({}) }, NEU, 30), c = mitspieler(n, NEU, 30), d = mitspieler({ ...n, sockets: () => ({}) }, NEU, 30);
  a.verbinder.trittBei('ABCD', a.melde);
  b.verbinder.trittBei('EFGH', b.melde);
  c.verbinder.trittBei('JKLM', c.melde); c.verbinder.brichAb();
  d.verbinder.erstelle(d.melde);
  await warte(200);
  assert.deepEqual([a.log, b.log, c.log, d.log], [['keinRaum'], ['keinNetz'], [], ['keinNetz']]);
});

test('Abgerissene Leitung: kein Tschüss heißt nicht gegangen', async () => {
  const n = netz();
  let zimmerB;
  const [a, code] = await offenerRaum(n), b = mitspieler({ ...n, tritt: (...w) => (zimmerB = n.tritt(...w)) });
  b.verbinder.trittBei(code, b.melde);
  await bis(() => a.leitung && b.leitung);
  let ende = null;
  a.leitung.beiEnde = (gegangen) => { ende = gegangen; };
  await zimmerB.leave();
  assert.equal(ende, false);
  assert.equal(a.log.at(-1), code);
  a.verbinder.brichAb(); b.verbinder.brichAb();
});

// Wie der Kern mitten im Run: Ist die Leitung weg, bleibt der Raum offen.
function imRun(m, lage) {
  m.lage = lage;
  m.leitung.beiEnde = () => { m.leitung = null; m.verbinder.bleibe(() => m.lage); };
}
async function paarImRun(n, andere = {}) {
  const [a, code] = await offenerRaum(n), b = mitspieler({ ...n, ...andere });
  b.verbinder.trittBei(code, b.melde);
  await bis(() => a.leitung && b.leitung);
  assert.deepEqual([a.wer, b.wer], [{ gast: false }, { gast: true, platz: 1 }]);
  imRun(a, { platz: 0, allein: false }); imRun(b, { platz: 1, allein: false });
  return [a, b, code];
}
const reden = async (a, b) => {
  const kam = [];
  b.leitung.beiText = (t) => kam.push(t);
  a.leitung.sende('da');
  await bis(() => kam.length);
};

test('Mitten im Run: Reißt die Leitung ab, finden sich beide von selbst wieder', async () => {
  const [a, b] = await paarImRun(netz());
  for (const wer of [a, b]) {
    const alt = [a.leitung, b.leitung];
    wer.leitung.abgerissen();
    await bis(() => a.leitung && b.leitung && a.leitung !== alt[0] && b.leitung !== alt[1]);
    assert.deepEqual([a.wer, b.wer], [{ gast: false }, { gast: true, platz: 1 }]);
    await reden(a, b); await reden(b, a);
    imRun(a, a.lage); imRun(b, b.lage);
  }
  assert.ok(!b.log.includes('abgebrochen'));
  a.verbinder.brichAb(); b.verbinder.brichAb();
});

test('Mitten im Run: Schließt Spieler 1 sein Fenster, kommt er mit dem Code zu Spieler 2 zurück', async () => {
  const n = netz(), [a, b, code] = await paarImRun(n);
  a.verbinder.brichAb();
  await bis(() => !b.leitung);
  const neu = mitspieler(n), dritter = mitspieler(n), alt = mitspieler(n, ALT);
  alt.verbinder.trittBei(code, alt.melde);
  await bis(() => alt.log.length);
  assert.deepEqual(alt.log, ['ichAlt'], 'eine alte Datei stört den Run nicht');
  neu.verbinder.trittBei(code, neu.melde);
  await bis(() => neu.leitung && b.leitung);
  assert.deepEqual([neu.wer, b.wer], [{ gast: true, platz: 0 }, { gast: false }]);
  await reden(b, neu);
  dritter.verbinder.trittBei(code, dritter.melde);
  await bis(() => dritter.log.length);
  assert.deepEqual(dritter.log, ['voll']);
  neu.verbinder.brichAb(); b.verbinder.brichAb();
});

test('Mitten im Run: Wer noch wartet, kommt zu dem, der allein spielt. Spielen beide allein, bleiben sie getrennt', async () => {
  const n = netz(), [a, b] = await paarImRun(n);
  b.lage = { platz: 1, allein: true };
  b.verbinder.bleibe(() => b.lage);
  await bis(() => b.wer.gast === false && a.wer.gast);
  assert.equal(a.wer.platz, 0);
  await reden(b, a);

  imRun(a, { platz: 0, allein: true }); imRun(b, b.lage);
  a.leitung.abgerissen();
  await bis(() => !b.leitung);
  await warte(300);
  assert.deepEqual([a.leitung, b.leitung], [null, null]);
  a.lage = { platz: 0, allein: false };
  await bis(() => a.leitung && b.leitung);
  a.verbinder.brichAb(); b.verbinder.brichAb();
});

test('Steht der Mitspieler nach einem Absturz selbst wieder vor der Tür, heißt es nicht gleich „Raum ist voll“', async () => {
  const n = netz(), [a, b, code] = await paarImRun(n), neu = mitspieler(n);
  await warte(100);                               // von b kommt nichts mehr, die Leitung steht aber noch
  neu.verbinder.trittBei(code, neu.melde);
  await warte(150);
  assert.deepEqual(neu.log, []);
  b.leitung.beiEnde = null;
  a.leitung.abgerissen();
  b.verbinder.brichAb();
  await bis(() => neu.leitung && a.leitung);
  assert.deepEqual(neu.wer, { gast: true, platz: 1 });
  a.verbinder.brichAb(); neu.verbinder.brichAb();
});
