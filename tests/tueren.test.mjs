import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/gegner/index.js';
import '../src/level/index.js';
import { neueBasis } from '../src/level/basis.js';
import { AUFTRITT } from '../src/level/tuerraeume.js';
import { LANDESCHADEN, WARNUNG, beginneWelle } from '../src/level/auftritte.js';
import { PAUSE, raumVon } from '../src/level/tueren.js';
import { messeWege } from '../src/level/wege.js';
import { alleArten, artVon } from '../src/kern/gegner/arten.js';
import { STAERKEN } from '../src/gegner/staerken.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { imWeg, inWand } from '../src/kern/kollision.js';
import { explosionsschaden } from '../src/kern/einrichtung.js';
import { neuerGegner, verletze } from '../src/kern/schaden.js';
import { lampenVon } from '../src/kern/pixel/boden.js';
import { neuerZufall } from '../src/kern/zufall.js';
import { LEER } from '../src/kern/eingabe/format.js';

const maps = [1, 2, 3, 4, 5].flatMap((nr) => [false, true].map((gefaengnis) => neueBasis(neuerZufall(nr), { gefaengnis })));
const stelle = (o, x, y) => { o.x = o.altX = x; o.y = o.altY = y; };
const mitte = (r) => [r.x + r.b / 2, r.y + r.h / 2];
const laufe = (z, n = 1) => { for (let i = 0; i < n; i++) { for (const s of z.spieler) if (!s.tot) s.leben = 100; spielSchritt(z, z.spieler.length > 1 ? [LEER, LEER] : [LEER, null]); } };

// Ein freier Platz im Raum: dort, wo in einer Welle ein Gegner käme
const imRaum = (z, t) => { const [a, b] = z.welt.tuerraeume.find((p) => p.raum === t.raum).wellen[0]; return [a, b]; };
// weit: Abstand vor der Tür, negativ = im Raum
function vor(tuer, weit) {
  const [x, y] = mitte(tuer), [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][tuer.seite];
  return [x + dx * (20 + weit), y + dy * (20 + weit)];
}
function spiel(allein = false, startwert = 1) {
  const z = neuesSpiel(startwert);
  spielSchritt(z, allein ? [LEER, null] : [LEER, LEER]);
  z.gegner = [];
  return z;
}
const zu = (t) => t.tueren.map((x) => x.zu);
const raeumeAuf = (z) => { for (const g of z.gegner) verletze(z, g, 1e6); };

test('2 bis 4 Türräume: Schatzraum und letzter Raum immer, nie der erste', () => {
  for (const w of maps) {
    const ids = w.tuerraeume.map((t) => t.raum);
    assert.ok(ids.length >= 2 && ids.length <= 4 && new Set(ids).size === ids.length);
    assert.ok(ids.includes(w.aufzuege.at(-1).raum) && ids.includes(w.raeume.find((r) => r.typ === 'schatzraum').id) && !ids.includes(0));
    for (const g of w.gegnerplaetze) assert.ok(!ids.includes(g.raum));
  }
  assert.ok(new Set(maps.map((w) => w.tuerraeume.length)).size > 1);
});

test('Wellen: richtige Anzahl, jede Art taucht passend auf, alle stehen frei und erreichbar', () => {
  assert.deepEqual(Object.keys(AUFTRITT).sort(), alleArten().sort());
  for (const art of alleArten()) assert.deepEqual(AUFTRITT[art], artVon({ art }).auftritt);
  for (const w of maps) {
    const { naechster } = messeWege(w, 20, 26);
    for (const t of w.tuerraeume) {
      const [von, bis] = w.raeume[t.raum].typ === 'schatzraum' ? [2, 4] : [1, 3];
      assert.ok(t.wellen.length >= von && t.wellen.length <= bis);
      for (const welle of t.wellen) {
        assert.ok(welle.length >= 2 && welle.length <= 5);
        for (const g of welle) {
          assert.ok(AUFTRITT[g.art].includes(g.wie) && STAERKEN[g.staerke]);
          assert.equal(t.luken.some((l) => l.x === g.x && l.y === g.y), g.wie === 'luke');
          assert.ok(!imWeg({ welt: w, einrichtung: w.einrichtung }, g.x, g.y, 31));
          assert.ok(naechster({ x: g.x - 20, y: g.y - 20, b: 40, h: 40 }, g.x, g.y) >= 0);
        }
      }
    }
  }
});

test('Am Anfang ist genau der Eingang offen, geschlossene Türen halten alles auf', () => {
  const z = spiel();
  for (const t of z.tuerraeume) {
    const { eingang } = z.welt.tuerraeume.find((p) => p.raum === t.raum);
    raumVon(z, t.raum).tueren.forEach((tuer, i) => {
      assert.equal(zu(t)[i], i !== eingang);
      const [x, y] = vor(tuer, -4 - 25);
      assert.equal(inWand(z, x, y, 26), i !== eingang);
    });
  }
  const t = z.tuerraeume.find((r) => zu(r).includes(true)), tuer = raumVon(z, t.raum).tueren[zu(t).indexOf(true)];
  const g = neuerGegner(z, { art: 'puppe', x: 0, y: 0, radius: 20, leben: 100 });
  stelle(g, ...vor(tuer, -80));
  const [x, y] = vor(tuer, 30);
  explosionsschaden(z, { x, y, radius: 300, schaden: 10, von: null });
  assert.equal(g.leben, 100);
});

