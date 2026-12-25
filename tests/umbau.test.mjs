import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/waffen/index.js';
import '../src/roboter/index.js';
import '../src/level/index.js';
import '../src/funde/index.js';
import '../src/anzeige/index.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { melde } from '../src/kern/systeme.js';
import { leererRaum, setzeWelt } from '../src/kern/welt.js';
import { KEYWORDS, alleSorten, beschreibung, neuerGegenstand } from '../src/kern/gegenstaende.js';
import { PIXEL } from '../src/kern/pixel/bilder.js';
import { kann, textbreite } from '../src/kern/pixel/schrift.js';
import { HALTEDAUER } from '../src/anzeige/umbau/menue.js';
import { FENSTER, GEBEN_Y, PLATZ, SLOTREIHE, TASTEN_Y, WERTE, fensterX, gebenfeld, linksVon, tastenzeile } from '../src/anzeige/umbau/masse.js';
import { zeileninhalt } from '../src/anzeige/umbau/aktionen.js';
import { kannKlein, keywordzeile, kleinbreite } from '../src/anzeige/umbau/kleinschrift.js';
import { mitErweiterung, ohneErweiterung, vergleiche } from '../src/anzeige/umbau/werte.js';
import { beschreibe } from '../src/anzeige/umbau/text.js';
import { blitz, ladung } from '../src/anzeige/schulterfelder.js';

const taste = (...t) => ({ ...LEER, ...Object.fromEntries(t.map((n) => [n, true])) });
const fahr = (x, y) => ({ ...LEER, bewegen: { x, y } });
const A = taste('aufheben'), B = taste('fertig'), X = taste('ablegen'), Y = taste('geben'), L1 = taste('schulterL');

function spiel(allein = false) {
  const z = neuesSpiel(3), zweiter = allein ? null : LEER;
  setzeWelt(z, leererRaum());
  spielSchritt(z, [LEER, zweiter]);
  const [s, t] = z.spieler;
  if (t) t.x = t.altX = s.x + 400;
  const neu = (sorte, stufe, ...e) => Object.assign(neuerGegenstand(z, sorte, stufe), { erweiterungen: e });
  const schritt = (e = LEER, f = zweiter, n = 1) => { for (let i = 0; i < n; i++) spielSchritt(z, [e, f]); };
  const druecke = (e, f = zweiter) => { schritt(e, f); schritt(); };
  const finde = (g) => { melde(z, 'legeFund', { gegenstand: g, x: s.x, y: s.y }); druecke(A); return g; };
  return { z, s, t, neu, schritt, druecke, finde, auswahl: (p = 0) => [z.umbau.seiten[p].slot, z.umbau.seiten[p].stelle] };
}

test('Aufheben öffnet das Menü und hält das Spiel an, erst wenn beide fertig sind, geht es weiter', () => {
  const { z, s, neu, druecke, finde } = spiel(), g = finde(neu('raketenwerfer', 'selten'));
  assert.ok(z.pause && z.umbau);
  assert.equal(z.funde.length, 0);
  const { schritt } = z;
  druecke(A);
  assert.equal(s.slots.schulterL, g);
  assert.equal(z.schritt, schritt);
  druecke(B);
  assert.ok(z.umbau, 'Spieler 2 baut noch um');
  druecke(A); druecke(LEER, B);
  assert.ok(z.umbau, 'Spieler 1 ist wieder dabei');
  druecke(B);
  assert.equal(z.umbau, null);
  assert.equal(z.pause, null);
  assert.ok(z.schritt > schritt);
});

test('Schließen ohne Einbauen: der Fund liegt wieder an seiner Stelle. Allein reicht ein Fertig', () => {
  const { z, s, neu, druecke, finde } = spiel(true), g = finde(neu('sprint'));
  druecke(B);
  assert.equal(z.umbau, null);
  assert.deepEqual(z.funde.map((f) => [f.gegenstand, f.x, f.y]), [[g, s.x, s.y]]);
});

test('Ist der Mitspieler tot, baut nur einer um, und Geben gibt es nicht', () => {
  const { z, t, neu, druecke, finde } = spiel();
  t.tot = true;
  finde(neu('sprint'));
  assert.equal(z.umbau.seiten[1], null);
  druecke(Y);
  assert.equal(z.umbau.bei, 0);
  druecke(B);
  assert.equal(z.umbau, null);
});

