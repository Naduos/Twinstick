import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/waffen/index.js';
import '../src/roboter/index.js';
import '../src/gegner/index.js';
import '../src/funde/index.js';
import '../src/ablauf/index.js';
import '../src/level/index.js';
import '../src/boss1/index.js';
import '../src/anzeige/index.js';
import { ORTE, ausruestungVon, einstellung, leereAusruestung, pruefeAusruestung, setzeAusruestung, setzeOrt, startpunkte } from '../src/kern/entwickler.js';
import { BASIS, biom } from '../src/kern/biome.js';
import { boss, bosseIn } from '../src/kern/bosse.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { station } from '../src/kern/run.js';
import { schreibe, vergiss } from '../src/kern/speicher.js';
import { menueVon } from '../src/anzeige/menues/logik.js';
import { SEITEN } from '../src/anzeige/menues/seiten.js';
import { SETS, setVon, welchesSet } from '../src/anzeige/entwickler/sets.js';
import { probewelt } from './probebiom.mjs';

const taste = (...t) => ({ ...LEER, ...Object.fromEntries(t.map((n) => [n, true])) });
const A = taste('waehlen', 'a'), START = taste('start', 'pause'), B = taste('zurueck'), R1 = taste('schulterR'), L1 = taste('schulterL');

function spiel() {
  schreibe('entwickler', null);
  const z = neuesSpiel(4, 'start');
  const schritt = (e = LEER, n = 1, f = null) => { for (let i = 0; i < n; i++) spielSchritt(z, [e, f]); };
  const druecke = (e, f = null) => { schritt(e, 1, f); schritt(LEER, 1, f && LEER); };
  const seite = () => menueVon(z)?.seite ?? null, punkte = () => SEITEN[z.menue.seite].punkte(z);
  const waehle = (passt, e = A) => {              // direkt auf den Punkt, dann drücken
    z.menue.wahl = punkte().findIndex((p) => (typeof passt === 'string' ? p.text === passt : passt(p)));
    assert.ok(z.menue.wahl >= 0, `${passt} in ${z.menue.seite}`);
    druecke(e);
  };
  schritt();
  return { z, schritt, druecke, seite, punkte, waehle };
}
function imEntwicklerrun(biomname = BASIS, start = 'level1') {
  const s = spiel();
  s.waehle('Entwickler');
  setzeOrt(biomname, start);
  s.waehle('Run starten');
  s.druecke(START);
  s.schritt(LEER, 3);
  return s;
}

test('Start im gewählten Level oder beim Boss, der Run zählt nicht', () => {
  const { z } = imEntwicklerrun(BASIS, 'level3');
  assert.equal(z.phase, 'laeuft');
  assert.deepEqual([station(z).level, station(z).biom, z.run.nummer, z.run.gilt], [3, BASIS, 3, false]);
  const b = imEntwicklerrun(BASIS, bosseIn(BASIS)[0]);
  assert.equal(b.z.boss.sorte, bosseIn(BASIS)[0]);
  assert.equal(b.z.run.nummer, 4);
  const erstes = imEntwicklerrun(BASIS, 'level1');
  assert.equal(erstes.z.run.nummer, 1);
  assert.ok(!erstes.z.welt.aufzuege.some((a) => a.zweck === 'start'), 'beginnt im Gefängnis');
});

test('Spielen beginnt weiter einen normalen Run', () => {
  const { z, waehle, druecke, schritt, seite } = spiel();
  waehle('Entwickler');
  druecke(B);
  assert.equal(seite(), 'haupt');
  waehle('Spielen'); druecke(START); schritt(LEER, 3);
  assert.deepEqual([z.run.nummer, z.run.gilt, z.entwickler], [1, true, null]);
});

