import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { schiesse } from '../src/kern/geschosse.js';
import { gibSchild, neueId, neuerGegner, verletze } from '../src/kern/schaden.js';
import { zuendeAn } from '../src/kern/wirkungen.js';
import { haltAn, weiter } from '../src/kern/lauf.js';
import { system } from '../src/kern/systeme.js';
import { eckwand } from '../src/kern/formen.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { leseController } from '../src/kern/eingabe/controller.js';
import {
  SELTENHEITEN, freiePlaetze, gegenstand, neuerGegenstand, passtHinein, passtInSlot, stecktSchon, werteVon,
} from '../src/kern/gegenstaende.js';

let pausen = 0;
system({ name: 'pausentest', pause() { pausen++; } });

function spiel(mehr = {}) {
  const z = neuesSpiel(1);
  setzeWelt(z, { ...leererRaum(), startplaetze: [{ x: 1000, y: 720 }, { x: 1000, y: 900 }], ...mehr });
  spielSchritt(z, [LEER, LEER]);
  return z;
}
const warte = (z, n, e = LEER) => { for (let i = 0; i < n; i++) spielSchritt(z, [e, LEER]); };
const gegner = (z, x, y = 720, leben = 100) => neuerGegner(z, { art: 'x', x, y, radius: 20, leben });
const schuss = (z, extra) => schiesse(z, { x: 1050, y: 720, richtung: { x: 1, y: 0 }, team: 'spieler', schaden: 10, tempo: 600, von: z.spieler[0].id, ...extra });
const KNALL = { radius: 100, schaden: 40 };

gegenstand('werfer', { name: 'Werfer', art: 'schulter', keywords: ['projektil', 'explosion', 'cooldown'], werte: { schaden: 40, pause: 100, geschosse: 1, prall: 0 }, besser: { schaden: 'mehr', pause: 'weniger' } });
gegenstand('platte', { name: 'Platte', art: 'ruecken', keywords: ['dauer'], werte: { leben: 50 } });
gegenstand('doppel', { name: 'Doppel', art: 'erweiterung', keywords: ['projektil'], dazu: { geschosse: 1 } });
gegenstand('prall', { name: 'Prall', art: 'erweiterung', keywords: ['projektil'], dazu: { prall: [1, 1, 2, 3] } });
gegenstand('schnell', { name: 'Schnell', art: 'erweiterung', keywords: ['cooldown'], mehr: { pause: -0.2, schaden: 0.2 } });
gegenstand('bremse', { name: 'Bremse', art: 'erweiterung', keywords: ['projektil'], einzeln: true, mal: { pause: 0.5, geschosse: 2 } });

test('Seltenheit: 2 bis 5 Plätze, 25 % besser pro Stufe', () => {
  const z = spiel();
  assert.deepEqual(Object.values(SELTENHEITEN).map((s) => [s.slots, s.faktor]), [[2, 1], [3, 1.25], [4, 1.5], [5, 1.75]]);
  const w = werteVon(neuerGegenstand(z, 'werfer', 'selten'));
  assert.deepEqual(w, { schaden: 50, pause: 80, geschosse: 1, prall: 0 });
});

test('Erweiterungen addieren sich, seltene wirken stärker, kein Wert wird 0', () => {
  const z = spiel(), g = neuerGegenstand(z, 'werfer');
  g.erweiterungen.push(neuerGegenstand(z, 'doppel'), neuerGegenstand(z, 'doppel'));
  assert.deepEqual([werteVon(g).geschosse, freiePlaetze(g)], [3, 0]);
  g.erweiterungen = [neuerGegenstand(z, 'schnell'), neuerGegenstand(z, 'schnell', 'meisterlich'), neuerGegenstand(z, 'prall', 'legendaer')];
  const w = werteVon(g);
  assert.ok(Math.abs(w.pause - 50) < 1e-9 && Math.abs(w.schaden - 60) < 1e-9);
  assert.equal(w.prall, 3);
  g.erweiterungen = Array.from({ length: 9 }, () => neuerGegenstand(z, 'schnell'));
  assert.equal(werteVon(g).pause, 10);
  assert.deepEqual(JSON.parse(JSON.stringify(g)), g);
});

