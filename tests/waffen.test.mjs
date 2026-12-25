import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/waffen/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { neuerGegner } from '../src/kern/schaden.js';
import { LEER, stick } from '../src/kern/eingabe/format.js';
import { alleSorten, beschreibung, freiePlaetze, neuerGegenstand, passtHinein, werteVon } from '../src/kern/gegenstaende.js';
import { baue } from '../src/kern/pixel/figur.js';
import { feuerschaden } from '../src/waffen/treffer.js';
import { neuesFeuer } from '../src/waffen/standardwaffe.js';
import { aussehenVon } from '../src/waffen/schussbild.js';
import { bossStation } from '../src/kern/run.js';
import { SICHT_B } from '../src/kern/werte.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';

const ziele = (w) => ({ ...LEER, zielen: stick(Math.cos(w), Math.sin(w)), feuern: true });

test('Schießt 3 Mal pro Sekunde, solange der Stick ausgelenkt ist', () => {
  const z = neuesSpiel(1);
  const ids = new Set();
  for (let i = 0; i < 600; i++) {
    spielSchritt(z, [ziele(0), null]);
    for (const g of z.geschosse) { ids.add(g.id); assert.ok(g.richtung.x > 0.99); }
  }
  assert.equal(ids.size, 30);
});

test('Schießt nicht mit losgelassenem Stick, und schnelles Antippen macht sie nicht schneller', () => {
  const schuesse = (eingabe) => {
    const z = neuesSpiel(1), ids = new Set();
    for (let i = 0; i < 600; i++) {
      spielSchritt(z, [eingabe(i), null]);
      for (const g of z.geschosse) ids.add(g.id);
    }
    return ids.size;
  };
  assert.equal(schuesse(() => LEER), 0);
  assert.equal(schuesse((i) => (i < 300 ? ziele(0) : LEER)), 15);
  assert.ok(schuesse((i) => (i % 4 < 2 ? ziele(0) : LEER)) <= 30);
});

test('Trifft in allen Richtungen, hinter dem Bildschirmrand nicht, 10 Schaden pro Treffer', () => {
  for (let grad = 0; grad < 360; grad += 15) {
    const w = (grad * Math.PI) / 180;
    for (const [abstand, trifft] of [[250, true], [820, false]]) {
      const z = neuesSpiel(grad);
      spielSchritt(z, [LEER, null]);
      const s = z.spieler[0];
      z.geschosse = [];
      const g = neuerGegner(z, { art: 'x', x: s.x + Math.cos(w) * abstand, y: s.y + Math.sin(w) * abstand, radius: 28, leben: 100 });
      for (let i = 0; i < 60; i++) spielSchritt(z, [ziele(w), null]);
      if (trifft) assert.ok(g.leben <= 80 && g.leben % 10 === 0, `${grad} Grad: ${g.leben}`);
      else assert.equal(g.leben, 100, `${grad} Grad`);
    }
  }
});

test('Streuung ist klein, aber vorhanden', () => {
  const z = neuesSpiel(5);
  const winkel = new Set();
  for (let i = 0; i < 1200; i++) {
    spielSchritt(z, [ziele(0), null]);
    for (const g of z.geschosse) winkel.add(Math.atan2(g.richtung.y, g.richtung.x) * 180 / Math.PI);
  }
  const alle = [...winkel];
  assert.ok(Math.max(...alle) > 1 && Math.min(...alle) < -1);
  assert.ok(alle.every((a) => Math.abs(a) < 2.5));
});

test('Tote Roboter schießen nicht', () => {
  const z = neuesSpiel(1);
  spielSchritt(z, [LEER, null]);
  z.spieler[0].tot = true;
  z.geschosse = [];
  for (let i = 0; i < 60; i++) spielSchritt(z, [LEER, null]);
  assert.equal(z.geschosse.length, 0);
});

