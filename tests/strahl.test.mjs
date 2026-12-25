import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/waffen/index.js';
import '../src/funde/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { neuerGegner } from '../src/kern/schaden.js';
import { melde } from '../src/kern/systeme.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { STRAHLDAUER } from '../src/kern/strahl.js';
import { alleSorten, beschreibung, keywordsVon, neuerGegenstand, passtHinein, werteVon } from '../src/kern/gegenstaende.js';
import { PROJEKTIL } from '../src/waffen/treffer.js';
import { neuesFeuer } from '../src/waffen/standardwaffe.js';
import { vergleiche } from '../src/anzeige/umbau/werte.js';
import { keywordzeile } from '../src/anzeige/umbau/kleinschrift.js';

const X = 1000, Y = 720, STUFEN = ['haeufig', 'selten', 'meisterlich', 'legendaer'];
const nah = (a, b, wo = '') => assert.ok(Math.abs(a - b) < 1e-6, `${wo} ${a} statt ${b}`);
const L = { ...LEER, zielen: { x: 1, y: 0 }, schulterL: true };

// Spieler 1 steht bei (X, Y) und zielt nach rechts. slot: was benutzt wird, erweiterungen: 'name' oder ['name', stufe]
function spiel(sorte, erweiterungen, welt = {}) {
  const z = neuesSpiel(1);
  setzeWelt(z, { ...leererRaum(), start: { x: X, y: Y }, ...welt });
  spielSchritt(z, [{ ...LEER, zielen: { x: 1, y: 0 } }, null]);
  const [s] = z.spieler, g = neuerGegenstand(z, sorte);
  for (const e of erweiterungen) g.erweiterungen.push(neuerGegenstand(z, ...[e].flat()));
  if (sorte === 'standardwaffe') { s.slots.standardwaffe = g; s.feuer = neuesFeuer(); } else {
    s.slots.standardwaffe = null;
    melde(z, 'einbauen', { spieler: s, slot: 'schulterL', gegenstand: g });
  }
  s.ziel = { x: 1, y: 0 }; z.geschosse = [];
  const eingabe = sorte === 'standardwaffe' ? { ...LEER, zielen: { x: 1, y: 0 }, feuern: true } : L;
  return { z, s, g, schiesse: () => spielSchritt(z, [eingabe, null]), warte: (n) => { for (let i = 0; i < n; i++) spielSchritt(z, [LEER, null]); } };
}
const puppe = (z, dx, dy = 0) => neuerGegner(z, { art: 'x', x: X + dx, y: Y + dy, radius: 20, leben: 1000, friert: true });
const weg = (g) => 1000 - g.leben;
const kiste = (dx, mehr = {}) => ({ art: 'kiste', x: X + dx, y: Y, b: 40, h: 120, hoch: true, ...mehr });

test('Strahl: 30, 22, 13, 5 % weniger Schaden und Fläche, jeder weitere 30 % mehr, Explosionen bleiben gleich', () => {
  [0.7, 0.78, 0.87, 0.95].forEach((f, i) => {
    const w = werteVon(spiel('raketenwerfer', [['strahl', STUFEN[i]]]).g);
    nah(w.schaden, 60 * f); nah(w.explosionsradius, 104 * f); nah(w.strahlbreite, 15 * f);
  });
  const w = werteVon(spiel('raketenwerfer', ['strahl', ['strahl', 'legendaer']]).g);
  nah(w.schaden, 60 * 1.25); nah(w.strahlbreite, 15 * 1.25); nah(w.explosionsradius, 104 * 0.95);
});

test('Er trifft sofort alle Gegner in der Linie, einmal mit 7 Schaden, und ist nach kurzer Zeit weg', () => {
  const { z, schiesse, warte } = spiel('standardwaffe', ['strahl']);
  const da = [120, 220, 400].map((dx) => puppe(z, dx)), daneben = puppe(z, 300, 120);
  schiesse();
  assert.deepEqual([...da, daneben].map((g) => Math.round(weg(g) * 100) / 100), [7, 7, 7, 0]);
  assert.equal(z.geschosse.length, 0);
  assert.equal(z.strahlen.length, 1);
  assert.equal(z.strahlen[0].treffer.length, 3);
  assert.deepEqual(JSON.parse(JSON.stringify(z)), z);
  warte(STRAHLDAUER);
  assert.equal(z.strahlen.length, 0);
});