test('Ein Faktor mit mal zählt ganz am Ende, und einzeln passt nur einmal hinein', () => {
  const z = spiel(), g = neuerGegenstand(z, 'werfer'), bremse = neuerGegenstand(z, 'bremse', 'legendaer');
  assert.equal(stecktSchon(bremse, g), false);
  g.erweiterungen = [neuerGegenstand(z, 'schnell'), bremse, neuerGegenstand(z, 'doppel')];
  const w = werteVon(g);
  assert.ok(Math.abs(w.pause - 40) < 1e-9 && Math.abs(w.geschosse - 4) < 1e-9, 'erst alles andere, dann der Faktor');
  const neue = neuerGegenstand(z, 'bremse');
  assert.deepEqual([stecktSchon(neue, g), stecktSchon(neue, g, 0), stecktSchon(neue, g, 1)], [true, true, false]);
  assert.equal(stecktSchon(neuerGegenstand(z, 'doppel'), g), false);
});

test('Was wo hineinpasst, richtet sich nach Art und Keywords', () => {
  const z = spiel(), werfer = neuerGegenstand(z, 'werfer'), platte = neuerGegenstand(z, 'platte'), doppel = neuerGegenstand(z, 'doppel');
  assert.deepEqual(['standardwaffe', 'schulterL', 'schulterR', 'ruecken'].map((s) => passtInSlot(werfer, s)), [false, true, true, false]);
  assert.deepEqual([passtHinein(doppel, werfer), passtHinein(doppel, platte), passtHinein(doppel, doppel), passtHinein(werfer, werfer)], [true, false, false, false]);
  assert.deepEqual(z.spieler[0].slots, { standardwaffe: null, schulterL: null, schulterR: null, ruecken: null });
  assert.throws(() => neuerGegenstand(z, 'gibtsnicht'));
});

test('Rakete: explodiert am Gegner, verletzt Umstehende, aber keine Spieler', () => {
  const z = spiel(), a = gegner(z, 1300), b = gegner(z, 1300, 790), weit = gegner(z, 1300, 1000);
  z.spieler[1].x = 1250; z.spieler[1].y = 800;
  schuss(z, { explosion: KNALL });
  warte(z, 40);
  assert.deepEqual([a.leben, b.leben, weit.leben, z.spieler[1].leben, z.geschosse.length], [50, 60, 100, 100, 0]);
});

test('Rakete explodiert auch an der Wand, neben der jemand steht', () => {
  const z = spiel({ waende: [...leererRaum().waende, { x: 1400, y: 500, b: 40, h: 400 }] });
  const a = gegner(z, 1370, 790), dahinter = gegner(z, 1470, 720);
  schuss(z, { explosion: KNALL });
  warte(z, 60);
  assert.deepEqual([a.leben, dahinter.leben], [60, 100]);
});

test('Granate: über hohe Einrichtung, aber nicht über Gegner und Wände', () => {
  const kiste = { art: 'k', x: 1150, y: 720, b: 56, h: 56, hoch: true, haelt: 'leicht' };
  const wurf = { bogen: true, reichweite: 300, explosion: KNALL, schaden: 0 };
  const z = spiel({ einrichtung: [kiste] }), ziel = gegner(z, 1400);
  schuss(z, wurf);
  warte(z, 40);
  assert.deepEqual([ziel.leben, z.einrichtung.length], [60, 1]);
  const z2 = spiel(), vorn = gegner(z2, 1130), hinten = gegner(z2, 1350);
  schuss(z2, wurf);
  warte(z2, 40);
  assert.deepEqual([vorn.leben, hinten.leben], [60, 100]);
  const z3 = spiel({ waende: [...leererRaum().waende, { x: 1200, y: 500, b: 40, h: 400 }] }), geschuetzt = gegner(z3, 1290);
  schuss(z3, wurf);
  warte(z3, 40);
  assert.equal(geschuetzt.leben, 100);
  assert.throws(() => schuss(z, { bogen: true }));
});

test('Durchschlagen: jeder Gegner nur einmal, dann ist Schluss', () => {
  const z = spiel(), alle = [1150, 1250, 1350, 1450].map((x) => gegner(z, x));
  schuss(z, { durchschlag: 2 });
  warte(z, 60);
  assert.deepEqual(alle.map((g) => g.leben), [90, 90, 90, 100]);
});

