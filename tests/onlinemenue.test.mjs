import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/level/index.js';
import '../src/anzeige/index.js';
import { zeigtDu } from '../src/anzeige/eigenerRoboter.js';
import { menueVon } from '../src/anzeige/menues/logik.js';
import { BUCHSTABEN, FEHLERGRUENDE, codeAus, fehlertext } from '../src/anzeige/menues/raum.js';
import { SEITEN } from '../src/anzeige/menues/seiten.js';
import { fuegeEin, tippe } from '../src/kern/eingabe/tippen.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { insMenueBitte } from '../src/kern/lauf.js';
import { meldeVerbinderAn, raumstand, verlasseRaum } from '../src/kern/netz/raum.js';
import { setzeSpiel } from '../src/kern/netz/sitzung.js';
import { PIXEL } from '../src/kern/pixel/bilder.js';
import { kann, textbreite } from '../src/kern/pixel/schrift.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { system } from '../src/kern/systeme.js';

const ausbrueche = [];
system({ name: 'horcher', bei: { gitterBruch: (z, { spieler }) => ausbrueche.push(spieler.platz) } });

const taste = (...t) => ({ ...LEER, ...Object.fromEntries(t.map((n) => [n, true])) });
const ENTER = taste('waehlen', 'start'), A = taste('waehlen', 'a'), B = taste('zurueck'), RUNTER = taste('runter');

// Ein Verbinder, bei dem der Test bestimmt, was passiert.
let melde = null, gesucht = null;
const verbinder = {
  erstelle(m) { melde = m; m.code('KWTR'); },
  trittBei(code, m) { melde = m; gesucht = code; },
  brichAb() {},
};
const leitung = () => ({ sende() {}, schliesse() {} });

function menue() {
  verlasseRaum();
  meldeVerbinderAn(verbinder);
  gesucht = null;
  const z = neuesSpiel(4, 'start');
  setzeSpiel(z);
  const schritt = (e = LEER, f = z.online ? LEER : null, n = 1) => { for (let i = 0; i < n; i++) spielSchritt(z, [e, f]); };
  const druecke = (e, f) => { schritt(e, f); schritt(); };
  schritt();
  const m = { z, schritt, druecke, seite: () => menueVon(z)?.seite ?? null };
  m.zumCode = () => { druecke(RUNTER); druecke(A); druecke(RUNTER); druecke(A); };
  m.raumAuf = () => { druecke(RUNTER); druecke(A); druecke(A); };
  m.verbunden = () => { m.raumAuf(); melde.verbunden(leitung()); schritt(LEER, LEER, 40); };
  return m;
}
const tippeAlles = (text) => { for (const key of text) tippe({ key }); };

test('Raum erstellen: Roboter 1 bricht sofort aus, Zurück schließt den Raum', () => {
  const { z, schritt, druecke, raumAuf, seite } = menue();
  ausbrueche.length = 0;
  raumAuf();
  assert.equal(seite(), 'warten');
  assert.equal(raumstand().zustand, 'wartet');
  schritt(LEER, null, 100);
  assert.deepEqual(ausbrueche, [0]);
  assert.equal(z.spieler.length, 0, 'niemand kann an diesem Computer dazukommen');
  druecke(B);
  assert.equal(seite(), 'online');
  assert.equal(raumstand().zustand, 'aus');
  druecke(B);
  assert.equal(seite(), 'haupt');
});

test('Code tippen: nur Buchstaben aus dem Feld, verbunden wird erst mit vier', () => {
  const { z, schritt, druecke, zumCode, seite } = menue();
  zumCode();
  assert.equal(seite(), 'eingabe');
  tippeAlles('kiow'); schritt();
  assert.equal(z.menue.code, 'KW', 'I und O gibt es nicht');
  tippe({ key: 'Backspace' }); tippeAlles('wtrx'); schritt();
  assert.equal(z.menue.code, 'KWTR');
  druecke(ENTER);
  assert.equal(gesucht, 'KWTR');
  assert.equal(seite(), 'suche');
  druecke(B);
  assert.deepEqual([seite(), z.menue.code], ['eingabe', 'KWTR'], 'der Code steht noch da');
  druecke(RUNTER);
  tippe({ key: 'Backspace' }); schritt();
  z.menue.wahl = 25; druecke(ENTER);
  assert.equal(seite(), 'eingabe', 'mit drei Buchstaben passiert nichts');
});

test('Vierter Buchstabe und Enter im selben Schritt verbinden schon', () => {
  const { schritt, zumCode } = menue();
  zumCode();
  fuegeEin('KWTR'); schritt(ENTER);
  assert.equal(gesucht, 'KWTR');
});

test('Einfügen findet den Code auch in einem Satz', () => {
  assert.equal(codeAus('kwtr'), 'KWTR');
  assert.equal(codeAus(' KWTR\n'), 'KWTR');
  assert.equal(codeAus('Der Code ist KWTR!'), 'KWTR');
  assert.equal(codeAus('K-W-T-R'), 'KWTR');
  assert.equal(codeAus('12'), '');
});