test('Wände stoppen ihn, Einrichtung auch, Durchschlag geht durch 1 bis 4 Dinge', () => {
  const waende = [...leererRaum().waende, { x: X + 200, y: Y - 200, b: 40, h: 400 }];
  const wand = spiel('standardwaffe', ['strahl', ['durchschlag', 'legendaer']], { waende }), dahinter = puppe(wand.z, 300);
  wand.schiesse();
  assert.equal(weg(dahinter), 0);
  assert.ok(wand.z.strahlen[0].ende.x < X + 200);
  for (const [stufe, durch] of [[null, 0], ['haeufig', 1], ['selten', 2], ['legendaer', 4]]) {
    const einrichtung = [100, 180, 260, 340, 420].map((dx) => kiste(dx, { haelt: 'schwer' }));
    const { z, schiesse } = spiel('standardwaffe', ['strahl', ...(stufe ? [['durchschlag', stufe]] : [])], { einrichtung });
    const da = [140, 220, 300, 380, 460].map((dx) => puppe(z, dx));
    schiesse();
    assert.equal(da.filter(weg).length, durch, `${stufe}`);
    assert.equal(z.einrichtung.filter((d) => d.rest === 9).length, durch + 1, 'jedes Ding zählt einen Schuss');
  }
});

test('Rakete und Granate: eine Explosion an jedem Gegner und am Ende, die erste zählt voll, weitere 25 %', () => {
  for (const [sorte, schaden, radius] of [['raketenwerfer', 42, 72.8], ['granatwerfer', 31.5, 109.2]]) {
    const waende = [...leererRaum().waende, { x: X + 560, y: Y - 300, b: 40, h: 600 }];
    const { z, schiesse } = spiel(sorte, ['strahl'], { waende });
    const allein = puppe(z, 150), eins = puppe(z, 350), zwei = puppe(z, 390);
    schiesse();
    assert.equal(z.knalle.length, 4, sorte);
    nah(z.knalle[0].radius, radius);
    nah(weg(allein), schaden); nah(weg(eins), schaden * 1.25); nah(weg(zwei), schaden * 1.25);
    assert.equal(z.spieler[0].leben, 100);
  }
});

test('Wen die Explosion davor zerstört, der löst seine eigene trotzdem aus', () => {
  const { z, schiesse } = spiel('raketenwerfer', ['strahl']);
  const eins = puppe(z, 200), zwei = puppe(z, 250);
  eins.leben = zwei.leben = 20;
  schiesse();
  assert.equal(z.knalle.filter((k) => k.x === eins.x || k.x === zwei.x).length, 2);
});

test('Der Granatwerfer zielt mit dem Strahl nicht mehr mit dem Kreis, sondern schießt beim Drücken', () => {
  const { z, s, schiesse } = spiel('granatwerfer', ['strahl']);
  schiesse();
  assert.ok(!s.zielt.schulterL);
  assert.equal(z.strahlen.length, 1);
});

test('Streuschuss: ein Fächer aus Strahlen', () => {
  const { z, schiesse } = spiel('standardwaffe', ['strahl', 'streuschuss']);
  schiesse();
  assert.equal(z.strahlen.length, 3);
});