test('Abprallen: gerade und schräge Wände spiegeln, die Zahl ist begrenzt', () => {
  const z = spiel({ waende: [...leererRaum().waende, { x: 1300, y: 500, b: 40, h: 400 }] });
  const g = schuss(z, { x: 1200, richtung: { x: 0.8, y: 0.6 }, abprallen: 1 });
  warte(z, 20);
  assert.ok(Math.abs(g.richtung.x + 0.8) < 1e-9 && Math.abs(g.richtung.y - 0.6) < 1e-9 && g.x < 1300);
  const s = spiel({ waende: [...leererRaum().waende, eckwand([{ x: 1300, y: 600 }, { x: 1500, y: 800 }, { x: 1300, y: 800 }])] });
  const h = schuss(s, { x: 1200, y: 720, abprallen: 1 }), k = schuss(s, { x: 1500, y: 700, richtung: { x: -1, y: 0 }, abprallen: 1 });
  warte(s, 14);
  assert.ok(Math.abs(h.richtung.x + 1) < 1e-9, 'senkrecht zurück');
  assert.ok(Math.abs(k.richtung.y + 1) < 1e-9, 'an der Schräge nach oben');
  const n = spiel({ waende: [...leererRaum().waende, { x: 1300, y: 500, b: 40, h: 400 }, { x: 1100, y: 500, b: 40, h: 400 }] });
  schuss(n, { x: 1200, abprallen: 3 });
  warte(n, 100);
  assert.equal(n.geschosse.length, 0);
});

test('Verfolgen: trifft einen Gegner, an dem ein normaler Schuss vorbeifliegt', () => {
  for (const [verfolgen, leben] of [[0, 100], [6, 90]]) {
    const z = spiel(), g = gegner(z, 1350, 800);
    const s = schuss(z, { verfolgen });
    warte(z, 60);
    assert.equal(g.leben, leben);
    assert.ok(Math.abs(s.richtung.x ** 2 + s.richtung.y ** 2 - 1) < 1e-9);
  }
});

test('Verfolgen: ein näherer Gegner am Rand zieht den Schuss nicht vom anvisierten weg', () => {
  const z = spiel(), vorn = gegner(z, 1550), nah = gegner(z, 1250, 820);
  schuss(z, { verfolgen: 2, tempo: 900 });
  warte(z, 60);
  assert.deepEqual([vorn.leben, nah.leben], [90, 100]);
});

test('Brennen: Schaden über Zeit, danach ist es vorbei', () => {
  const z = spiel(), g = gegner(z, 1150);
  schuss(z, { brennen: { schaden: 10, dauer: 120 } });
  warte(z, 300);
  assert.deepEqual([g.leben, g.brennt], [70, null]);
});

test('Brennen stapelt: Jeder Treffer zählt dazu und läuft einzeln ab', () => {
  const z = spiel(), g = gegner(z, 1150);
  zuendeAn(z, g, { schaden: 10, dauer: 120 }, 1);
  warte(z, 65);
  assert.equal(g.leben, 90);
  zuendeAn(z, g, { schaden: 10, dauer: 120 }, 1);
  warte(z, 57);                                         // der erste ist gerade abgelaufen, der zweite nicht
  assert.deepEqual([g.leben, g.brennt.stapel.length], [70, 1]);
  warte(z, 120);
  assert.deepEqual([g.leben, g.brennt], [60, null]);
});

test('Brennen: Mit quelle bleibt es ein einziger Stapel, neben anderem Feuer', () => {
  const z = spiel(), g = gegner(z, 1150);
  zuendeAn(z, g, { schaden: 10, dauer: 60 }, 1);
  for (let i = 0; i < 60; i++) { zuendeAn(z, g, { schaden: 10, dauer: 30, quelle: 'spur' }, 1); warte(z, 1); }
  assert.deepEqual([g.leben, g.brennt.stapel.length], [80, 1]);
});

test('Brennen: Ein direkter Treffer mit Explosion legt nur einen Stapel auf', () => {
  const z = spiel(), g = gegner(z, 1150);
  schuss(z, { schaden: 0, explosion: KNALL, brennen: { schaden: 5, dauer: 600 } });
  warte(z, 20);
  assert.equal(g.brennt.stapel.length, 1);
});