const nah = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} statt ${b}`);
function mit(...liste) {
  const z = neuesSpiel(1);
  spielSchritt(z, [ziele(0), null]);
  const s = z.spieler[0];
  s.slots.standardwaffe.erweiterungen = liste.map(([sorte, stufe]) => neuerGegenstand(z, sorte, stufe));
  s.feuer = neuesFeuer();
  z.geschosse = [];
  return { z, s, waffe: s.slots.standardwaffe };
}
// Schritt und Geschoss von jedem Schuss
function schuesse(z, n) {
  const alle = new Map();
  for (let i = 0; i < n; i++) {
    spielSchritt(z, [ziele(0), null]);
    for (const g of z.geschosse) if (!alle.has(g.id)) alle.set(g.id, { i, ...g });
  }
  return [...alle.values()];
}

test('Die Standardwaffe steckt mit 3 freien Plätzen im Slot, alles ist reines JSON', () => {
  const { z, waffe } = mit();
  assert.equal(freiePlaetze(waffe), 3);
  schuesse(z, 30);
  assert.deepEqual(JSON.parse(JSON.stringify(z)), z);
});

test('Genau diese vierzehn Erweiterungen passen in die Standardwaffe und haben ein Bild', () => {
  const { z, waffe } = mit();
  const passende = alleSorten('erweiterung').filter((sorte) => passtHinein({ sorte }, waffe));
  assert.deepEqual(passende.sort(), ['brennen', 'doppelschuss', 'durchschlag', 'explosiv', 'frost', 'kettenblitz', 'ladung', 'mehrSchaden', 'schnellfeuer', 'sniper', 'splitter', 'strahl', 'streuschuss', 'zielsucher']);
  for (const sorte of alleSorten('erweiterung')) {
    const e = neuerGegenstand(z, sorte);
    assert.ok(baue(18, 18, beschreibung(e).teile()).farben.some(Boolean), sorte);
  }
});

test('Schießt bis zum Bildschirmrand', () => {
  const { z, s } = mit();
  setzeWelt(z, leererRaum(4000, 2000));
  spielSchritt(z, [LEER, null]);
  let weit = 0;
  for (let i = 0; i < 120; i++) {
    spielSchritt(z, [ziele(0), null]);
    for (const g of z.geschosse) weit = Math.max(weit, g.x - z.kamera.x);
  }
  assert.ok(s.x < z.kamera.x + 100 && weit > SICHT_B / 2 - 20, `${weit}`);
});

test('Mehr Schaden: 40 %, legendär 70 %, gleiche addieren sich', () => {
  const { waffe } = mit(['mehrSchaden', 'haeufig'], ['mehrSchaden', 'legendaer']);
  nah(werteVon(waffe).schaden, 21);
});

test('Sniper: 4- bis 7-facher Schaden, auch beim Feuer, immer 70 % weniger Schüsse', () => {
  for (const [stufe, mal] of [['haeufig', 4], ['selten', 5], ['meisterlich', 6], ['legendaer', 7]]) {
    const w = werteVon(mit(['sniper', stufe], ['brennen', 'haeufig']).waffe);
    nah(w.schaden, 10 * mal); nah(w.feuerkraft, mal); nah(w.schussrate, 0.9);
  }
  nah(werteVon(mit(['schnellfeuer', 'haeufig'], ['sniper', 'legendaer']).waffe).schussrate, 3 * 1.4 * 0.3);
  assert.equal(schuesse(mit(['sniper', 'haeufig']).z, 600).length, 9);
});

test('Sniper zielt mit: häufig wie ein häufiger Zielsucher, jede Stufe minimal mehr', () => {
  const zielt = (...e) => werteVon(mit(...e).waffe).verfolgen;
  nah(zielt(['sniper', 'haeufig']), zielt(['zielsucher', 'haeufig']));
  ['haeufig', 'selten', 'meisterlich', 'legendaer'].forEach((stufe, i) => nah(zielt(['sniper', stufe]), 4 + i * 0.1));
  nah(zielt(['sniper', 'haeufig'], ['zielsucher', 'haeufig']), 6);
});

test('Schnellfeuer schießt genau 40 % öfter', () => {
  assert.equal(schuesse(mit(['schnellfeuer', 'haeufig']).z, 600).length, 42);
});

test('Doppelschuss: zwei Schüsse kurz hintereinander auf einer Linie, zusammen 50 % mehr Schaden', () => {
  const alle = schuesse(mit(['doppelschuss', 'haeufig']).z, 20);
  assert.equal(alle.length, 2);
  assert.equal(alle[1].i - alle[0].i, 4);
  assert.deepEqual(alle[0].richtung, alle[1].richtung);
  for (const g of alle) nah(g.schaden, 7.5);
  const [g] = schuesse(mit(['doppelschuss', 'legendaer'], ['doppelschuss', 'haeufig']).z, 1);
  nah(g.schaden * 3, 23.75);
});

test('Mit dem zweiten Abschnitt bekommt die Standardwaffe einen Platz dazu, Erweiterungen bleiben', () => {
  const z = neuesSpiel(1), schritt = () => spielSchritt(z, [LEER, LEER]);
  schritt();
  const waffen = z.spieler.map((s) => s.slots.standardwaffe), drin = neuerGegenstand(z, 'mehrSchaden');
  waffen[0].erweiterungen.push(drin);
  const plaetze = [];
  z.run.nummer = 1;
  while (z.run.nummer < bossStation(2)) {
    setzeWelt(z, leererRaum());
    z.phase = 'laeuft';
    schritt();
    plaetze.push(waffen.map((w) => w.plaetze));
  }
  assert.deepEqual(plaetze, [3, 3, 3, 4, 4, 4, 4].map((n) => waffen.map(() => n)));
  assert.deepEqual(waffen[0].erweiterungen, [drin]);
});

test('Auch volle Waffen mit 6 legendären Plätzen verlieren keinen Schuss', () => {
  const drei = (sorte) => Array.from({ length: 3 }, () => [sorte, 'legendaer']);
  const n = schuesse(mit(...drei('schnellfeuer'), ...drei('doppelschuss')).z, 600).length;
  assert.ok(Math.abs(n - 3 * 3.1 * 4 * 10) <= 4, `${n}`);
});

test('Durchschlag trifft je Seltenheit 1 bis 4 Gegner mehr', () => {
  ['haeufig', 'selten', 'meisterlich', 'legendaer'].forEach((stufe, i) => {
    const { z, s } = mit(['durchschlag', stufe]);
    const reihe = Array.from({ length: 6 }, (_, k) => neuerGegner(z, { art: 'x', x: s.x + 120 + k * 70, y: s.y, radius: 28, leben: 100 }));
    for (let k = 0; k < 19; k++) spielSchritt(z, [ziele(0), null]);
    for (let k = 0; k < 40; k++) { s.tot = true; spielSchritt(z, [ziele(0), null]); }
    assert.equal(reihe.filter((g) => g.leben < 100).length, i + 2, stufe);
  });
});

test('Brennen macht 5 Schaden pro Sekunde, 3 Sekunden lang', () => {
  const { z, s } = mit(['brennen', 'haeufig']);
  const g = neuerGegner(z, { art: 'x', x: s.x + 100, y: s.y, radius: 28, leben: 100 });
  spielSchritt(z, [ziele(0), null]);
  s.tot = true;
  for (let i = 0; i < 300; i++) spielSchritt(z, [LEER, null]);
  nah(g.leben, 75);
});

test('Brennen: 5 Schaden pro Sekunde mehr pro Seltenheit, Mehr Schaden erhöht ihn, ein Strahl schwächt ihn nicht', () => {
  const feuer = (...e) => feuerschaden(werteVon(mit(...e).waffe));
  STUFEN.forEach((stufe, i) => nah(feuer(['brennen', stufe]), 5 * (i + 1)));
  nah(feuer(['brennen', 'haeufig'], ['brennen', 'selten']), 15);
  nah(feuer(['brennen', 'selten'], ['mehrSchaden', 'haeufig']), 14);
  nah(feuer(['brennen', 'selten'], ['strahl', 'haeufig']), 10);
  nah(feuer(['brennen', 'selten'], ['strahl', 'legendaer'], ['strahl', 'legendaer']), 12.5);
});

test('Doppelschuss teilt das Feuer wie den Schaden auf seine Schüsse auf', () => {
  const feuer = (...e) => feuerschaden(werteVon(mit(...e).waffe));
  nah(feuer(['brennen', 'selten'], ['doppelschuss', 'haeufig']), 7.5);
  nah(feuer(['brennen', 'selten'], ['doppelschuss', 'haeufig'], ['doppelschuss', 'haeufig']), 20 / 3);
  const { z, s } = mit(['brennen', 'selten'], ['doppelschuss', 'haeufig']);
  const g = neuerGegner(z, { art: 'x', x: s.x + 100, y: s.y, radius: 28, leben: 1000 });
  for (let i = 0; i < 18; i++) spielSchritt(z, [i ? LEER : ziele(0), null]);
  assert.deepEqual(g.brennt.stapel.map((t) => t.schaden), [7.5, 7.5]);
});

test('Brennen: Mehrere Treffer stapeln sich', () => {
  const { z, s } = mit(['brennen', 'selten']);
  const g = neuerGegner(z, { art: 'x', x: s.x + 100, y: s.y, radius: 28, leben: 1000 });
  for (let i = 0; i < 60; i++) spielSchritt(z, [ziele(0), null]);
  assert.equal(g.brennt.stapel.length, 3);
  s.tot = true;
  for (let i = 0; i < 300; i++) spielSchritt(z, [LEER, null]);
  nah(g.leben, 1000 - 3 * 10 - 3 * 30);
});

test('Zielt von sich aus leicht mit, Zielsucher verstärken das', () => {
  const trifft = (daneben, ...e) => {
    const { z, s } = mit(...e);
    const g = neuerGegner(z, { art: 'x', x: s.x + 420, y: s.y + daneben, radius: 28, leben: 100 });
    for (let i = 0; i < 120; i++) spielSchritt(z, [ziele(0), null]);
    return g.leben < 100;
  };
  const sucher = ['zielsucher', 'haeufig'];
  assert.deepEqual([trifft(75), trifft(150), trifft(150, sucher)], [true, false, true]);
  assert.deepEqual([mit(), mit(sucher), mit(sucher, sucher)].map(({ waffe }) => werteVon(waffe).verfolgen), [2, 4, 6]);
});

test('Eingebaute Erweiterungen verändern das Aussehen der Schüsse', () => {
  const bild = (...sorten) => aussehenVon(mit(...sorten.map((n) => [n, 'haeufig'])).waffe);
  const namen = [bild(), bild('mehrSchaden'), bild('mehrSchaden', 'mehrSchaden'), bild('durchschlag'), bild('brennen'), bild('zielsucher')];
  assert.equal(new Set(namen).size, namen.length);
});

const STUFEN = ['haeufig', 'selten', 'meisterlich', 'legendaer'];
const grad = (g) => (Math.atan2(g.richtung.y, g.richtung.x) * 180) / Math.PI;

test('Streuschuss: 3, 5, 7, 9 Schüsse als Fächer, mit höherer Stufe etwas breiter und trotzdem enger', () => {
  const faecher = STUFEN.map((stufe) => schuesse(mit(['streuschuss', stufe]).z, 1).map(grad).sort((a, b) => a - b));
  assert.deepEqual(faecher.map((f) => f.length), [3, 5, 7, 9]);
  const breite = faecher.map((f) => f.at(-1) - f[0]), abstand = faecher.map((f, i) => breite[i] / (f.length - 1));
  [32, 40, 48, 56].forEach((b, i) => assert.ok(Math.abs(breite[i] - b) < 0.2, `${breite[i]}`));
  for (let i = 1; i < 4; i++) assert.ok(abstand[i] < abstand[i - 1]);
});

test('Streuschuss: ein Gegner bekommt den ersten Treffer voll, die weiteren zu 25 %, mit Doppelschuss zweimal', () => {
  const schaden = (...e) => {
    const { z, s } = mit(...e);
    const g = neuerGegner(z, { art: 'x', x: s.x + 90, y: s.y, radius: 40, leben: 1000 });
    for (let i = 0; i < 18; i++) spielSchritt(z, [ziele(0), null]);
    return 1000 - g.leben;
  };
  nah(schaden(['streuschuss', 'haeufig']), 15);
  nah(schaden(['streuschuss', 'legendaer']), 30);
  nah(schaden(['streuschuss', 'haeufig'], ['doppelschuss', 'haeufig']), 22.5);
  assert.equal(schuesse(mit(['streuschuss', 'haeufig'], ['doppelschuss', 'haeufig']).z, 18).length, 6);
});

test('Streuschuss: von selbst zielt nur der mittlere Schuss mit, mit Zielsucher alle', () => {
  const sucht = (...e) => schuesse(mit(['streuschuss', 'haeufig'], ...e).z, 1).map((g) => g.verfolgen);
  assert.deepEqual(sucht(), [2, 0, 0]);
  assert.deepEqual(sucht(['zielsucher', 'haeufig']), [4, 2, 2]);
});

test('Splitter, Kettenblitz und Frost: Werte je Seltenheit', () => {
  const [splitter, blitz, frost] = [['splitter', 'splitter'], ['kettenblitz', 'blitz'], ['frost', 'frost']]
    .map(([sorte, feld]) => STUFEN.map((stufe) => schuesse(mit([sorte, stufe]).z, 1)[0][feld]));
  assert.deepEqual(splitter, [2, 3, 4, 5].map((anzahl) => ({ anzahl, anteil: 0.3 })));
  assert.deepEqual(blitz, [1, 2, 3, 4].map((anzahl) => ({ anzahl, anteil: 0.4 })));
  assert.deepEqual(frost, [0.2, 0.25, 0.3, 0.35].map((anteil) => ({ anteil, dauer: 120 })));
});
