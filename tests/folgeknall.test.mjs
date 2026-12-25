import test from 'node:test';
import assert from 'node:assert/strict';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { schiesse } from '../src/kern/geschosse.js';
import { neueId, neuerGegner, verletze } from '../src/kern/schaden.js';
import { findbareSorten, gegenstand, neuerGegenstand, werteVon } from '../src/kern/gegenstaende.js';
import { ladestand, stimmeAb, verbraucheLadung } from '../src/kern/ladungen.js';
import { imWeg } from '../src/kern/kollision.js';
import { LEER } from '../src/kern/eingabe/format.js';

const nah = (a, b, wie = 1e-6) => assert.ok(Math.abs(a - b) < wie, `${a} statt ${b}`);
const warte = (z, n) => { for (let i = 0; i < n; i++) spielSchritt(z, [LEER, null]); };
function spiel(orte, waende = []) {
  const z = neuesSpiel(1), welt = leererRaum(), { x, y } = welt.start;
  welt.waende.push(...waende.map((w) => ({ ...w, x: x + w.x, y: y + w.y })));
  setzeWelt(z, welt);
  warte(z, 1);
  return { z, x, y, ziele: orte.map(([dx, dy, mehr]) => neuerGegner(z, { art: 'x', x: x + dx, y: y + dy, radius: 20, leben: 10000, friert: true, ...mehr })) };
}
const schuss = ({ z, x, y }, mehr) => schiesse(z, { x, y, richtung: { x: 1, y: 0 }, team: 'spieler', schaden: 0, tempo: 900, ...mehr });
const verloren = ({ ziele }) => ziele.map((g) => 10000 - g.leben);
const knall = (mehr) => ({ explosion: { radius: 100, schaden: 40, ...mehr } });

test('Gedränge: jeder weitere Getroffene macht die Explosion für alle stärker', () => {
  for (const [orte, soll] of [[[[100, 0]], 40], [[[100, 0], [100, 60]], 46], [[[100, 0], [100, 60], [100, -60]], 52]]) {
    const s = spiel(orte);
    schuss(s, knall({ gedraenge: 0.15 }));
    warte(s.z, 15);
    for (const v of verloren(s)) nah(v, soll);
  }
});

test('Gedränge zählt bei einem Strahl alle, die er trifft', () => {
  const s = spiel([[100, 0], [200, 0], [300, 0]]);
  schuss(s, { schaden: 10, strahl: 8, gedraenge: 0.15 });
  warte(s.z, 1);
  for (const v of verloren(s)) nah(v, 13);
});

test('Nachbeben kommen nach 30 und 60 Schritten mit eigener Stärke', () => {
  const s = spiel([[100, 0]]);
  schuss(s, knall({ beben: [0.4, 0.5] }));
  while (!s.z.folgeknalle.length) warte(s.z, 1);
  nah(verloren(s)[0], 40);
  warte(s.z, 29); nah(verloren(s)[0], 40);
  warte(s.z, 1); nah(verloren(s)[0], 56);
  warte(s.z, 30); nah(verloren(s)[0], 76);
  assert.equal(s.z.folgeknalle.length, 0);
});

test('Zweite Explosion zur gleichen Zeit, zusammen ein Treffer im Fächer, auch beim Nachbeben', () => {
  const s = spiel([[100, 0]]), gruppe = neueId(s.z), mehr = knall({ dazu: { radius: 90, schaden: 10 }, beben: [0.5] });
  schuss(s, mehr);
  warte(s.z, 45);
  nah(verloren(s)[0], 75);
  const f = spiel([[100, 0]]);
  for (let i = 0; i < 3; i++) schuss(f, { ...mehr, gruppe });
  warte(f.z, 45);
  nah(verloren(f)[0], 75 * 1.5);
  warte(f.z, 1);
  assert.deepEqual(f.z.treffgruppen, []);
});

test('Direkter Treffer und Explosion zählen im Fächer getrennt', () => {
  const s = spiel([[100, 0]]), gruppe = neueId(s.z);
  for (let i = 0; i < 2; i++) schuss(s, { schaden: 10, gruppe, ...knall({ schaden: 4 }) });
  warte(s.z, 15);
  nah(verloren(s)[0], 14 * 1.25);
});