test('Schulter wählen: mit der Auswahl nach rechts, ein volles Tool wird getauscht und liegt samt Erweiterungen am Boden', () => {
  const { z, s, neu, druecke, finde, auswahl } = spiel();
  const alt = neu('granatwerfer', 'haeufig', neu('brennen')), links = neu('sprint');
  Object.assign(s.slots, { schulterL: links, schulterR: alt });
  const g = finde(neu('raketenwerfer', 'legendaer'));
  assert.deepEqual(auswahl(), ['schulterL', -1]);
  druecke(fahr(0, 1));
  assert.deepEqual(auswahl(), ['schulterR', -1]);
  druecke(A);
  assert.deepEqual([s.slots.schulterL, s.slots.schulterR], [links, g]);
  assert.deepEqual(z.funde.map((f) => f.gegenstand), [alt]);
  assert.equal(alt.erweiterungen.length, 1);
});

test('Erweiterung: freier Platz sofort, ersetzen nur mit Halten', () => {
  const { z, s, neu, schritt, druecke, finde, auswahl } = spiel(), waffe = s.slots.standardwaffe;
  waffe.erweiterungen = [neu('schnellfeuer'), neu('durchschlag')];
  const e = finde(neu('mehrSchaden'));
  assert.deepEqual(auswahl(), ['standardwaffe', 2]);
  druecke(A);
  assert.equal(waffe.erweiterungen[2], e);
  druecke(B, B);
  const f = finde(neu('doppelschuss'));
  assert.deepEqual(auswahl(), ['standardwaffe', 0]);
  schritt(A, LEER, HALTEDAUER); schritt();
  assert.notEqual(waffe.erweiterungen[0], f, 'zu früh losgelassen');
  schritt(A, LEER, HALTEDAUER + 1);
  assert.equal(waffe.erweiterungen[0], f);
  assert.equal(waffe.erweiterungen.length, 3);
  assert.equal(z.umbau.fund, null);
});

test('Zweiter Sniper: trotz freiem Platz nur gegen den ersten tauschbar', () => {
  const { z, s, neu, schritt, druecke, finde, auswahl } = spiel(), waffe = s.slots.standardwaffe;
  const [schnell, alt] = waffe.erweiterungen = [neu('schnellfeuer'), neu('sniper')], e = finde(neu('sniper', 'selten'));
  assert.deepEqual(auswahl(), ['standardwaffe', 1], 'gleich beim alten');
  for (const [dahin, stelle] of [[-1, 0], [-1, -1]]) {
    druecke(fahr(dahin, 0));
    assert.deepEqual(auswahl(), ['standardwaffe', stelle]);
    const { titel, text } = beschreibe(z, z.umbau.seiten[0]);
    for (const t of [titel, ...text]) assert.ok(kann(t) && textbreite(t) <= WERTE.b - 10, t);
    assert.equal(text[0], 'Sniper steckt schon');
    schritt(A, LEER, HALTEDAUER + 1); schritt();
    assert.deepEqual(waffe.erweiterungen, [schnell, alt]);
  }
  for (let i = 0; i < 4; i++) druecke(fahr(1, 0));
  assert.deepEqual(auswahl(), ['standardwaffe', 1], 'der freie Platz ist nicht wählbar');
  schritt(A, LEER, HALTEDAUER + 1);
  assert.deepEqual(waffe.erweiterungen, [schnell, e]);
});

test('Zweiter Sniper: Vorschlag ist ein Tool, in dem noch keiner steckt', () => {
  const { s, neu, finde, auswahl } = spiel();
  s.slots.standardwaffe.erweiterungen = [neu('sniper')];
  s.slots.schulterL = neu('raketenwerfer');
  finde(neu('sniper'));
  assert.deepEqual(auswahl(), ['schulterL', 0]);
});

test('Ausbauen mit Halten, dann rückt die Auswahl zurecht. Weiter halten baut nicht noch eine aus', () => {
  const { z, s, neu, schritt, druecke, finde, auswahl } = spiel(), waffe = s.slots.standardwaffe;
  waffe.erweiterungen = [neu('schnellfeuer'), neu('durchschlag')];
  finde(neu('panzerung'));
  druecke(fahr(0, -1)); druecke(fahr(0, -1)); druecke(fahr(0, -1));
  druecke(fahr(1, 0)); druecke(fahr(1, 0)); druecke(fahr(1, 0));
  assert.deepEqual(auswahl(), ['standardwaffe', 1]);
  schritt(X, LEER, HALTEDAUER * 4);
  assert.deepEqual(waffe.erweiterungen.map((g) => g.sorte), ['schnellfeuer']);
  assert.deepEqual(auswahl(), ['standardwaffe', 0]);
  druecke(fahr(-1, 0)); druecke(X);
  assert.equal(s.slots.standardwaffe, waffe, 'die Standardwaffe bleibt');
  assert.equal(z.funde.length, 0);
});

