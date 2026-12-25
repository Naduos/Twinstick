import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/level/index.js';
import '../src/anzeige/index.js';
import { neueBasis } from '../src/level/basis.js';
import { neuerGegner } from '../src/kern/schaden.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { setzeWelt } from '../src/kern/welt.js';
import { neuerZufall } from '../src/kern/zufall.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { gangZustand, gegnerInSicht } from '../src/anzeige/erkundung.js';
import { bekannteDinge, kartenlage } from '../src/anzeige/grossekarte.js';
import { bekannterTeil } from '../src/anzeige/kartenbild.js';
import { MASS, kartenfarben, neueKarte } from '../src/anzeige/karte.js';

const maps = [1, 2, 3, 4, 5, 6].map((n) => neueBasis(neuerZufall(n)));
const mitte = (r) => ({ x: r.x + r.b / 2, y: r.y + r.h / 2 });

function spiel(spieler = 1) {
  const z = neuesSpiel(3), eingaben = [LEER, spieler > 1 ? LEER : null];
  setzeWelt(z, neueBasis(neuerZufall(3)));           // beginnt im Aufzug, also noch in keinem Raum
  spielSchritt(z, eingaben);
  const stelle = (platz, p) => { const s = z.spieler[platz]; s.x = s.altX = p.x; s.y = s.altY = p.y; spielSchritt(z, eingaben); };
  return { z, stelle };
}
// Einfacher Gang zwischen zwei Räumen
const gangVon = (z) => z.welt.gaenge.find((g) => g.enden.every((e) => e.raum !== undefined));

test('Am Anfang ist kein Raum zu sehen, ein besuchter bleibt', () => {
  const { z, stelle } = spiel();
  assert.deepEqual(z.minimap, { raeume: [], gaenge: {} });
  const [a, b] = z.welt.raeume.filter((r) => r.form === 'rechteck');
  stelle(0, mitte(a)); stelle(0, mitte(b)); stelle(0, mitte(a));
  assert.deepEqual(z.minimap.raeume, [a.id, b.id]);
  assert.deepEqual(JSON.parse(JSON.stringify(z.minimap)), z.minimap);
});

test('Ein Spieler im Raum genügt, ein toter zählt nicht', () => {
  const { z, stelle } = spiel(2);
  const r = z.welt.raeume.find((q) => q.form === 'rechteck');
  z.spieler[1].tot = true;
  stelle(1, mitte(r));
  assert.deepEqual(z.minimap.raeume, []);
  z.spieler[1].tot = false;
  stelle(1, mitte(r));
  assert.deepEqual(z.minimap.raeume, [r.id]);
});

test('Gänge aus besuchten Räumen sind dunkel und erst nach dem Durchfahren hell', () => {
  const { z, stelle } = spiel();
  const g = gangVon(z), [anfang, ende] = g.stuecke.slice(-2);
  assert.equal(gangZustand(z.minimap, g), null);
  z.minimap.raeume.push(g.enden[0].raum);
  assert.equal(gangZustand(z.minimap, g), 'dunkel');
  stelle(0, mitte(anfang));
  assert.equal(gangZustand(z.minimap, g), 'dunkel');
  stelle(0, mitte(ende));
  assert.equal(gangZustand(z.minimap, g), 'hell');
});

test('Die letzten beiden Stücke eines Gangs liegen an seinen Enden', () => {
  const beruehrt = (a, b) => a.x <= b.x + b.b && b.x <= a.x + a.b && a.y <= b.y + b.h && b.y <= a.y + a.h;
  for (const w of maps) for (const g of w.gaenge) g.enden.forEach((e, i) => {
    const am = e.raum === undefined ? w.gaenge[e.gang].stuecke : [w.raeume[e.raum]];
    assert.ok(am.some((r) => beruehrt(r, g.stuecke.at(i - 2))), `Gang ${g.id}`);
  });
});

test('Räume haben auf der Karte ihre echte Form', () => {
  for (const w of maps) {
    const { felder } = neueKarte(w);
    for (const r of w.raeume) {
      const anteil = felder.filter((f) => f?.some((q) => q.raum === r)).length * MASS * MASS / (r.b * r.h);
      const [von, bis] = { rechteck: [1, 1], l: [0.6, 0.9], rund: [0.75, 0.83], ellipse: [0.75, 0.83], trichter: [0.48, 0.9] }[r.form];
      assert.ok(anteil >= von && anteil <= bis, `${r.form}: ${anteil}`);
    }
  }
});

