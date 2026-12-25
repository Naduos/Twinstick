import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/gegner/index.js';
import '../src/level/index.js';
import '../src/biom1/index.js';
import '../src/biom2/index.js';
import '../src/funde/index.js';
import '../src/waffen/index.js';
import { neuesSpiel } from '../src/kern/spiel.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { gegenstand, istEinzigartig, neuerGegenstand } from '../src/kern/gegenstaende.js';
import { STATIONEN, stationVon } from '../src/kern/run.js';
import { neuerZufall } from '../src/kern/zufall.js';
import { melde } from '../src/kern/systeme.js';
import { ausTruhe, nochKeine, vomBoss } from '../src/funde/einzigartig.js';
import { vergleiche } from '../src/anzeige/umbau/werte.js';
import { beschreibe } from '../src/anzeige/umbau/text.js';

for (let i = 1; i <= 5; i++) gegenstand(`probe${i}`, { name: `Probe ${i}`, kurz: 'Tut etwas', art: 'schulter', keywords: ['cooldown'], einzigartig: true, werte: { schussrate: 0.5, dauer: 3, schild: 5 }, teile: () => [] });

const spiel = neuesSpiel(1);            // immer dieselbe Map, das geht schneller
// Ein ganzer Run: truhen(level) sagt, wie viele Truhen man in diesem Level öffnet. Gibt { sorte, abschnitt, wo } zurück
function run(saat, truhen = () => 5) {
  const z = spiel, gefunden = [];
  z.zufall = neuerZufall(saat);
  z.einzigartige = nochKeine();
  for (let n = 1; n <= STATIONEN; n++) {
    z.run.nummer = n;
    const { art, abschnitt, level, letzte } = stationVon(n);
    if (art === 'level') {
      for (let i = 0; i < truhen(level); i++) {
        z.einrichtung = Array.from({ length: 4 - i }, () => ({ art: 'truhe' }));
        const g = ausTruhe(z);
        if (g) gefunden.push({ sorte: g.sorte, stufe: g.seltenheit, abschnitt, level, wo: 'truhe' });
      }
    } else {
      z.funde = [];
      melde(z, 'bossBesiegt', { sorte: 'x', x: 300, y: 300, von: null, letzter: letzte });
      for (const { gegenstand: g } of z.funde) if (istEinzigartig(g.sorte)) gefunden.push({ sorte: g.sorte, stufe: g.seltenheit, abschnitt, wo: 'boss' });
    }
  }
  return gefunden;
}

test('Pro Run 4 bis 5 einzigartige Funde, keiner doppelt, je einer aus Truhe und Boss in Abschnitt 1 und 2', () => {
  const N = 300, level = {};
  let fuenf = 0;
  for (let saat = 1; saat <= N; saat++) {
    const g = run(saat);
    assert.ok(g.length === 4 || g.length === 5);
    assert.equal(new Set(g.map((o) => o.sorte)).size, g.length);
    assert.ok(g.every((o) => o.stufe === 'einzigartig'));
    assert.deepEqual(g.slice(0, 4).map((o) => `${o.abschnitt}${o.wo}`), ['1truhe', '1boss', '2truhe', '2boss']);
    if (g[4]) { fuenf++; assert.deepEqual([g[4].abschnitt, g[4].wo], [3, 'truhe']); }
    level[g[0].level] = (level[g[0].level] ?? 0) + 1;
  }
  assert.ok(Math.abs(fuenf / N - 0.5) < 0.1, `${fuenf}`);
  for (const l of [1, 2, 3]) assert.ok(Math.abs(level[l] / N - 1 / 3) < 0.1, JSON.stringify(level));
});

test('Wer nur im dritten Level eine Truhe öffnet, bekommt ihn trotzdem', () => {
  for (let saat = 1; saat <= 40; saat++) assert.ok(run(saat, (level) => (level === 3 ? 1 : 0)).length >= 4);
});

test('In jedem Level steht mindestens eine Truhe, auch in den anderen Biomen', () => {
  for (const nummer of [1, 3, 5, 7, 9, 11]) {
    const z = neuesSpiel(nummer, 'laeuft');
    z.run.nummer = nummer - 1;
    melde(z, 'springe', {});
    assert.ok(z.naechsteWelt.einrichtung.some((d) => d.art === 'truhe'), `Station ${nummer}`);
  }
});

test('Was schon jemand trägt, kommt nicht noch einmal, und normale Gegner lassen nie Einzigartiges fallen', () => {
  const z = neuesSpiel(3);
  z.run.nummer = 4;
  z.spieler = [{ slots: { schulterL: neuerGegenstand(z, 'probe1') } }];
  for (let i = 0; i < 60; i++) { z.einzigartige = nochKeine(); assert.notEqual(vomBoss(z).sorte, 'probe1'); }
  z.spieler = [];
  z.funde = [];
  let funde = 0;
  for (let i = 0; i < 600; i++) {
    z.funde = [];
    verletze(z, neuerGegner(z, { art: 'x', staerke: 'zaeh', x: 300, y: 300, radius: 20, leben: 1 }), 1);
    for (const f of z.funde) { funde++; assert.ok(!istEinzigartig(f.gegenstand.sorte)); }
  }
  assert.ok(funde > 50);
});

test('Umbau-Menü: Unter zwei Werten steht, was der einzigartige Fund tut', () => {
  const z = neuesSpiel(1), fund = neuerGegenstand(z, 'probe1'), s = { platz: 0, slots: { schulterL: null } };
  assert.equal(vergleiche(null, fund).length, 3);
  z.spieler = [s];
  z.umbau = { fund: { gegenstand: fund }, bei: 0, gegeben: null, seiten: [] };
  const text = beschreibe(z, { platz: 0, slot: 'schulterL', stelle: -1 });
  assert.deepEqual([text.kurz, text.werte.length], ['Tut etwas', 2]);
});
