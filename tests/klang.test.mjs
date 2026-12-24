import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/waffen/index.js';
import '../src/gegner/index.js';
import '../src/level/index.js';
import '../src/anzeige/index.js';
import '../src/funde/index.js';
import '../src/ablauf/index.js';
import { system } from '../src/kern/systeme.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { oeffneBeitritt } from '../src/kern/lauf.js';
import { neuerGegenstand } from '../src/kern/gegenstaende.js';
import { alleArten } from '../src/kern/gegner/arten.js';
import { melde } from '../src/kern/systeme.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { bewegeKreis } from '../src/kern/kollision.js';
import { schiesse } from '../src/kern/geschosse.js';
import { explodiere } from '../src/kern/einrichtung.js';
import { neuerBeobachter, piept } from '../src/klang/beobachten.js';
import { mische, ortung } from '../src/klang/mischen.js';
import { RATE, lautheit, rechneKlang } from '../src/klang/rechnen.js';
import { setzeLautstaerke, setzeVibration, vibration } from '../src/kern/einstellungen.js';
import { TOENE, tonVon } from '../src/klang/toene.js';

const gehoert = [];
const b = neuerBeobachter((name, wie) => { assert.ok(tonVon(name), `"${name}" fehlt in toene.js`); gehoert.push({ name, ...wie }); });
system({ name: 'horcher', reihenfolge: 1000, bei: b.bei, schritt: b.schritt });

const eingabe = (mehr = {}) => ({ bewegen: { x: 0, y: 0 }, zielen: { x: 0, y: 0 }, ...mehr });
const spiel = () => { const z = neuesSpiel(3); laufe(z, 2); z.gegner = []; gehoert.length = 0; return z; };
const laufe = (z, n, e) => { for (let i = 0; i < n; i++) spielSchritt(z, [eingabe(e), null]); };
const namen = () => new Set(gehoert.map((g) => g.name));

test('Jedes Geräusch ist hörbar, übersteuert nicht und endet leise', () => {
  for (const [name, t] of Object.entries(TOENE)) {
    const k = rechneKlang(t);
    assert.ok(k.every((v) => Math.abs(v) <= 1), name);
    assert.ok(lautheit(k) > t.laut * 0.8 && lautheit(k) < t.laut * 1.1, `${name}: ${lautheit(k)}`);
    assert.ok(k.length < 2.2 * RATE, name);
    assert.ok(Math.abs(k.at(-1)) < 0.01, name);
  }
});

test('Jeder Schütze hat ein eigenes Schussgeräusch', () => {
  const schuetzen = alleArten().filter((a) => a.endsWith('schuetze'));
  assert.equal(schuetzen.length, 4);
  for (const a of schuetzen) assert.ok(TOENE[a], a);
});

test('Eine Gegnerart ohne eigenes Geräusch klingt wie der Einzelschütze', () => {
  const z = spiel(), [s] = z.spieler;
  const g = neuerGegner(z, { art: 'unbekannt', x: s.x, y: s.y, radius: 18, leben: 5 });
  schiesse(z, { x: s.x, y: s.y, richtung: { x: 1, y: 0 }, team: 'gegner', tempo: 100, von: g.id });
  laufe(z, 1);
  assert.ok(namen().has('einzelschuetze'));
});

test('Die Standardwaffe klingt pro Schuss einmal, auch direkt vor einer Wand', () => {
  const z = spiel(), [s] = z.spieler;
  z.einrichtung = [];
  for (let i = 0; i < 400; i++) bewegeKreis(z, s, 0, -4);      // Rohr nach oben, dicht an die Wand
  gehoert.length = 0;
  laufe(z, 60, { feuern: true });
  assert.ok(gehoert.some((g) => g.name === 'wand'));
  const n = gehoert.filter((g) => g.name === 'schuss').length;
  assert.ok(n >= 3 && n <= 4, `${n} Schüsse`);
});

