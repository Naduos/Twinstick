import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { melde, system } from '../src/kern/systeme.js';
import { haltAn } from '../src/kern/lauf.js';
import { verletze } from '../src/kern/schaden.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { gegenstand, neuerGegenstand } from '../src/kern/gegenstaende.js';
import { REIHEN } from '../src/kern/pixel/farben.js';
import { BILD, oberkoerperbild } from '../src/roboter/teile.js';
import { slotname } from '../src/roboter/slotteile.js';

const boden = [];
system({ name: 'bodentest', bei: { toolAusgebaut(z, d) { boden.push(d); } } });

const bild = () => [{ form: 'kasten', x: 1, y: -1, b: 12, h: 6, farbe: 'oliv', ton: 3 }, { form: 'linie', x: 0, y: 0, x2: 6, y2: -2, dick: 1.5, farbe: 'rot', ton: 3 }];
gegenstand('kanone', { name: 'Kanone', art: 'standardwaffe', keywords: ['projektil'], werte: {} });
gegenstand('werfer', { name: 'Werfer', art: 'schulter', keywords: ['projektil'], werte: {}, teile: bild });
gegenstand('platte', { name: 'Platte', art: 'ruecken', keywords: ['dauer'], werte: {}, teile: () => [{ form: 'kasten', b: 6, h: 10, farbe: 'oliv', ton: 3 }] });
gegenstand('einmal', { name: 'Einmal', art: 'erweiterung', keywords: ['projektil'], einzeln: true });
gegenstand('doppel', { name: 'Doppel', art: 'erweiterung', keywords: ['projektil'] });

function spiel() {
  const z = neuesSpiel(1);
  spielSchritt(z, [LEER, LEER]);
  boden.length = 0;
  const s = z.spieler[0];
  const neu = (sorte, stufe) => neuerGegenstand(z, sorte, stufe);
  return { z, s, neu, ein: (slot, g, platz) => melde(z, 'einbauen', { spieler: s, slot, gegenstand: g, platz }), aus: (slot, platz) => melde(z, 'ausbauen', { spieler: s, slot, platz }) };
}

test('Tools einbauen, dasselbe Tool auch in beide Schultern', () => {
  const { z, s, neu, ein } = spiel(), a = neu('werfer'), b = neu('werfer'), p = neu('platte');
  ein('schulterR', a); ein('schulterL', b); ein('ruecken', p);
  assert.deepEqual([s.slots.schulterR, s.slots.schulterL, s.slots.ruecken], [a, b, p]);
  assert.equal(z.spieler[1].slots.schulterL, null, 'der Mitspieler bleibt unverändert');
  assert.equal(boden.length, 0);
});

test('Tauschen und Ausbauen: das alte Tool fällt samt Erweiterungen heraus', () => {
  const { s, neu, ein, aus } = spiel(), alt = neu('werfer'), frisch = neu('werfer', 'selten');
  ein('schulterL', alt); ein('schulterL', neu('doppel'));
  ein('schulterL', frisch);
  assert.equal(s.slots.schulterL, frisch);
  assert.deepEqual([boden.length, boden[0].gegenstand, boden[0].slot, alt.erweiterungen.length], [1, alt, 'schulterL', 1]);
  aus('schulterL');
  assert.deepEqual([s.slots.schulterL, boden[1].gegenstand], [null, frisch]);
  aus('schulterL');
  assert.equal(boden.length, 2, 'leerer Slot: es fällt nichts');
});

test('Erweiterungen: einbauen, tauschen und ausbauen, alte sind verloren', () => {
  const { s, neu, ein, aus } = spiel(), [a, b, c] = [neu('doppel'), neu('doppel'), neu('doppel')];
  ein('schulterL', neu('werfer')); ein('schulterL', a); ein('schulterL', b);
  assert.throws(() => ein('schulterL', c), /kein Platz/);
  ein('schulterL', c, 0);
  assert.deepEqual(s.slots.schulterL.erweiterungen, [c, b]);
  aus('schulterL', 1);
  assert.deepEqual([s.slots.schulterL.erweiterungen, boden.length], [[c], 0]);
});