test('Brennen: Im Fächer legt der erste Treffer volles Feuer auf, jeder weitere 25 %, auch bei Explosionen', () => {
  for (const extra of [{}, { schaden: 0, explosion: KNALL }]) {
    const z = spiel(), g = gegner(z, 1150, 720, 1000), gruppe = neueId(z);
    for (let i = 0; i < 3; i++) schuss(z, { gruppe, brennen: { schaden: 20, dauer: 600 }, ...extra });
    warte(z, 20);
    assert.deepEqual(g.brennt.stapel.map((s) => s.schaden), [20, 5, 5]);
  }
});

test('Schild: fängt ab, bis er aufgebraucht ist, der Rest kommt durch', () => {
  const z = spiel(), s = z.spieler[0];
  gibSchild(z, s, { leben: 30, dauer: 600 });
  verletze(z, s, 20);
  assert.deepEqual([s.leben, s.schild.rest], [100, 10]);
  verletze(z, s, 20);
  assert.equal(s.leben, 100, 'auch nach einem Treffer am Schild kurz geschützt');
  warte(z, 31);
  verletze(z, s, 25);
  assert.deepEqual([s.leben, s.schild], [85, null]);
  gibSchild(z, s, { leben: 30, dauer: 60 });
  warte(z, 61);
  assert.equal(s.schild, null);
});

test('Pause: alles steht still, danach geht es genau so weiter', () => {
  const z = spiel(), ohne = spiel();
  schuss(z, {}); schuss(ohne, {});
  haltAn(z, 0);
  const vorher = [z.schritt, z.geschosse[0].x];
  pausen = 0;
  warte(z, 50, { ...LEER, bewegen: { x: 1, y: 0 } });
  assert.deepEqual([z.schritt, z.geschosse[0].x, z.pause.still, pausen], [...vorher, 50, 50]);
  weiter(z);
  warte(z, 10); warte(ohne, 10);
  assert.deepEqual([z.schritt, z.geschosse[0].x], [ohne.schritt, ohne.geschosse[0].x]);
});

test('Neu gedrückte Tasten zählen einmal und für jeden Spieler einzeln', () => {
  const z = spiel(), taste = { ...LEER, aufheben: true };
  let n = 0;
  for (let i = 0; i < 20; i++) { spielSchritt(z, [i < 10 ? taste : LEER, LEER]); n += z.neu[0].aufheben; assert.equal(z.neu[1].aufheben, false); }
  assert.equal(n, 1);
});

test('8BitDo über Bluetooth: Aufheben liegt nur auf A, nicht auf B', () => {
  const lies = (taste) => leseController({ index: 1, id: '8BitDo Ultimate 2 Wireless (Vendor: 2dc8)', mapping: '', axes: [0, 0, 0, -1, -1, 0], buttons: Array.from({ length: 18 }, (_, i) => ({ pressed: i === taste })) }).aufheben;
  assert.deepEqual([lies(0), lies(1)], [true, false]);
});

test('Alles bleibt reines JSON', () => {
  const z = spiel();
  gegner(z, 1150); gibSchild(z, z.spieler[0], { leben: 5, dauer: 50 });
  schuss(z, { explosion: KNALL, brennen: { schaden: 5, dauer: 60 }, abprallen: 2 });
  warte(z, 6);
  assert.deepEqual(JSON.parse(JSON.stringify(z)), z);
});

test('Ein Geschoss mit Explosion und Brennen zündet alle im Kreis an, aber keine Spieler', () => {
  const z = spiel(), a = gegner(z, 1200), b = gegner(z, 1200, 790), weit = gegner(z, 1200, 1000);
  z.spieler[1].x = 1130; z.spieler[1].y = 760;
  schuss(z, { schaden: 0, explosion: KNALL, brennen: { schaden: 10, dauer: 120 } });
  warte(z, 20);
  assert.deepEqual([!!a.brennt, !!b.brennt, !!weit.brennt, !!z.spieler[1].brennt], [true, true, false, false]);
  assert.deepEqual([a.leben, b.leben], [60, 60]);
});