test('Mit dem Controller erreicht man im Tastenfeld jede Taste, am Rand geht es drüben weiter', () => {
  const { z, druecke, zumCode } = menue();
  zumCode();
  const text = () => SEITEN.eingabe.punkte()[z.menue.wahl].text, geh = (...r) => { for (const t of r) druecke(taste(t)); return text(); };
  assert.equal(text(), 'A');
  assert.equal(geh('rechts'), 'B');
  assert.equal(geh('runter'), 'H');
  assert.equal(geh('links', 'links'), 'M');
  assert.equal(geh('runter', 'runter'), 'Z');
  assert.equal(geh('runter'), 'Verbinden');
  assert.equal(geh('links'), 'Löschen');
  assert.equal(geh('rechts'), 'Verbinden');
  assert.ok(BUCHSTABEN.includes(geh('hoch')));
  const besucht = new Set([0]), offen = [0];
  while (offen.length) {
    const von = offen.pop();
    for (const r of ['hoch', 'runter', 'links', 'rechts']) { z.menue.wahl = von; geh(r); if (!besucht.has(z.menue.wahl)) { besucht.add(z.menue.wahl); offen.push(z.menue.wahl); } }
  }
  assert.equal(besucht.size, 26);
});

test('Fehler: Nochmal sucht denselben Code, Zurück führt zur Eingabe', () => {
  const { z, schritt, druecke, zumCode, seite } = menue();
  zumCode(); fuegeEin('KWTR'); schritt(); druecke(ENTER);
  melde.fehler('keinRaum'); schritt();
  assert.equal(seite(), 'raumfehler');
  gesucht = null; druecke(ENTER);
  assert.deepEqual([seite(), gesucht], ['suche', 'KWTR']);
  melde.fehler('voll'); schritt(); druecke(B);
  assert.deepEqual([seite(), z.menue.code], ['eingabe', 'KWTR']);
});

test('Beim Ersteller öffnet Nochmal einen neuen Raum, raumZu kennt nur Zurück', () => {
  const { schritt, druecke, raumAuf, seite } = menue();
  raumAuf(); melde.fehler('keinNetz'); schritt();
  druecke(ENTER);
  assert.equal(seite(), 'warten');
  druecke(B); druecke(RUNTER); druecke(A);
  fuegeEin('KWTR'); schritt(); druecke(ENTER);
  melde.fehler('raumZu'); schritt();
  assert.deepEqual(SEITEN.raumfehler.punkte().map((p) => p.text), ['Zurück']);
  druecke(ENTER);
  assert.equal(seite(), 'online');
});

test('Im Raum: Der Run beginnt erst, wenn beide bereit sind, und man kann es zurücknehmen', () => {
  const { z, druecke, verbunden, seite } = menue();
  ausbrueche.length = 0;
  verbunden();
  assert.equal(seite(), 'bereit');
  assert.equal(z.spieler.length, 2);
  druecke(ENTER, LEER);
  assert.deepEqual(z.menue.bereit, [true, false]);
  druecke(ENTER, LEER);
  assert.deepEqual(z.menue.bereit, [false, false]);
  druecke(LEER, A);
  const knopf = SEITEN.bereit.punkte()[0], maus = (klick) => ({ ...LEER, klick, zeiger: { x: (knopf.x + 5) * PIXEL, y: (knopf.y + 5) * PIXEL } });
  druecke({ ...maus(true), zeiger: { x: 5, y: 5 } }, LEER);
  assert.equal(z.phase, 'start', 'daneben geklickt');
  druecke(maus(true), LEER);
  assert.equal(z.phase, 'laeuft');
});

test('Ins Menü führt zurück in den Raum, ohne neuen Ausbruch und ohne alte Bereitschaft', () => {
  const { z, schritt, druecke, verbunden, seite } = menue();
  ausbrueche.length = 0;
  verbunden(); schritt(LEER, LEER, 100);
  assert.deepEqual(ausbrueche, [1], 'Roboter 1 ist schon beim Warten ausgebrochen');
  druecke(ENTER, ENTER);
  assert.equal(z.phase, 'laeuft');
  schritt(LEER, LEER, 40);
  druecke(taste('pause'), LEER);
  insMenueBitte(z);
  schritt(LEER, LEER, 100);
  assert.deepEqual([z.phase, seite(), z.menue.bereit, z.spieler.length], ['start', 'bereit', [false, false], 2]);
  assert.deepEqual(ausbrueche, [1]);
});

test('Wer Zurück drückt, verlässt den Raum. Drückt es der andere, bleibt man noch verbunden', async () => {
  const { schritt, druecke, verbunden, seite } = menue();
  verbunden();
  druecke(LEER, B); await null;
  assert.equal(raumstand().zustand, 'verbunden');
  melde.code('KWTR'); schritt();
  assert.equal(seite(), 'warten', 'Spieler 2 ist weg, der Raum bleibt offen');
  melde.verbunden(leitung()); schritt(LEER, LEER, 40);
  druecke(B, LEER); await null; schritt();
  assert.deepEqual([seite(), raumstand().zustand], ['online', 'aus']);
});

test('Fehlertexte passen auf die Tafel, unbekannte Gründe bekommen einen allgemeinen Text', () => {
  assert.equal(fehlertext('irgendwas')[0], 'Fehler');
  for (const grund of [...FEHLERGRUENDE, 'irgendwas']) {
    const [oben, ...zeilen] = fehlertext(grund, 'WWWW');
    assert.ok(textbreite(oben, 2) <= 310 && zeilen.length <= 3, grund);
    for (const t of [oben, ...zeilen]) { assert.ok(kann(t), t); assert.ok(textbreite(t) <= 310, t); }
  }
});

test('"Du" steht nur am Anfang des ersten Levels', () => {
  const z = { phase: 'laeuft', run: { nummer: 1 }, schritt: 200 };
  assert.ok(zeigtDu(z));
  for (const anders of [{ schritt: 10 }, { schritt: 500 }, { phase: 'start' }, { run: { nummer: 2 } }]) assert.ok(!zeigtDu({ ...z, ...anders }));
});