test('Der Mitspieler baut gleichzeitig um: ablegen und umstecken', () => {
  const { z, t, neu, druecke, finde } = spiel(), a = neu('sprint'), b = neu('reparatur');
  Object.assign(t.slots, { schulterL: a, ruecken: b });
  finde(neu('raketenwerfer'));
  druecke(LEER, L1);
  assert.deepEqual([t.slots.schulterL, t.slots.schulterR], [null, a]);
  for (let i = 0; i < 3; i++) druecke(LEER, fahr(0, 1));
  druecke(LEER, X);
  assert.equal(t.slots.ruecken, null);
  assert.deepEqual(z.funde.map((f) => f.gegenstand), [b]);
  druecke(LEER, A);
  assert.equal(z.umbau.bei, 0, 'ohne Fund baut er nichts ein');
});

test('Geben: der Mitspieler ist wieder dran, kann einbauen oder zurückgeben', () => {
  const { z, t, neu, druecke, finde, auswahl } = spiel();
  t.slots.ruecken = neu('panzerung');
  const g = finde(neu('verstaerkung'));                 // passt bei Spieler 1 nirgends
  druecke(LEER, B);
  druecke(A);
  assert.ok(z.umbau.fund);
  druecke(Y);
  assert.deepEqual([z.umbau.bei, z.umbau.seiten[1].fertig], [1, false]);
  assert.deepEqual(auswahl(1), ['ruecken', 0]);
  druecke(LEER, Y);
  assert.equal(z.umbau.bei, 0);
  druecke(Y); druecke(LEER, A);
  assert.deepEqual(t.slots.ruecken.erweiterungen, [g]);
});

test('Maus: Zeiger wählt aus, Klick baut ein, die Tasten unten und Geben lassen sich anklicken', () => {
  const { z, s, neu, schritt, druecke, finde, auswahl } = spiel();
  s.slots.schulterL = neu('raketenwerfer', 'selten');
  finde(neu('mehrSchaden'));
  const bei = (x, y, ...t) => ({ ...taste(...t), zeiger: { x: Math.round((linksVon(z, 0) + x) * PIXEL), y: Math.round(y * PIXEL) } });
  const fenster = (slot, dx, dy) => [fensterX(0) + dx, FENSTER.y + SLOTREIHE.indexOf(slot) * FENSTER.abstand + dy];
  schritt(bei(5, 5)); schritt(bei(...fenster('schulterL', PLATZ.x + 45, PLATZ.y + 5)));
  assert.deepEqual(auswahl(), ['schulterL', 0], 'der dritte Platz ist gemeint, der erste ist der nächste freie');
  schritt(bei(...fenster('schulterL', PLATZ.x + 45, PLATZ.y + 5), 'klick'));
  assert.equal(s.slots.schulterL.erweiterungen.length, 1);
  const breite = (t) => ({ fertig: 37, geben: 13 }[t] ?? 13);
  schritt(bei(5, 5));
  const fertig = tastenzeile(zeileninhalt(z, z.umbau.seiten[0], breite), breite).find((e) => e.aktion === 'fertig');
  schritt(bei(fertig.x + 5, TASTEN_Y, 'klick'));
  assert.ok(z.umbau.seiten[0].fertig);
  druecke(LEER, B);
  assert.equal(z.umbau, null);
  finde(neu('sprint'));
  schritt(bei(gebenfeld(breite).x + 5, GEBEN_Y, 'klick'));
  assert.equal(z.umbau.bei, 1);
});

test('Maus halten: rechts ausbauen, wegziehen bricht ab', () => {
  const { z, s, neu, schritt, finde } = spiel(), waffe = s.slots.standardwaffe;
  waffe.erweiterungen = [neu('schnellfeuer')];
  finde(neu('sprint'));
  const x = linksVon(z, 0) + fensterX(0) + PLATZ.x + 5;
  const rechts = (y) => ({ ...taste('rechtsklick'), zeiger: { x: Math.round(x * PIXEL), y: Math.round(y * PIXEL) } });
  const drauf = FENSTER.y + PLATZ.y + 5;
  schritt(rechts(drauf), LEER, 20); schritt(rechts(drauf + FENSTER.abstand), LEER, 40); schritt();
  assert.equal(waffe.erweiterungen.length, 1);
  schritt(rechts(drauf), LEER, HALTEDAUER + 1);
  assert.equal(waffe.erweiterungen.length, 0);
});

