import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/level/index.js';
import '../src/funde/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { melde, system } from '../src/kern/systeme.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { imWeg } from '../src/kern/kollision.js';
import { gegenstand, neuerGegenstand } from '../src/kern/gegenstaende.js';
import { HEILT, PRO_LEVEL, VOM_GEGNER, legeHeilung } from '../src/funde/heilung.js';
import { REICHWEITE, inReichweite } from '../src/funde/aufheben.js';

gegenstand('kanone', { name: 'Kanone', art: 'standardwaffe', keywords: ['projektil'] });
gegenstand('werfer', { name: 'Werfer', art: 'schulter', keywords: ['projektil'] });
gegenstand('platte', { name: 'Platte', art: 'ruecken', keywords: ['dauer'] });
gegenstand('doppel', { name: 'Doppel', art: 'erweiterung', keywords: ['projektil'] });
gegenstand('knall', { name: 'Knall', art: 'erweiterung', keywords: ['explosion'] });

const NIMM = { ...LEER, aufheben: true };

// Statt des Umbau-Menüs aus "anzeige"
let gemeldet = [];
system({ name: 'umbautest', bei: { umbauen(z, daten) { gemeldet.push(daten); } } });

function spiel() {
  gemeldet = [];
  const z = neuesSpiel(3);
  setzeWelt(z, leererRaum());
  spielSchritt(z, [LEER, LEER]);
  const [s, t] = z.spieler;
  s.slots.standardwaffe = neuerGegenstand(z, 'kanone');
  t.x = t.altX = s.x + 400;
  const neu = (sorte, stufe) => neuerGegenstand(z, sorte, stufe);
  const lege = (g, x = s.x, y = s.y) => { melde(z, 'legeFund', { gegenstand: g, x, y }); return g; };
  const druecke = (e, f = LEER) => { spielSchritt(z, [e, f]); spielSchritt(z, [LEER, LEER]); };
  return { z, s, t, neu, lege, druecke };
}

test('Aufheben: der Fund verschwindet vom Boden und geht mit seiner Stelle an das Umbau-Menü', () => {
  const { z, s, t, neu, lege, druecke } = spiel(), g = lege(neu('knall'), s.x + 30, s.y);
  const { x, y } = z.funde[0];
  druecke(LEER, NIMM);
  assert.equal(z.funde.length, 1, 'Spieler 2 steht zu weit weg');
  t.x = s.x + 60; t.y = s.y;
  druecke(NIMM, NIMM);                 // beide im selben Schritt: nur einer bekommt ihn
  assert.equal(z.funde.length, 0);
  assert.deepEqual(gemeldet, [{ spieler: s, gegenstand: g, x, y }]);
});

test('Ausgebaute Tools liegen samt Erweiterungen beim Spieler am Boden', () => {
  const { z, s, neu } = spiel(), alt = neu('platte');
  alt.erweiterungen.push(neu('doppel'));
  s.slots.ruecken = alt;
  melde(z, 'ausbauen', { spieler: s, slot: 'ruecken' });
  assert.deepEqual(z.funde.map((f) => [f.gegenstand, f.x, f.y]), [[alt, s.x, s.y]]);
});

test('Nur in Reichweite, der nächste zuerst, tote Spieler heben nichts auf', () => {
  const { z, s, neu, lege, druecke } = spiel();
  lege(neu('platte'), s.x + REICHWEITE + 5, s.y);
  druecke(NIMM);
  assert.equal(z.funde.length, 1);
  assert.equal(gemeldet.length, 0);
  lege(neu('platte', 'selten'), s.x + 30, s.y);
  assert.equal(inReichweite(z, s).gegenstand.seltenheit, 'selten');
  s.tot = true;
  assert.equal(inReichweite(z, s), null);
});

test('Viele Funde an einer Stelle liegen nebeneinander und nie in der Wand', () => {
  const { z, neu, lege } = spiel();
  for (let i = 0; i < 12; i++) lege(neu('werfer'), 60, 60);
  for (const f of z.funde) {
    assert.ok(!imWeg(z, f.x, f.y, f.radius - 0.1));
    for (const g of z.funde) if (f !== g) assert.ok((f.x - g.x) ** 2 + (f.y - g.y) ** 2 >= 59 ** 2);
  }
});

test('Heilung: 25 Leben, nie über das Maximum, bei vollen Leben bleibt sie liegen', () => {
  const { z, s } = spiel(), schritt = () => spielSchritt(z, [LEER, LEER]);
  legeHeilung(z, s.x, s.y); schritt();
  assert.equal(z.heilungen.length, 1);
  s.leben = 40; schritt();
  assert.equal(s.leben, 40 + HEILT);
  assert.equal(z.heilungen.length, 0);
  s.leben = 90; legeHeilung(z, s.x, s.y); schritt();
  assert.equal(s.leben, 100);
});

test('Etwa jeder 18. Gegner lässt Heilung fallen, Spieler nie', () => {
  const { z, t } = spiel();
  for (let i = 0; i < 3600; i++) verletze(z, neuerGegner(z, { art: 'x', x: 300, y: 300, radius: 20, leben: 1 }), 1);
  assert.ok(Math.abs(z.heilungen.length - 3600 * VOM_GEGNER) < 60, `${z.heilungen.length}`);
  const vorher = z.heilungen.length;
  t.schonBis = 0; verletze(z, t, 999);
  assert.equal(z.heilungen.length, vorher);
});

test('Jedes Level: drei Heilungen in verschiedenen Räumen, frei zugänglich, nicht im Startraum', () => {
  for (let n = 1; n <= 12; n++) {
    const z = neuesSpiel(n);
    assert.equal(z.heilungen.length, PRO_LEVEL);
    const raum = (p) => z.welt.raeume.findIndex((r) => p.x >= r.x && p.x <= r.x + r.b && p.y >= r.y && p.y <= r.y + r.h);
    const wo = z.heilungen.map(raum);
    assert.ok(!wo.includes(-1) && !wo.includes(raum(z.welt.startplaetze[0])));
    assert.equal(new Set(wo).size, PRO_LEVEL);
    for (const h of z.heilungen) assert.ok(!imWeg(z, h.x, h.y, 25));
  }
});

test('Der Spielstand bleibt reines JSON', () => {
  const { z, neu, lege, druecke } = spiel();
  lege(neu('werfer'));
  assert.deepEqual(JSON.parse(JSON.stringify(z)), z);
});