test('Tools, Explosionen, Treffer und Tod', () => {
  const z = spiel(), [s] = z.spieler;
  melde(z, 'einbauen', { spieler: s, slot: 'schulterL', gegenstand: neuerGegenstand(z, 'schildgenerator') });
  melde(z, 'einbauen', { spieler: s, slot: 'schulterR', gegenstand: neuerGegenstand(z, 'raketenwerfer') });
  laufe(z, 1, { schulterL: true, schulterR: true });
  assert.ok(namen().has('einbau') && namen().has('schildAn') && namen().has('rakete'));
  verletze(z, s, 1000);
  assert.ok(namen().has('schildGetroffen') && namen().has('schildWeg') && namen().has('spielerZerstoert'));
  gehoert.length = 0;
  const g = neuerGegner(z, { art: 'springer', x: s.x + 90, y: s.y, radius: 18, leben: 5 });
  verletze(z, g, 5);
  for (const radius of [104, 130, 156]) explodiere(z, { x: s.x, y: s.y, radius, schaden: 0 });
  laufe(z, 3);
  for (const n of ['gegnerGetroffen', 'gegnerZerstoert', 'knallKlein', 'knallMittel', 'knallGross']) assert.equal(gehoert.filter((h) => h.name === n).length, 1, n);
});

test('Ablegen klingt nur einmal, ein Fund vom Gegner fällt hörbar', () => {
  const z = spiel(), [s] = z.spieler;
  melde(z, 'einbauen', { spieler: s, slot: 'schulterL', gegenstand: neuerGegenstand(z, 'sprint') });
  melde(z, 'ausbauen', { spieler: s, slot: 'schulterL' });
  laufe(z, 2);
  assert.ok(namen().has('ablegen') && !namen().has('fundFaellt'));
  melde(z, 'legeFund', { gegenstand: neuerGegenstand(z, 'sprint'), x: s.x, y: s.y });
  laufe(z, 2);
  assert.equal(gehoert.filter((g) => g.name === 'fundFaellt').length, 1);
});

test('Umbau-Menü: auf, Auswahl, umstecken, ausbauen, fertig, zu, und der liegen gelassene Fund fällt nicht noch einmal', () => {
  const z = spiel(), [s] = z.spieler, tippe = (e) => { laufe(z, 1, e); b.bild(z); laufe(z, 1); b.bild(z); };
  s.slots.standardwaffe.erweiterungen.push(neuerGegenstand(z, 'schnellfeuer'));
  melde(z, 'einbauen', { spieler: s, slot: 'schulterL', gegenstand: neuerGegenstand(z, 'sprint') });
  b.bild(z);
  melde(z, 'umbauen', { spieler: s, gegenstand: neuerGegenstand(z, 'raketenwerfer'), x: s.x, y: s.y });
  b.bild(z);
  assert.ok(z.pause && namen().has('menueAuf'));
  tippe({ bewegen: { x: 0, y: 1 } });
  tippe({ schulterL: true });
  melde(z, 'ausbauen', { spieler: s, slot: 'standardwaffe', platz: 0 });
  tippe({ fertig: true });
  laufe(z, 3);
  b.bild(z);
  assert.equal(z.umbau, null);
  for (const n of ['menueWahl', 'umstecken', 'ausbau', 'menueZu']) assert.ok(namen().has(n), n);
  assert.equal(z.funde.filter((f) => f.gegenstand.sorte === 'raketenwerfer').length, 1);
  assert.ok(!namen().has('fundFaellt'));
});

test('Türen, auftauchende Gegner, geschaffter Raum und Aufzug', () => {
  const z = spiel(), [s] = z.spieler, t = z.tuerraeume[0], r = z.welt.raeume.find((a) => a.id === t.raum);
  z.einrichtung = [];
  Object.assign(s, { x: r.x + r.b / 2, y: r.y + r.h / 2 });
  for (let i = 0; i < 3000 && t.zustand !== 'frei'; i++) { s.schonBis = z.schritt + 9; laufe(z, 1); for (const g of [...z.gegner]) verletze(z, g, 999, s.id); }
  assert.equal(t.zustand, 'frei');
  for (const n of ['tuerZu', 'tuerAuf', 'raumGeschafft']) assert.ok(namen().has(n), n);
  assert.ok(['teleport', 'luke', 'landung'].some((n) => namen().has(n)));
  z.level.abfahrt = z.schritt;
  laufe(z, 1);
  assert.ok(namen().has('aufzug'));
});

