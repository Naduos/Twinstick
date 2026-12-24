import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/waffen/index.js';
import '../src/level/index.js';
import '../src/boss2/index.js';
import { LEBEN, LEBEN_ZU_ZWEIT, SCHADEN } from '../src/boss2/kampf.js';
import { ACHTECK, BREITE, HOEHE, MITTE, PLATTEN, platteBei, plattenmitte } from '../src/boss2/halle.js';
import { HEISS, MUSTER, WARNUNG, trifftPlatte } from '../src/boss2/muster.js';
import { STOERT_AB, stoerbots } from '../src/boss2/stoerbot.js';
import { LANGSAMER } from '../src/boss2/verlangsamung.js';
import { naechsteMap } from '../src/level/naechste.js';
import { neuerBeobachter } from '../src/klang/beobachten.js';
import { TOENE } from '../src/klang/toene.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { imWeg, inWand } from '../src/kern/kollision.js';
import { SIEG_NACH, bossStation } from '../src/kern/run.js';
import { verletze } from '../src/kern/schaden.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { melde, system } from '../src/kern/systeme.js';
import { setzeWelt } from '../src/kern/welt.js';

const gehoert = [];
const horcher = neuerBeobachter((name) => { assert.ok(TOENE[name], name); gehoert.push(name); });
system({ name: 'horcher', reihenfolge: 1000, bei: horcher.bei, schritt: horcher.schritt });

const laufe = (z, n, e = [LEER, LEER]) => { for (let i = 0; i < n; i++) spielSchritt(z, z.spieler.length > 1 ? e : [e[0], null]); };

function arena(zwei = true) {
  const z = neuesSpiel(1);
  spielSchritt(z, [LEER, zwei ? LEER : null]);
  z.phase = 'laeuft';
  z.run.nummer = bossStation(3) - 1;
  setzeWelt(z, naechsteMap(z));
  laufe(z, 1);
  return z;
}
const stelle = (z, x = 500, y = 480) => z.spieler.forEach((s, i) => { s.x = s.altX = x + i * 60; s.y = s.altY = y; s.leben = s.maxLeben = 1e6; });
function imKampf(zwei) {
  const z = arena(zwei);
  stelle(z);
  laufe(z, 1);
  return z;
}
const zentrale = (z) => z.gegner.find((g) => g.art === 'zentrale');
const bringeAuf = (z, anteil) => { const g = zentrale(z); verletze(z, g, g.leben - g.maxLeben * anteil, z.spieler[0].id); };
const ruhig = (z) => { z.zentrale.schuss.ab = z.zentrale.boden.ab = z.schritt + 1e6; z.zentrale.wellen = []; };

test('Der Kampf beginnt erst, wenn beide aus dem Aufzug heraus sind, dann geht die Tür zu', () => {
  const z = arena(), t = z.welt.aufzuege[0].tuer, x = t.x + t.b / 2, y = t.y + t.h / 2;
  verletze(z, zentrale(z), 500, z.spieler[0].id);
  assert.equal(zentrale(z).leben, LEBEN);
  z.spieler[0].x = 500; z.spieler[0].y = 480;
  laufe(z, 30);
  assert.equal(z.zentrale.ab, null);
  assert.ok(!inWand(z, x, y, 26));
  stelle(z);
  laufe(z, 1);
  assert.notEqual(z.zentrale.ab, null);
  assert.ok(inWand(z, x, y, 26));
  assert.equal(zentrale(z).leben, LEBEN * LEBEN_ZU_ZWEIT);
  assert.equal(zentrale(imKampf(false)).leben, LEBEN);
});

test('Um den Tank kommt man herum, hindurch nicht', () => {
  const z = imKampf();
  assert.ok(imWeg(z, MITTE.x + 100, MITTE.y, 26));
  for (const [x, y] of [[MITTE.x, 100], [100, MITTE.y], [BREITE - 100, MITTE.y], [MITTE.x, HOEHE - 100]]) assert.ok(!imWeg(z, x, y, 26));
  assert.equal(ACHTECK.length, 8);
});