test('Doppelschuss: zwei Strahlen kurz nacheinander auf derselben Linie, mit Streuschuss zwei Fächer', () => {
  for (const [sorte, abstand, schaden] of [['standardwaffe', 7, 7], ['raketenwerfer', 8, 42], ['granatwerfer', 8, 31.5]]) {
    const { z, schiesse, warte } = spiel(sorte, ['strahl', 'doppelschuss']), g = puppe(z, 200);
    schiesse();
    const [erster] = z.strahlen;
    assert.equal(z.strahlen.length, 1, sorte);
    nah(weg(g), schaden * 0.75, sorte);
    warte(abstand - 1);
    assert.equal(z.strahlen.length, 1, sorte);
    warte(1);
    assert.equal(z.strahlen.length, 2, sorte);
    assert.deepEqual(z.strahlen[1].punkte[0], erster.punkte[0], sorte);
    nah(weg(g), schaden * 1.5, sorte);
  }
  const { z, schiesse, warte } = spiel('standardwaffe', ['strahl', 'doppelschuss', 'streuschuss']);
  schiesse(); warte(7);
  assert.equal(z.strahlen.length, 6);
});

test('Er biegt sich leicht zum Gegner, mit Zielsucher stark', () => {
  const trifft = (dy, ...e) => { const { z, schiesse } = spiel('standardwaffe', ['strahl', ...e]), g = puppe(z, 420, dy); schiesse(); return weg(g) > 0; };
  assert.deepEqual([trifft(40), trifft(170), trifft(170, ['zielsucher', 'legendaer'], ['zielsucher', 'legendaer'])], [true, false, true]);
});

test('Splitter, Kettenblitz, Brennen und Frost wirken an jedem getroffenen Gegner', () => {
  const { z, schiesse } = spiel('standardwaffe', ['strahl', 'splitter', 'kettenblitz', 'brennen', 'frost']);
  const da = [150, 350].map((dx) => puppe(z, dx)), neben = [150, 350].map((dx) => puppe(z, dx, 100));
  schiesse();
  assert.ok(da.every((g) => g.brennt && g.frost));
  assert.ok(neben.every((g) => weg(g) > 0), 'Blitz springt von jedem');
  assert.equal(z.geschosse.filter((g) => g.aussehen === 'splitter').length, 4);
});

test('Er bringt das Keyword Fläche mit: Größe passt dann in die Standardwaffe und macht ihn breiter', () => {
  const { z, g } = spiel('standardwaffe', []), groesse = neuerGegenstand(z, 'groesse');
  assert.ok(!passtHinein(groesse, g));
  g.erweiterungen.push(neuerGegenstand(z, 'strahl'));
  assert.ok(passtHinein(groesse, g));
  assert.ok(keywordsVon(g).includes('flaeche') && keywordzeile(g).includes('Fläche'));
  g.erweiterungen.push(groesse);
  nah(werteVon(g).strahlbreite, 9);
  g.erweiterungen.shift();
  assert.ok(!passtHinein(groesse, g));
});

test('Umbau-Menü: zeigt Schaden und Fläche vorher und nachher', () => {
  for (const sorte of ['standardwaffe', 'raketenwerfer', 'granatwerfer']) {
    const ohne = spiel(sorte, []).g, mit = spiel(sorte, ['strahl']).g, zwei = spiel(sorte, ['strahl', 'strahl']).g;
    assert.deepEqual(vergleiche(ohne, mit).map((v) => v.text), ['Schaden', 'Fläche', ...(sorte === 'standardwaffe' ? [] : ['Explosion'])]);
    assert.deepEqual(vergleiche(mit, zwei).map((v) => [v.text, v.gut]), [['Schaden', 1], ['Fläche', 1]]);
  }
});

// Fehlt hier etwas, wirkt der Strahl (oder eine andere Erweiterung) in einer neuen Waffe nicht, siehe src/waffen/LIESMICH.md
test('Alles mit dem Keyword Projektil kann Strahlen schießen, auch neue Waffen und Tools', () => {
  for (const sorte of alleSorten().filter((s) => beschreibung({ sorte: s }).art !== 'erweiterung' && beschreibung({ sorte: s }).keywords.includes('projektil'))) {
    const { z, schiesse, g } = spiel(sorte, ['strahl']);
    for (const wert of Object.keys(PROJEKTIL)) assert.ok(wert in werteVon(g), `${sorte}: ${wert} fehlt, ...PROJEKTIL in werte aufnehmen`);
    schiesse();
    assert.equal(z.strahlen.length, 1, `${sorte} schießt keinen Strahl, bitte schiesseFaecher() benutzen`);
  }
});