test('Ein neues Level ist still, und der Spielstand bleibt unberührt', () => {
  const z = neuesSpiel(5);
  gehoert.length = 0;
  spielSchritt(z, [eingabe(), null]);
  assert.deepEqual([...namen()].filter((n) => n !== 'schuss'), []);
  const vorher = JSON.stringify(z);
  b.schritt(z); b.bild(z);
  assert.equal(JSON.stringify(z), vorher);
});

test('Start und Niederlage', () => {
  const z = neuesSpiel(5, 'start');
  oeffneBeitritt(z); z.menue = { seite: 'beitritt', wahl: 0 };
  b.bild(z);
  gehoert.length = 0;
  spielSchritt(z, [eingabe(), null]);
  spielSchritt(z, [eingabe({ start: true }), null]);
  b.bild(z);
  z.phase = 'verloren';
  b.bild(z);
  assert.deepEqual(gehoert.map((g) => g.name), ['dabei', 'runBeginnt', 'runVerloren']);
});

test('Menüs, Lautstärke und der Ausbruch aus den Zellen', () => {
  const z = neuesSpiel(5, 'start'), wahl = (seite, nr) => { z.menue = { seite, wahl: nr }; b.bild(z); };
  setzeLautstaerke(8);
  b.bild(z); wahl('haupt', 0);
  gehoert.length = 0;
  wahl('haupt', 1); wahl('einstellungen', 0); wahl('einstellungen', 0);
  setzeLautstaerke(7); b.bild(z);
  setzeVibration(!vibration()); b.bild(z);
  setzeVibration(true); setzeLautstaerke(10); b.bild(z);
  assert.deepEqual(gehoert.map((g) => g.name), ['menueWahl', 'menueFertig', 'testton', 'menueFertig', 'testton', 'menueFertig']);
  gehoert.length = 0;
  oeffneBeitritt(z);
  spielSchritt(z, [eingabe(), null]);
  const [spieler] = z.spieler;
  melde(z, 'gitterStoss', { spieler }); melde(z, 'gitterBruch', { spieler });
  z.phase = 'gewonnen'; b.bild(z);
  assert.deepEqual(gehoert.map((g) => g.name), ['dabei', 'gitterStoss', 'gitterBruch', 'runGewonnen']);
});

test('Das Piepen wird schneller', () => {
  const wann = [];
  for (let rest = 42; rest >= 0; rest--) if (piept(rest)) wann.push(rest);
  assert.deepEqual(wann, [34, 24, 20, 14, 8, 2]);
});

test('Links, rechts und außerhalb des Bildschirms', () => {
  const k = { x: 1000, y: 1000 };
  assert.ok(ortung(k, 500, 1000).seite < 0 && ortung(k, 1500, 1000).seite > 0);
  assert.equal(ortung(k, 1000, 1000).laut, 1);
  assert.ok(ortung(k, 1840, 1000).laut < 1 && ortung(k, 1840, 1000).laut > 0);
  assert.equal(ortung(k, 2100, 1000).laut, 0);
  assert.equal(ortung(k).seite, 0);
});

test('Gleiches klingt nur einmal, verschiedene Spieler beide, höchstens 12 zugleich', () => {
  const k = { x: 0, y: 0 };
  assert.equal(mische(k, [{ name: 'tuerZu', x: 0, y: 0 }, { name: 'tuerZu', x: 700, y: 0 }]).length, 1);
  assert.equal(mische(k, [{ name: 'schuss', x: 0, y: 0, wer: 1 }, { name: 'schuss', x: 0, y: 0, wer: 2 }]).length, 2);
  assert.equal(mische(k, Array.from({ length: 40 }, (_, wer) => ({ name: 'schuss', x: 0, y: 0, wer }))).length, 12);
});