test('Kleine Bomben landen gleichmäßig rundum und beben nach, werfen aber keine neuen', () => {
  const s = spiel([[100, 0], [100, 130, {}]]);
  schuss(s, knall({ bomben: { anzahl: 4, anteil: 0.25 }, beben: [0.4] }));
  warte(s.z, 7);
  const b = s.z.geschosse;
  assert.equal(b.length, 4);
  nah(b.reduce((n, o) => n + o.richtung.x, 0), 0); nah(b.reduce((n, o) => n + o.richtung.y, 0), 0);
  assert.ok(b.every((o) => o.explosion.radius === 50 && !o.explosion.bomben));
  warte(s.z, 80);
  nah(verloren(s)[1], 10 * 1.4);                      // nur die Bombe, die bei ihm landet, und ihr Nachbeben
  assert.equal(s.z.geschosse.length + s.z.folgeknalle.length, 0);
});

test('Sog: 40 % des Wegs, zähe halb so weit, Bosse nicht, Wände halten auf', () => {
  const s = spiel([[100, 0], [180, 0], [150, 60, { staerke: 'zaeh' }], [150, -60, { friert: false }]]);
  const vorher = s.ziele.map((g) => ({ x: g.x, y: g.y }));
  schuss(s, knall({ zieht: 0.4 }));
  warte(s.z, 1);
  while (!s.ziele[1].gezogen) warte(s.z, 1);
  const mitte = s.z.knalle[0];
  warte(s.z, 20);
  const soll = [0.4, 0.4, 0.2, 0];
  s.ziele.forEach((g, i) => { nah(g.x, vorher[i].x + (mitte.x - vorher[i].x) * soll[i]); nah(g.y, vorher[i].y + (mitte.y - vorher[i].y) * soll[i]); assert.ok(!g.gezogen); });
  const w = spiel([[100, 0], [100, 70]], [{ x: 40, y: 34, b: 30, h: 12 }]);
  schuss(w, knall({ zieht: 1 }));
  warte(w.z, 40);
  assert.ok(w.ziele[1].y < w.y + 69 && !imWeg(w.z, w.ziele[1].x, w.ziele[1].y, 19.9));
});

test('Schutz: Spieler bekommen weniger Schaden', () => {
  const { z } = spiel([]);
  spielSchritt(z, [{ ...LEER, start: true }, null]);
  const s = z.spieler[0] ?? (() => { throw new Error('kein Spieler'); })();
  s.schutz = 0.25; s.schonBis = 0;
  const vorher = s.leben;
  verletze(z, s, 20);
  nah(vorher - s.leben, 15);
});

gegenstand('probetool', { name: 'P', art: 'schulter', keywords: ['cooldown'], werte: { ladungen: 0, liste: [] }, teile: () => [] });
gegenstand('probeladung', { name: 'L', art: 'erweiterung', keywords: ['cooldown'], nurZuZweit: true, dazu: { ladungen: [1, 2, 3, 4], liste: [0.4, 0.5, 0.6, 0.7] }, teile: () => [] });

test('Ladungen laden nacheinander auf, ohne Ladung ist alles wie vorher', () => {
  const z = { schritt: 100, naechsteId: 1, spieler: [1] }, g = neuerGegenstand(z, 'probetool');
  assert.deepEqual(ladestand(z, g), { bereit: 1, alle: 1, anteil: 1 });
  verbraucheLadung(z, g, 60);
  assert.equal(g.bereitAb, 160);
  g.erweiterungen.push(neuerGegenstand(z, 'probeladung', 'selten'), neuerGegenstand(z, 'probeladung'));
  assert.deepEqual(werteVon(g).liste, [0.5, 0.4]);
  z.schritt = 200;
  verbraucheLadung(z, g, 60); verbraucheLadung(z, g, 60); verbraucheLadung(z, g, 60);
  assert.equal(ladestand(z, g).bereit, 1);
  assert.ok(g.bereitAb <= z.schritt);
  verbraucheLadung(z, g, 60);
  assert.equal(g.bereitAb, 260);
  z.schritt = 290;
  assert.deepEqual(ladestand(z, g), { bereit: 1, alle: 4, anteil: 0.5 });
  g.erweiterungen = [];
  stimmeAb(z, g);
  assert.equal(g.bereitAb, 350);
  assert.ok(!findbareSorten(z, 'erweiterung').includes('probeladung'));
  assert.ok(findbareSorten({ spieler: [1, 2] }, 'erweiterung').includes('probeladung'));
});