test('Unfertige Biome lassen sich nicht starten und verraten nichts, danach geht es im richtigen Abschnitt los', () => {
  const { z, waehle, seite, punkte } = spiel();
  waehle('Entwickler');
  setzeOrt('biom2');
  assert.ok(punkte().some((p) => p.wert === 'Noch nicht fertig'));
  waehle('Run starten');
  assert.equal(seite(), 'entwickler');
  biom('biom2', { name: 'Geheim', map: (z, st, hilfe) => probewelt(st, hilfe) });
  boss('probe', { name: 'Geheimboss', biom: 'biom2', arena: () => ({ breite: 2560, hoehe: 1440, start: { x: 1280, y: 1000 }, waende: [] }), aufstellen: (w) => neuerGegner(w, { art: 'probe', x: 1280, y: 400, radius: 40, leben: 50 }) });
  assert.deepEqual(startpunkte('biom2').map((p) => p.name), ['Level 1', 'Level 2', 'Level 3', 'Boss 1']);
  assert.ok(!JSON.stringify([ORTE, punkte()]).includes('Geheim'));
  const s = imEntwicklerrun('biom2', 'level2');
  assert.deepEqual([station(s.z).biom, station(s.z).levelImRun], ['biom2', 8]);
  assert.equal(imEntwicklerrun('biom2', 'probe').z.boss.sorte, 'probe');
  assert.equal(z.phase, 'start');
});

test('Fertige Sets passen genau, und beide Spieler haben eigene Ausrüstung', () => {
  SETS.forEach((s, i) => {
    assert.deepEqual(setVon(i).slots, s.ausruestung().slots, s.name);          // nichts fällt weg
    assert.equal(welchesSet(setVon(i)), i);
  });
  const s = spiel();
  s.waehle('Entwickler');
  setzeAusruestung(s.z, 0, setVon(4));
  setzeAusruestung(s.z, 1, setVon(1));
  s.waehle('Run starten');
  s.schritt(LEER, 2, LEER);
  s.druecke(START, LEER);
  s.schritt(LEER, 3, LEER);
  const [eins, zwei] = s.z.spieler;
  assert.deepEqual([eins.slots.standardwaffe.plaetze, zwei.slots.standardwaffe.plaetze], [5, 3]);
  assert.deepEqual([eins.slots.ruecken.seltenheit, zwei.slots.ruecken.seltenheit], ['legendaer', 'haeufig']);
  assert.equal(eins.verbesserungen.length, 4);
  assert.ok(eins.maxLeben > 100 && eins.leben === eins.maxLeben, 'volle Leben mit Panzerung');
  assert.deepEqual([0, 1].map((p) => welchesSet(ausruestungVon(s.z, p))), [4, 1]);
});

test('Tool, Seltenheit und Erweiterungen einzeln wählen, für beide übernehmen', () => {
  const { z, waehle, druecke, seite, punkte } = spiel(), a = () => einstellung().spieler[0];
  waehle('Entwickler'); waehle('Spieler 1');
  assert.equal(seite(), 'ausruestung');
  const links = (p) => p.y === 92 && p.x === 64, stufe = (p) => p.y === 92 && p.x === 194;
  waehle(links); const erstes = a().slots.schulterL.sorte;
  waehle(links, R1); assert.notEqual(a().slots.schulterL.sorte, erstes);
  waehle(links, L1); assert.equal(a().slots.schulterL.sorte, erstes);
  waehle(stufe, L1); assert.equal(a().slots.schulterL.seltenheit, 'legendaer');
  assert.equal(punkte().filter((p) => p.art === 'platz').length, 8);
  const platz = (p) => p.art === 'platz' && p.y === 60;
  waehle(platz);
  assert.equal(seite(), 'erweiterung');
  druecke(R1); druecke(A);
  assert.equal(seite(), 'ausruestung');
  assert.equal(a().slots.standardwaffe.erweiterungen.length, 1);
  assert.equal(a().slots.standardwaffe.erweiterungen[0].seltenheit, 'selten');
  waehle((p) => p.art === 'karte');
  assert.equal(a().karten.length, 1);
  waehle('Für beide übernehmen');
  assert.deepEqual(einstellung().spieler[1], a());
  waehle(platz); waehle('Platz leeren');
  assert.equal(a().slots.standardwaffe.erweiterungen.length, 0);
  druecke(B); assert.equal(seite(), 'entwickler');
  assert.equal(z.phase, 'start');
});

