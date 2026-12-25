import test from 'node:test';
import assert from 'node:assert/strict';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { schiesse } from '../src/kern/geschosse.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { durch, ln, neueHerkunft, teileAuf, verstaerkt } from '../src/kern/herkunft.js';
import { LEER } from '../src/kern/eingabe/format.js';

const nah = (a, b, wie = 1e-6) => assert.ok(Math.abs(a - b) < wie, `${a} statt ${b}`);
const gleich = (ist, soll) => {
  assert.deepEqual(Object.keys(ist).sort(), Object.keys(soll).sort());
  for (const k of Object.keys(soll)) nah(ist[k], soll[k]);
};
const warte = (z, n) => { for (let i = 0; i < n; i++) spielSchritt(z, [LEER, null]); };
const H = neueHerkunft('probe');

function spiel(orte, leben = 10000) {
  const z = neuesSpiel(1), welt = leererRaum(), { x, y } = welt.start;
  setzeWelt(z, welt);
  warte(z, 1);
  return { z, x, y, s: z.spieler[0], ziele: orte.map(([dx, dy]) => neuerGegner(z, { art: 'x', x: x + dx, y: y + dy, radius: 20, leben, friert: true })) };
}
const schuss = ({ z, x, y, s }, mehr, team = 'spieler') => schiesse(z, { x, y, richtung: { x: 1, y: 0 }, team, von: s.id, schaden: 10, tempo: 900, woher: H, ...mehr });
// Schießt und prüft: Die Teile ergeben zusammen immer genau, was die Gegner verloren haben.
function zaehlt(orte, mehr, schritte = 60, leben) {
  const a = spiel(orte, leben);
  schuss(a, mehr);
  warte(a.z, schritte);
  const teile = a.s.statistik.probe;
  nah(Object.values(teile).reduce((p, q) => p + q, 0), a.s.bilanz.gemacht);
  return teile;
}

test('ln stimmt', () => { for (const x of [0.03, 0.3, 0.9, 1, 1.4, 7, 300]) nah(ln(x), Math.log(x), 1e-12); });

test('Verstärker teilen sich das Mehr nach ihrer Stärke, Abschwächer stehen im Minus', () => {
  gleich(teileAuf(verstaerkt(H, 'mehrSchaden', 1.4)), { grund: 1 / 1.4, mehrSchaden: 0.4 / 1.4 });
  gleich(teileAuf(verstaerkt(H, 'streuschuss', 0.9)), { grund: 1 / 0.9, streuschuss: 1 - 1 / 0.9 });
  gleich(teileAuf(verstaerkt(verstaerkt(H, 'a', 2), 'b', 2)), { grund: 0.25, a: 0.375, b: 0.375 });
  gleich(teileAuf(verstaerkt(H, { a: 0.5, b: -0.5 }, 1)), { grund: 1, a: 0.5, b: -0.5 });
  gleich(teileAuf(verstaerkt(verstaerkt(H, 'a', 2), 'b', 0.5)), { grund: 1, a: Math.LN2, b: -Math.LN2 });
});

test('Einen Treffer durch zwei Erweiterungen teilen sich beide', () => {
  gleich(teileAuf(durch(durch(verstaerkt(H, 'm', 2), 'a'), 'b')), { a: 0.25, b: 0.25, m: 0.5 });
  assert.equal(durch(null, 'a'), null);
  assert.equal(verstaerkt(null, 'a', 2), null);
});

test('Durchschlag und Strahl bekommen jeden weiteren Gegner', () => {
  const drei = [[100, 0], [200, 0], [300, 0]];
  gleich(zaehlt(drei, { durchschlag: 2 }), { grund: 10, durchschlag: 20 });
  gleich(zaehlt(drei, { strahl: 8 }), { grund: 10, strahl: 20 });
  gleich(zaehlt([[100, 0]], { strahl: 8, schaden: 7, woher: verstaerkt(H, 'strahl', 0.7) }), { grund: 10, strahl: -3 });
  gleich(zaehlt([[100, 0], [200, 26]], { strahl: 12, grundbreite: 5 }), { grund: 10, strahl: 5, groesse: 5 });
});

test('Splitter, Blitz und Feuer zählen für sich, das Plus daran beim Verstärker', () => {
  gleich(zaehlt([[100, 0], [160, 0]], { splitter: { anzahl: 1, anteil: 0.4 } }), { grund: 10, splitter: 4 });
  gleich(zaehlt([[100, 0], [160, 0]], { blitz: { anzahl: 1, anteil: 0.4 }, schaden: 14, woher: verstaerkt(H, 'mehrSchaden', 1.4) }), { grund: 10, kettenblitz: 4, mehrSchaden: 5.6 });
  gleich(zaehlt([[100, 0]], { brennen: { anteil: 0.6, dauer: 180 } }, 240), { grund: 10, brennen: 6 });
  gleich(zaehlt([[100, 0]], { brennen: { anteil: 1.2, dauer: 180, eingebaut: 0.6 } }, 240), { grund: 16, brennen: 6 });
});

test('Explosionen: Größe, Gedränge, Explosiv, Nachbeben und Streubombe', () => {
  const knall = (mehr) => ({ schaden: 0, explosion: { radius: 100, schaden: 40, ...mehr } });
  gleich(zaehlt([[100, 0], [100, 95]], knall({ grundradius: 60 })), { grund: 40, groesse: 40 });
  gleich(zaehlt([[100, 0], [100, 60]], knall({ gedraenge: 0.5 })), { grund: 80, gedraenge: 40 });
  gleich(zaehlt([[100, 0]], knall({ dazu: { radius: 80, schaden: 10, durch: 'explosiv' } })), { grund: 40, explosiv: 10 });
  gleich(zaehlt([[100, 0]], knall({ beben: [0.4] }), 90), { grund: 40, nachbeben: 16 });
  const mit = zaehlt([[100, 0], [170, 0]], knall({ bomben: { anzahl: 4, anteil: 0.25 } }), 90);
  nah(mit.grund, 80); assert.ok(mit.streubombe > 0);
});

test('Kernschmelze: die ersetzte Explosion gehört der Waffe, der Rest ihr, Langzeit und Nachladen', () => {
  const flaeche = (f, n) => zaehlt([[100, 0]], { schaden: 0, explosion: { radius: 100, schaden: 40, flaeche: f } }, n);
  gleich(flaeche({ dauer: 180, nachladen: 0 }, 260), { grund: 40, kernschmelze: 40 });
  const lang = flaeche({ dauer: 270, ohne: 180, nachladen: 0 }, 360);
  gleich(lang, { grund: 40, kernschmelze: 60, langzeit: 20 });
});

test('Es zählen nur wirklich verlorene Leben, und Gegner führen keine Statistik', () => {
  gleich(zaehlt([[100, 0]], { schaden: 50 }, 30, 20), { grund: 20 });
  const a = spiel([]), g = neuerGegner(a.z, { art: 'x', x: a.x + 500, y: a.y, radius: 20, leben: 50 });
  verletze(a.z, a.s, 10, g.id);
  verletze(a.z, g, 10, a.s.id);
  assert.deepEqual(a.s.statistik, {});
});

test('Mehr Schaden für alle Angriffe steht bei dem Gegenstand, der ihn gibt', () => {
  const a = spiel([[100, 0]]);
  Object.assign(a.s, { mehrSchaden: 0.5, mehrSchadenDurch: 'infuser' });
  schuss(a, { brennen: { anteil: 0.6, dauer: 180 } });
  warte(a.z, 240);
  gleich(a.s.statistik.probe, { grund: 10, brennen: 6, infuser: 8 });
});