test('Platten warnen erst und machen nur im heißen Moment einmal Schaden', () => {
  const z = imKampf(false), [s] = z.spieler;
  ruhig(z);
  const m = plattenmitte(3, 3), nr = trifftPlatte({ muster: 'schachbrett', w: 0, nr: 0 }, 3, 3) ? 0 : 1;
  s.x = m.x; s.y = m.y;
  z.zentrale.wellen = [{ muster: 'schachbrett', w: 0, nr, ab: z.schritt + 1, heissAb: z.schritt + 1 + WARNUNG }];
  s.schonBis = 0; s.leben = 100; s.maxLeben = 100;
  laufe(z, WARNUNG);
  assert.equal(s.leben, 100);
  laufe(z, HEISS + 40);
  assert.equal(s.leben, 100 - SCHADEN.platte);
  assert.equal(z.zentrale.wellen.length, 0);
});

// Alle verschiedenen Wellen jedes Musters
const wellen = Object.entries(MUSTER).flatMap(([muster, m]) => [0, 1, 2, 3].flatMap((nr) =>
  Array.from({ length: Math.max(...m.wellen) }, (_, w) => ({ muster, w, nr }))));

test('Immer sind etwa gleich viele Platten sicher wie gefährlich, und nie laufen zwei Wellen zugleich', () => {
  for (const w of wellen) {
    const anteil = PLATTEN.filter((p) => trifftPlatte(w, p.i, p.j)).length / PLATTEN.length;
    assert.ok(anteil > 0.4 && anteil < 0.6, `${w.muster} ${w.w} ${w.nr}: ${anteil}`);
  }
  const z = imKampf();
  z.zentrale.phase = 2;
  for (let i = 0; i < 2500; i++) {
    stelle(z); laufe(z, 1);
    assert.ok(z.zentrale.wellen.filter((w) => z.schritt >= w.ab).length <= 1);
  }
  assert.equal(platteBei(10, 10), null);
});

test('Von jeder Stelle der Halle schafft man es nach einer halben Schrecksekunde auf eine sichere Platte', () => {
  const z = imKampf(), F = 20, b = BREITE / F, h = HOEHE / F, frei = [];
  for (let n = 0; n < b * h; n++) frei.push(!imWeg(z, (n % b) * F, Math.floor(n / b) * F, 26));
  const nachbarn = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
  const reicht = ((WARNUNG - 30) / 60) * 380 * (1 - LANGSAMER);         // Pixel, wenn ein Störbot bremst
  let schlimmste = 0;
  for (const w of wellen) {
    const weit = frei.map((ok, n) => {
      const p = platteBei((n % b) * F + 0.1, Math.floor(n / b) * F + 0.1);
      return ok && p && !trifftPlatte(w, p.i, p.j) ? 0 : Infinity;
    });
    for (let neu = true; neu;) {
      neu = false;
      for (const k of [0, 1]) for (let i = 0; i < b * h; i++) {
        const n = k ? b * h - 1 - i : i;
        if (!frei[n]) continue;
        for (const [dx, dy, l] of nachbarn) {
          const m = n + dx + dy * b;
          if (weit[m] + l * F < weit[n] - 1e-9) { weit[n] = weit[m] + l * F; neu = true; }
        }
      }
    }
    frei.forEach((ok, n) => { if (ok && platteBei((n % b) * F, Math.floor(n / b) * F)) schlimmste = Math.max(schlimmste, weit[n]); });
  }
  assert.ok(schlimmste < reicht, `${schlimmste} von ${reicht}`);
});

test('Genau zwei Störbots, bei 50 und bei 20 Prozent, und ab der Hälfte Phase 2', () => {
  const z = imKampf();
  bringeAuf(z, 0.51); laufe(z, 1);
  assert.deepEqual([z.zentrale.phase, stoerbots(z).length], [1, 0]);
  bringeAuf(z, 0.5); laufe(z, 1);
  assert.deepEqual([z.zentrale.phase, stoerbots(z).length], [2, 1]);
  bringeAuf(z, 0.21); laufe(z, 300);
  assert.equal(z.zentrale.gerufen, 1);
  bringeAuf(z, 0.2); laufe(z, 300);
  assert.deepEqual([z.zentrale.gerufen, stoerbots(z).length], [2, 2]);
  assert.deepEqual(JSON.parse(JSON.stringify(z.zentrale)), z.zentrale);
});