test('Geschlossene Türen bekommen keine Wandlampen', () => {
  const z = spiel(), offen = { ...z.welt, waende: z.welt.waende.filter((w) => !w.tuer) };
  assert.equal(lampenVon(z.welt).length, lampenVon(offen).length);
});

test('Erst wenn beide drin sind, gehen die Türen zu, nach der letzten Welle für immer auf', () => {
  const z = spiel(), t = z.tuerraeume.find((r) => r.tueren.length > 1), [a, b] = imRaum(z, t), [sa, sb] = z.spieler;
  const { wellen } = z.welt.tuerraeume.find((p) => p.raum === t.raum), r = raumVon(z, t.raum), vorher = zu(t);
  stelle(sa, a.x, a.y); stelle(sb, ...vor(r.tueren[t.auf], 0));
  laufe(z, 5);
  assert.equal(t.zustand, 'wartet');
  assert.deepEqual(zu(t), vorher);
  stelle(sb, b.x, b.y);
  laufe(z);
  assert.ok(t.zustand === 'kampf' && zu(t).every(Boolean));
  for (const welle of wellen) {
    laufe(z, PAUSE + 1);
    assert.equal(z.auftritte.length, welle.length);
    laufe(z, WARNUNG + 8 * welle.length);
    raeumeAuf(z);
    assert.ok(zu(t).every(Boolean));
  }
  laufe(z, 3);
  assert.equal(t.zustand, 'frei');
  assert.ok(!zu(t).some(Boolean) && !z.welt.waende.some((w) => w.tuer?.startsWith(`${t.raum}/`)));
  stelle(sa, ...vor(r.tueren[0], 100)); stelle(sb, ...vor(r.tueren[0], 100));
  laufe(z, 5); stelle(sa, a.x, a.y); stelle(sb, b.x, b.y); laufe(z, 5);
  assert.ok(!zu(t).some(Boolean));
});

test('Wer mit hineinkommt, muss auch besiegt werden', () => {
  const z = spiel(true), t = z.tuerraeume[0], [a] = imRaum(z, t);
  stelle(z.spieler[0], a.x, a.y);
  t.welle = 99;
  const g = neuerGegner(z, { art: 'puppe', x: a.x, y: a.y, radius: 20, leben: 10 });
  laufe(z, 60);
  assert.equal(t.zustand, 'kampf');
  verletze(z, g, 10);
  laufe(z, 2);
  assert.equal(t.zustand, 'frei');
});

test('Von hinten geht die andere Tür auf und der Eingang zu, aber nicht, solange jemand im Raum ist', () => {
  let z, t, neu, r;
  for (let nr = 1; !t; nr++) {
    z = spiel(false, nr);
    t = z.tuerraeume.find((p) => raumVon(z, p.raum).tueren.some((x, i) => i !== p.auf && !x.aufzug));
  }
  r = raumVon(z, t.raum); neu = r.tueren.findIndex((x, i) => i !== t.auf && !x.aufzug);
  const alt = t.auf, [a] = imRaum(z, t), [sa, sb] = z.spieler;
  stelle(sa, a.x, a.y); stelle(sb, ...vor(r.tueren[neu], 40));
  laufe(z);
  assert.equal(t.auf, alt);
  stelle(sa, ...vor(r.tueren[neu], 40));
  laufe(z);
  assert.equal(t.auf, neu);
  assert.deepEqual(zu(t).map((x, i) => (x ? null : i)).filter((i) => i !== null), [neu]);
  stelle(sa, ...vor(r.tueren[alt], 40)); stelle(sb, ...vor(r.tueren[alt], 40));
  laufe(z);
  assert.equal(t.auf, alt);
});

test('Ist einer tot, reicht der andere', () => {
  const z = spiel(), t = z.tuerraeume[0], [a] = imRaum(z, t);
  verletze(z, z.spieler[1], 1000);
  stelle(z.spieler[0], a.x, a.y);
  laufe(z);
  assert.equal(t.zustand, 'kampf');
});

test('Nur die Landung tut weh, weggeschoben wird man immer', () => {
  for (const wie of ['teleport', 'luke', 'decke']) {
    const z = spiel(true), [s] = z.spieler, t = z.tuerraeume[0], a = imRaum(z, t)[0];
    t.zustand = 'frei';
    stelle(s, a.x + 5, a.y);
    // Eine unbekannte Art gäbe es nicht, deshalb ein echter Gegner, der gleich wieder verschwindet
    beginneWelle(z, t.raum, [{ x: a.x, y: a.y, art: 'springer', staerke: 'zaeh', wie }]);
    for (let i = 0; i < WARNUNG + 14; i++) { spielSchritt(z, [LEER, null]); z.gegner = []; }
    assert.equal(s.leben, wie === 'decke' ? 100 - LANDESCHADEN : 100, wie);
    assert.ok(Math.sqrt((s.x - a.x) ** 2 + (s.y - a.y) ** 2) >= 31 + s.radius - 0.1, wie);
  }
});

test('Der Aufzug fährt erst nach dem Kampf im letzten Raum, alles bleibt JSON', () => {
  const z = spiel(true), a = z.welt.aufzuege.at(-1), t = z.tuerraeume.find((p) => p.raum === a.raum);
  stelle(z.spieler[0], ...mitte(a));
  laufe(z, 3);
  assert.equal(z.level.abfahrt, null);
  t.zustand = 'frei';
  laufe(z);
  assert.notEqual(z.level.abfahrt, null);
  assert.deepEqual(JSON.parse(JSON.stringify(z.tuerraeume)), z.tuerraeume);
});