test('Unbesuchte Räume und der Ausgang bleiben verborgen, bis man dort war', () => {
  for (const w of maps) {
    const karte = neueKarte(w), ausgang = w.aufzuege[1];
    const farbeBei = (minimap, p) => kartenfarben(karte, minimap)[Math.floor(p.y / MASS) * karte.b + Math.floor(p.x / MASS)];
    const r = w.raeume.find((q) => q.form === 'rechteck');
    assert.equal(farbeBei({ raeume: [], gaenge: {} }, mitte(r)), null);
    assert.ok(farbeBei({ raeume: [r.id], gaenge: {} }, mitte(r)));
    assert.equal(farbeBei({ raeume: w.raeume.map((q) => q.id).filter((n) => n !== ausgang.raum), gaenge: {} }, mitte(ausgang)), null);
    assert.ok(farbeBei({ raeume: [ausgang.raum], gaenge: {} }, mitte(ausgang)));
  }
});

test('Gegner sieht man nur in Räumen, in denen gerade ein lebender Spieler ist', () => {
  const { z, stelle } = spiel(2);
  const [a, b] = z.welt.raeume.filter((r) => r.form === 'rechteck');
  z.gegner = [];
  const [ga, gb] = [a, b].map((r) => neuerGegner(z, { art: 'puppe', ...mitte(r), radius: 28, leben: 100 }));
  const zuSehen = () => gegnerInSicht(z).map((g) => g.id);
  assert.deepEqual(zuSehen(), []);
  stelle(0, mitte(a));
  assert.deepEqual(zuSehen(), [ga.id]);
  stelle(1, mitte(b));
  assert.deepEqual(zuSehen(), [ga.id, gb.id]);
  z.spieler[0].tot = true;
  assert.deepEqual(zuSehen(), [gb.id]);
  gb.tot = true;
  assert.deepEqual(zuSehen(), []);
});

test('Eine neue Map beginnt wieder leer', () => {
  const { z, stelle } = spiel();
  stelle(0, mitte(z.welt.raeume.find((r) => r.form === 'rechteck')));
  setzeWelt(z, neueBasis(z.zufall));
  spielSchritt(z, [LEER, null]);
  assert.deepEqual(z.minimap, { raeume: [], gaenge: {} });
});

test('Große Karte: Die Mitte des Bekannten liegt in der Bildschirmmitte, und alles passt hinein', () => {
  for (const welt of maps) {
    const karte = neueKarte(welt);
    for (const anzahl of [1, 4, welt.raeume.length]) {
      const minimap = { raeume: welt.raeume.slice(0, anzahl).map((r) => r.id), gaenge: {} };
      const teil = bekannterTeil(kartenfarben(karte, minimap), karte.b), { feld, x, y } = kartenlage(teil);
      assert.ok(feld >= 1 && ((teil.b * feld <= 560 && teil.h * feld <= 472) || (teil.b * feld <= 900 && teil.h * feld <= 320)), `${teil.b} x ${teil.h}`);
      assert.ok(Math.abs(x + (teil.x + teil.b / 2) * feld - 480) <= 0.5 && Math.abs(y + (teil.y + teil.h / 2) * feld - 270) <= 0.5);
    }
  }
});

test('Große Karte: Funde sieht man nur, wo schon jemand war', () => {
  const { z, stelle } = spiel(), [a, b] = z.welt.raeume.filter((r) => r.form === 'rechteck');
  stelle(0, mitte(a));
  const da = mitte(a), fern = mitte(b);
  assert.deepEqual(bekannteDinge(z, [da, fern]), [da]);
});

test('Gehen zwei Räume offen ineinander über, sieht man auch die nahen Gegner nebenan', () => {
  const z = neuesSpiel(3), raum = (id, x) => ({ id, x, y: 0, b: 1000, h: 700 });
  setzeWelt(z, { breite: 6000, hoehe: 700, start: { x: 900, y: 350 }, waende: [], aufzuege: [], tuerraeume: [], gaenge: [], raeume: [raum(0, 0), raum(1, 1000), raum(2, 2040)] });
  spielSchritt(z, [LEER, null]);
  z.kamera = { ...z.kamera, x: 900, y: 350 };
  const gegner = [100, 1200, 1950, 2100].map((x) => neuerGegner(z, { x, y: 350, radius: 20, leben: 10 }));
  z.gegner = gegner;
  assert.deepEqual(gegnerInSicht(z).map((g) => g.x), [100, 1200]);      // 1950 ist zu weit weg, 2100 hinter einer Wand
});