test('Was nur einmal passt, geht kein zweites Mal hinein, nur als Ersatz', () => {
  const { s, neu, ein } = spiel(), [a, b, c] = [neu('einmal'), neu('doppel'), neu('einmal', 'selten')];
  ein('schulterL', neu('werfer', 'selten')); ein('schulterL', a); ein('schulterL', b);
  assert.throws(() => ein('schulterL', c), /nur einmal/);
  assert.throws(() => ein('schulterL', c, 1), /nur einmal/);
  assert.deepEqual(s.slots.schulterL.erweiterungen, [a, b]);
  ein('schulterL', c, 0);
  assert.deepEqual(s.slots.schulterL.erweiterungen, [c, b]);
  ein('schulterR', neu('werfer')); ein('schulterR', a);
  assert.deepEqual(s.slots.schulterR.erweiterungen, [a], 'im anderen Tool geht noch einer');
});

test('Was nicht passt, gibt einen Fehler und ändert nichts', () => {
  const { s, neu, ein, aus } = spiel(), w = neu('werfer');
  ein('schulterL', w); ein('ruecken', neu('platte')); ein('standardwaffe', neu('kanone'));
  const vorher = JSON.stringify(s.slots);
  for (const f of [
    () => ein('ruecken', neu('werfer')), () => ein('gibtsnicht', neu('werfer')), () => ein('ruecken', neu('doppel')),
    () => ein('schulterR', neu('doppel')), () => ein('schulterL', neu('doppel'), 0), () => aus('schulterL', 0),
    () => ein('standardwaffe', neu('kanone')), () => aus('standardwaffe'),
  ]) assert.throws(f);
  assert.deepEqual([JSON.stringify(s.slots), boden.length], [vorher, 0]);
});

test('Umstecken: die Schultern tauschen, Erweiterungen bleiben drin, auch in der Pause', () => {
  const { z, s, neu, ein } = spiel(), w = neu('werfer');
  haltAn(z, 0);
  ein('schulterL', w); ein('schulterL', neu('doppel'));
  melde(z, 'umstecken', { spieler: s });
  assert.deepEqual([s.slots.schulterL, s.slots.schulterR, w.erweiterungen.length, boden.length], [null, w, 1, 0]);
  assert.deepEqual(JSON.parse(JSON.stringify(z)), z);
});

test('Beim Tod und im nächsten Level bleibt alles eingebaut', () => {
  const { z, s, neu, ein } = spiel(), w = neu('werfer');
  ein('schulterL', w); ein('schulterL', neu('doppel'));
  verletze(z, s, 1000);
  assert.ok(s.tot);
  setzeWelt(z, leererRaum());
  spielSchritt(z, [LEER, LEER]);
  assert.deepEqual([s.tot, s.slots.schulterL, w.erweiterungen.length, boden.length], [false, w, 1, 0]);
});

test('Tools, Seltenheit und Erweiterungen sieht man am Roboter, nichts wird abgeschnitten', () => {
  const { s, neu, ein, aus } = spiel();
  const zaehle = (farbe) => oberkoerperbild('blau', false, s.slots, 0).farben.filter((f) => REIHEN[farbe].includes(f)).length;
  const leer = slotname(s.slots);
  assert.equal(zaehle('oliv'), 0);
  ein('schulterR', neu('werfer', 'legendaer'));
  assert.ok(zaehle('oliv') > 20 && zaehle('gelb') > 0);
  assert.notEqual(slotname(s.slots), leer);
  const ohne = zaehle('violett');
  for (let i = 0; i < 5; i++) ein('schulterR', neu('doppel', 'meisterlich'));
  assert.equal(zaehle('violett'), ohne + 5, 'jede Erweiterung ist genau ein Punkt');
  ein('schulterL', neu('werfer', 'legendaer')); ein('ruecken', neu('platte'));
  for (let i = 0; i < 5; i++) ein('schulterL', neu('doppel'));
  for (let n = 0; n < 64; n++) {
    const { farben } = oberkoerperbild('blau', false, s.slots, (n / 64) * 2 * Math.PI);
    assert.equal(farben.filter((f) => REIHEN.violett.includes(f)).length, 5, 'in jeder Richtung alle Lichter einzeln');
    for (let i = 0; i < BILD; i++) for (const k of [i, (BILD - 1) * BILD + i, i * BILD, i * BILD + BILD - 1]) assert.equal(farben[k], null);
  }
  aus('schulterR');
  assert.ok(slotname(s.slots).includes('-'));
});