test('Werte vorher und nachher: besser, schlechter und leerer Slot', () => {
  const { s, neu } = spiel(), waffe = s.slots.standardwaffe, rakete = neu('raketenwerfer');
  assert.deepEqual(vergleiche(waffe, mitErweiterung(waffe, neu('mehrSchaden'))), [{ text: 'Schaden', vorher: '10', nachher: '14', gut: 1 }]);
  const feuer = neu('raketenwerfer', 'haeufig', neu('brennen'));
  assert.deepEqual(vergleiche(feuer, mitErweiterung(feuer, neu('brennen'))), [{ text: 'Brennen', vorher: '60 %', nachher: '120 %', gut: 1 }]);
  const schnell = neu('raketenwerfer', 'haeufig', neu('schnellfeuer'));
  assert.deepEqual(vergleiche(schnell, ohneErweiterung(schnell, 0)), [{ text: 'Ladezeit', vorher: '2,9 s', nachher: '4 s', gut: -1 }]);
  assert.equal(vergleiche(null, rakete)[0].vorher, '-');
  assert.deepEqual(waffe.erweiterungen, []);
  for (const e of alleSorten('erweiterung')) {
    for (const g of [...alleSorten('schulter'), ...alleSorten('ruecken'), 'standardwaffe']) {
      if (!beschreibung({ sorte: e }).keywords.some((k) => beschreibung({ sorte: g }).keywords.includes(k))) continue;
      assert.ok(vergleiche(neu(g), mitErweiterung(neu(g), neu(e))).length, `${e} in ${g} ändert sichtbar nichts`);
    }
  }
});

test('Alle Texte passen ins Menü, und die Schriften kennen jedes Zeichen', () => {
  const { z, neu, schritt, finde } = spiel(), breite = (t) => (t === 'fertig' ? 37 : 19);
  for (const k of Object.values(KEYWORDS)) assert.ok(kannKlein(k), k);
  const sorten = [...alleSorten('schulter'), ...alleSorten('ruecken'), ...alleSorten('erweiterung')];
  for (const sorte of sorten) {
    const zeile = keywordzeile({ sorte });
    assert.ok(kleinbreite(zeile) <= 189, `${zeile} ist ${kleinbreite(zeile)} breit`);
  }
  finde(neu('sprint'));
  const seite = z.umbau.seiten[0], [s] = z.spieler;
  for (const fund of sorten) for (const l of [null, ...alleSorten('schulter')]) for (const r of [null, ...alleSorten('ruecken')]) {
    z.umbau.fund.gegenstand = neu(fund);
    s.slots.schulterL = l && neu(l, 'haeufig', neu('verstaerkung'));
    s.slots.ruecken = r && neu(r, 'haeufig', neu('verstaerkung'));
    for (const slot of SLOTREIHE) for (const stelle of [-1, 0, 1]) {
      if (stelle >= 0 && !s.slots[slot]) continue;
      Object.assign(seite, { slot, stelle });
      const { titel, text = [], werte = [] } = beschreibe(z, seite);
      for (const t of [titel, ...text]) assert.ok(kann(t) && textbreite(t) <= WERTE.b - 10, t);
      for (const w of werte) {
        assert.ok(kann(w.text + w.vorher + w.nachher));
        assert.ok(textbreite(w.text) + textbreite(w.vorher) <= 157 && textbreite(w.nachher) <= 42, JSON.stringify(w));
      }
      const zeile = tastenzeile(zeileninhalt(z, seite, breite), breite);
      assert.ok(zeile.some((e) => e.aktion === 'fertig') && zeile[0].x >= 6, JSON.stringify(zeile));
    }
  }
  schritt();
});

test('Schulterfeld: lädt von 0 bis 1 und blitzt danach kurz', () => {
  const z = { schritt: 100 };
  assert.deepEqual([ladung(z, {}), blitz(z, {})], [1, 0]);
  assert.equal(ladung(z, { benutztAm: 100, bereitAb: 200 }), 0);
  assert.equal(ladung(z, { benutztAm: 50, bereitAb: 150 }), 0.5);
  assert.deepEqual([ladung(z, { benutztAm: 0, bereitAb: 100 }), blitz(z, { benutztAm: 0, bereitAb: 100 })], [1, 1]);
  assert.equal(blitz(z, { benutztAm: 0, bereitAb: 80 }), 0);
});

test('Der Spielstand bleibt mitten im Umbau reines JSON', () => {
  const { z, s, neu, schritt, finde } = spiel();
  s.slots.standardwaffe.erweiterungen = [1, 2, 3].map(() => neu('durchschlag'));
  finde(neu('mehrSchaden'));
  schritt(A, fahr(1, 0), 5);
  assert.ok(z.umbau.seiten[0].haelt);
  assert.deepEqual(JSON.parse(JSON.stringify(z)), z);
});