test('35 Prozent langsamer vom Strahl bis zum Tod des Störbots, sonst bleibt die Steuerung normal', () => {
  const z = imKampf(), rechts = { ...LEER, bewegen: { x: 1, y: 0 }, zielen: { x: 0, y: -1 }, schulterL: true }, e = [rechts, rechts];
  const [s] = z.spieler;
  const schritt = () => { stelle(z); const { x } = s; ruhig(z); z.geschosse = []; laufe(z, 1, e); return s.x - x; };
  const voll = schritt(), fast = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} statt ${b}`);
  assert.ok(voll > 0);
  bringeAuf(z, 0.5);
  schritt();
  for (let i = 0; i < STOERT_AB - 5; i++) fast(schritt(), voll);
  for (let i = 0; i < 10; i++) schritt();
  for (let i = 0; i < 5; i++) { fast(schritt(), voll * 0.65); assert.equal(s.ziel.y, -1); }
  assert.ok(e[0] === rechts && e[1] === rechts && rechts.bewegen.x === 1);
  // Frisch gedrückt: L1 bleibt links
  laufe(z, 1); laufe(z, 1, e);
  assert.deepEqual([z.neu[0].schulterL, z.neu[0].schulterR], [true, false]);
  verletze(z, stoerbots(z)[0], 1e6, s.id);
  schritt();
  fast(schritt(), voll);
  assert.ok(['stoerbot', 'stoerungAn', 'stoerungAus'].every((n) => gehoert.includes(n)));
});

test('Der Störbot flieht, bleibt in der Halle und fährt nicht durch den Tank', () => {
  const z = imKampf(false), [s] = z.spieler;
  bringeAuf(z, 0.5);
  laufe(z, 50);
  let nah = 0;
  for (let i = 0; i < 900; i++) {
    const [g] = stoerbots(z), d = Math.hypot(g.x - s.x, g.y - s.y);
    s.leben = s.maxLeben;
    const v = { x: (g.x - s.x) / d, y: (g.y - s.y) / d };             // er jagt ihn
    z.geschosse = [];
    laufe(z, 1, [{ ...LEER, bewegen: v }]);
    assert.ok(!inWand(z, g.x, g.y, g.radius - 1) && Math.hypot(g.x - MITTE.x, g.y - MITTE.y) > 100);
    if (d < 100) nah++;
  }
  assert.ok(nah < 700, `${nah}`);
});

test('Stirbt die Zentrale, enden Störung und Angriffe, und der Run ist gewonnen', () => {
  const z = imKampf();
  laufe(z, 300);
  bringeAuf(z, 0.4); laufe(z, 80);
  verletze(z, zentrale(z), 1e6, z.spieler[0].id);
  laufe(z, 1);
  assert.deepEqual([z.gegner.length, z.zentrale.wellen.length, z.geschosse.filter((g) => g.team === 'gegner').length], [0, 0, 0]);
  const x = z.spieler[0].x;
  laufe(z, 1, [{ ...LEER, bewegen: { x: 1, y: 0 } }, LEER]);
  assert.ok(z.spieler[0].x > x);
  laufe(z, SIEG_NACH + 1);
  assert.equal(z.phase, 'gewonnen');
});

test('Gleicher Zufall und gleiche Eingaben ergeben denselben Kampf', () => {
  const einer = () => { const z = imKampf(); laufe(z, 700); bringeAuf(z, 0.5); laufe(z, 700); return JSON.stringify(z); };
  assert.equal(einer(), einer());
});

// Wie der Kern, wenn einer nach einem Online-Abbruch allein weiterspielt
function gehtWeg(z, platz) {
  const spieler = z.spieler.find((s) => s.platz === platz);
  z.spieler = z.spieler.filter((s) => s !== spieler);
  z.abwesend = { spieler };
  melde(z, 'spielerWeg', { spieler });
  return spieler;
}

test('Online-Abbruch: Wer allein weiterspielt, kämpft sofort wie allein', () => {
  const z = imKampf();
  bringeAuf(z, 0.8);
  gehtWeg(z, 0);
  assert.equal(zentrale(z).maxLeben, LEBEN);
  assert.ok(Math.abs(zentrale(z).leben - LEBEN * 0.8) < 1);
});
