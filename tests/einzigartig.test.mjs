import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { schiesse } from '../src/kern/geschosse.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { zuendeAn } from '../src/kern/wirkungen.js';
import { system } from '../src/kern/systeme.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { TAKTE, verlaengereFlaechen } from '../src/kern/flaechen.js';
import { haltZeitAn, zeitSteht } from '../src/kern/zeitstopp.js';
import { ladeImStopp, ladeSchneller, verbraucheLadung } from '../src/kern/ladungen.js';
import {
  SELTENHEITEN, alleSorten, einzigartigeSorten, findbareSorten, freiePlaetze, gegenstand, neuerGegenstand, passtHinein, stecktSchon, werteVon,
} from '../src/kern/gegenstaende.js';

const teile = () => [], nah = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} statt ${b}`);
gegenstand('werfer', { name: 'W', art: 'schulter', keywords: ['cooldown', 'schaden'], werte: { schaden: 40 }, besser: { schaden: 'mehr' }, teile });
gegenstand('uhr', { name: 'U', art: 'schulter', keywords: ['cooldown'], einzigartig: true, werte: { schaden: 40 }, besser: { schaden: 'mehr' }, teile });
gegenstand('flinte', { name: 'F', art: 'standardwaffe', keywords: ['cooldown', 'schaden'], teile });
gegenstand('norm', { name: 'N', art: 'erweiterung', keywords: ['cooldown', 'schaden'], alleKeywords: true, nurFuer: ['schulter'], einzigartig: true, mehr: { schaden: 0.5 }, teile });

let zaehler = 0, ende = [];
system({ name: 'faehrt', imZeitstopp: true, schritt(z) { if (z.zeitstopp) z.spieler[0].y += 5; } });
system({ name: 'gefahr', reihenfolge: 50, schritt() { zaehler++; }, bei: { zeitLaeuft(z, d) { ende.push(d); } } });

function spiel(orte = []) {
  const z = neuesSpiel(1);
  setzeWelt(z, { ...leererRaum(), startplaetze: [{ x: 1000, y: 720 }, { x: 1000, y: 900 }] });
  spielSchritt(z, [LEER, null]);
  return { z, s: z.spieler[0], ziele: orte.map(([x, y]) => neuerGegner(z, { art: 'x', x: 1000 + x, y: 720 + y, radius: 20, leben: 10000, friert: true })) };
}
const warte = (z, n, e = LEER) => { for (let i = 0; i < n; i++) spielSchritt(z, [e, null]); };
const verloren = (g) => g.maxLeben - g.leben;
const knall = (z, mehr = {}) => schiesse(z, {
  x: 1200, y: 720, richtung: { x: 1, y: 0 }, team: 'spieler', tempo: 60, reichweite: 1, bogen: true, ueberAlle: true, von: z.spieler[0].id,
  explosion: { radius: 100, schaden: 60, flaeche: { dauer: 180, nachladen: 0 }, ...mehr },
});

test('Einzigartige gibt es nur in ihrer eigenen Stufe, und sie tauchen nirgends aus Versehen auf', () => {
  const { z } = spiel(), uhr = neuerGegenstand(z, 'uhr');
  assert.deepEqual([uhr.seltenheit, freiePlaetze(uhr), werteVon(uhr).schaden], ['einzigartig', 3, 40]);
  assert.throws(() => neuerGegenstand(z, 'uhr', 'selten'));
  assert.throws(() => neuerGegenstand(z, 'werfer', 'einzigartig'));
  assert.ok(!alleSorten().includes('uhr') && !findbareSorten(z, 'schulter').includes('uhr'));
  assert.deepEqual([einzigartigeSorten(), einzigartigeSorten('erweiterung')], [['uhr', 'norm'], ['norm']]);
  assert.deepEqual(Object.keys(SELTENHEITEN), ['haeufig', 'selten', 'meisterlich', 'legendaer']);
});

test('plaetze: 0 heißt keine Plätze, auch in der Stufe einzigartig', () => {
  gegenstand('kessel', { name: 'K', art: 'ruecken', keywords: [], plaetze: 0, einzigartig: true, teile });
  assert.equal(freiePlaetze(neuerGegenstand(spiel().z, 'kessel')), 0);
});

test('mehrSchaden: Alles von diesem Spieler trifft Gegner stärker, sonst ändert sich nichts', () => {
  const { z, s, ziele: [a, b, c] } = spiel([[300, 0], [300, 200], [300, 400]]);
  s.mehrSchaden = 0.5;
  verletze(z, a, 10, s.id);
  verletze(z, b, 10, 9999);
  zuendeAn(z, c, { schaden: 60, dauer: 61 }, s.id);
  warte(z, 62);
  assert.deepEqual([verloren(a), verloren(b)], [15, 10]);
  nah(verloren(c), 90);
  const vorher = s.leben;
  s.schonBis = 0;
  verletze(z, s, 10, s.id);
  assert.equal(vorher - s.leben, 10);
});

test('alleKeywords und nurFuer schränken ein, wo eine Erweiterung passt', () => {
  const passt = (sorte) => passtHinein({ sorte: 'norm' }, { sorte });
  assert.deepEqual([passt('werfer'), passt('uhr'), passt('flinte')], [true, false, false]);
});

test('einzeln als Liste gilt nur für diese Sorten', () => {
  gegenstand('notnagel', { name: 'N', art: 'erweiterung', keywords: ['cooldown'], einzeln: ['werfer'], teile });
  const e = { sorte: 'notnagel' }, voll = (sorte) => stecktSchon(e, { sorte, erweiterungen: [e] });
  assert.deepEqual([voll('werfer'), voll('uhr')], [true, false]);
});

test('Zeitstopp: Die Welt steht, der Spieler fährt, danach geht alles genau dort weiter', () => {
  const { z, s, ziele: [g] } = spiel([[300, 0]]);
  const fern = schiesse(z, { x: 1050, y: 500, richtung: { x: 1, y: 0 }, team: 'gegner', schaden: 5, tempo: 600, von: g.id });
  warte(z, 2);
  haltZeitAn(z, s, 30);
  const vorher = { schritt: z.schritt, x: fern.x, zaehler, fahrt: s.y };
  ende = [];
  schiesse(z, { x: 1200, y: 720, richtung: { x: 1, y: 0 }, team: 'spieler', schaden: 10, tempo: 900, von: s.id });
  warte(z, 29, { ...LEER, bewegen: { x: 0, y: 1 } });
  assert.ok(zeitSteht(z) && s.y > vorher.fahrt + 50);
  assert.deepEqual([z.schritt, fern.x, zaehler, verloren(g)], [vorher.schritt, vorher.x, vorher.zaehler, 0]);
  assert.deepEqual(JSON.parse(JSON.stringify(z.zeitstopp)), z.zeitstopp);
  warte(z, 1);
  assert.ok(!zeitSteht(z));
  assert.deepEqual(ende, [{ von: s.id, dauer: 30 }]);
  warte(z, 20);
  assert.equal(z.schritt, vorher.schritt + 20);
  assert.equal(verloren(g), 10);
});

test('Eine neue Map beendet den Zeitstopp', () => {
  const { z, s } = spiel();
  haltZeitAn(z, s, 100);
  warte(z, 3);
  setzeWelt(z, leererRaum());
  warte(z, 1);
  assert.ok(!zeitSteht(z) && !z.naechsteWelt);
});

test('Im Zeitstopp laden Tools weiter, gesperrte erst nach der Sperre', () => {
  const z = { schritt: 100, naechsteId: 1 }, g = neuerGegenstand(z, 'werfer');
  verbraucheLadung(z, g, 60);
  for (let i = 0; i < 20; i++) ladeImStopp(g);
  assert.deepEqual([g.bereitAb, g.vollAb, g.benutztAm], [140, 140, 80]);
  ladeSchneller(z, g, 15);
  assert.equal(g.bereitAb, 125);
  g.gesperrtBis = 130;
  ladeSchneller(z, g, 500);
  assert.deepEqual([g.bereitAb, g.vollAb], [130, 100]);
});

test('Fläche: in 3 Sekunden doppelt so viel Schaden wie die Explosion, länger entsprechend mehr', () => {
  for (const [dauer, mal] of [[180, 2], [270, 3]]) {
    const { z, ziele: [drin, draussen] } = spiel([[200, 0], [500, 0]]);
    knall(z, { flaeche: { dauer, nachladen: 0 } });
    warte(z, TAKTE);
    assert.equal(verloren(drin), 0);
    warte(z, dauer + 10);
    nah(verloren(drin), 60 * mal);
    assert.deepEqual([verloren(draussen), z.flaechen.length], [0, 0]);
  }
});

test('Überlappende Flächen zählen beide voll, auch aus derselben Gruppe', () => {
  const { z, ziele: [g] } = spiel([[200, 0]]);
  knall(z).gruppe = 77; knall(z).gruppe = 77;
  warte(z, 200);
  nah(verloren(g), 240);
});

test('Nachbeben: weitere Flächen nacheinander am selben Ort, mit ihrem Anteil', () => {
  const { z, ziele: [g] } = spiel([[200, 0]]);
  knall(z, { beben: [0.4, 0.5] });
  const schaden = [];
  for (let i = 0; i < 3; i++) { warte(z, i ? 180 : 185); schaden.push(verloren(g)); }
  nah(schaden[0], 120); nah(schaden[1], 168); nah(schaden[2], 228);
  warte(z, 200);
  nah(verloren(g), 228);
});

test('Implosion zieht einmal am Anfang, Nachladen verlängert höchstens auf das Doppelte', () => {
  const { z, ziele: [g] } = spiel([[260, 0]]);
  knall(z, { zieht: 0.5, flaeche: { dauer: 180, nachladen: 60 } });
  warte(z, 40);
  nah(g.x, 1000 + 260 - (1260 - z.flaechen[0].x) * 0.5);
  const { ab, bis } = z.flaechen[0];
  verlaengereFlaechen(z);
  assert.equal(z.flaechen[0].bis, bis + 60);
  for (let i = 0; i < 9; i++) verlaengereFlaechen(z);
  assert.equal(z.flaechen[0].bis, ab + 360);
});