test('Ein zweiter Sniper steht nicht zur Wahl und fällt beim Prüfen weg', () => {
  const { waehle, punkte } = spiel();
  waehle('Entwickler'); waehle('Spieler 1');
  const platz = (n) => (p) => p.art === 'platz' && p.y === 60 && p.x === 296 + n * 24, sniper = (p) => p.e?.sorte === 'sniper';
  waehle(platz(0)); waehle(sniper);
  assert.equal(einstellung().spieler[0].slots.standardwaffe.erweiterungen[0].sorte, 'sniper');
  waehle(platz(1)); assert.ok(!punkte().some(sniper));
  waehle('Platz leeren'); waehle(platz(0)); assert.ok(punkte().some(sniper), 'der eigene Platz darf ihn behalten');
  const zwei = leereAusruestung();
  zwei.slots.standardwaffe.erweiterungen = [{ sorte: 'sniper', seltenheit: 'selten' }, { sorte: 'frost', seltenheit: 'selten' }, { sorte: 'sniper', seltenheit: 'legendaer' }];
  assert.deepEqual(pruefeAusruestung(zwei).slots.standardwaffe.erweiterungen.map((e) => e.sorte), ['sniper', 'frost']);
});

test('Im Pausemenü gilt alles sofort, online gibt es den Punkt nicht', () => {
  const { z, schritt, druecke, seite, waehle } = spiel();
  waehle('Spielen'); druecke(START); schritt(LEER, 40);
  setzeOrt(BASIS, 'level2');
  druecke(START); waehle('Entwickler');
  assert.equal(z.entwickler, null);
  waehle('Unverwundbar');
  assert.ok(z.entwickler.hilfen.unverwundbar && !z.run.gilt);
  waehle('Spieler 1'); waehle((p) => p.y === 92 && p.x === 64);
  assert.ok(z.spieler[0].slots.schulterL);
  druecke(B);
  z.spieler[0].tot = true; z.spieler[0].leben = 0;
  waehle('Springen'); schritt(LEER, 2);
  assert.deepEqual([seite(), z.run.nummer, z.spieler[0].tot, z.spieler[0].leben], [null, 2, false, 100]);
  z.online = {};
  assert.ok(!SEITEN.pause.punkte(z).some((p) => p.text === 'Entwickler'));
});

test('Testhilfen: unverwundbar, ein Treffer, kein Cooldown', () => {
  const { z, schritt } = imEntwicklerrun(), s = z.spieler[0];
  schritt(LEER, 200);
  s.schonBis = 0;
  const gegner = () => neuerGegner(z, { art: 'puppe', x: 0, y: 0, radius: 5, leben: 500 });
  const g = gegner();
  verletze(z, g, 1, s.id); assert.equal(g.leben, 499);
  z.entwickler.hilfen = { unverwundbar: true, einTreffer: true, ohneCooldown: true };
  assert.equal(verletze(z, s, 50), false);
  verletze(z, g, 1, s.id); assert.ok(g.tot);
  setzeAusruestung(z, 0, setVon(1));
  s.slots.schulterL.bereitAb = z.schritt + 500;
  schritt();
  assert.ok(s.slots.schulterL.bereitAb <= z.schritt);
});

test('Neuer Run beginnt im Entwicklerrun wieder genauso', () => {
  const { z, schritt, druecke, waehle } = imEntwicklerrun(BASIS, 'level2');
  schritt(LEER, 40);
  druecke(START); waehle('Neuer Run'); waehle('Ja'); schritt(LEER, 2);
  assert.deepEqual([z.run.nummer, z.run.gilt, z.entwickler.vonVorn], [2, false, true]);
});

test('Kaputte oder veraltete Einstellungen stören nicht', () => {
  for (const alt of ['quatsch', { ort: { biom: 'weg' }, spieler: [{ slots: { schulterL: { sorte: 'weg' }, ruecken: { sorte: 'panzerung', erweiterungen: [{ sorte: 'weg' }, null] } }, karten: ['weg'] }] }]) {
    schreibe('entwickler', alt);
    const e = einstellung();
    assert.deepEqual(e.ort, { biom: BASIS, start: 'level1' });
    assert.equal(e.spieler[0].slots.schulterL, null);
    assert.deepEqual(e.spieler[0], pruefeAusruestung(e.spieler[0]));
  }
  vergiss();
});
