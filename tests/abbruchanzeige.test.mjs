import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/roboter/index.js';
import '../src/level/index.js';
import '../src/anzeige/index.js';
import '../src/funde/index.js';
import '../src/waffen/index.js';
import { ZEILEN, tafeltext } from '../src/anzeige/abbruch/bild.js';
import { letzterRun, merkeRun } from '../src/anzeige/abbruch/letzterRun.js';
import { schliesseTafel, tafelOffen, tafelpunkte, tafelwahl } from '../src/anzeige/abbruch/tafel.js';
import { menueVon } from '../src/anzeige/menues/logik.js';
import { SEITEN } from '../src/anzeige/menues/seiten.js';
import { LEER } from '../src/kern/eingabe/format.js';
import { neuerGegenstand } from '../src/kern/gegenstaende.js';
import { beginneRun } from '../src/kern/lauf.js';
import { abbruchStand, rechneStehend } from '../src/kern/netz/abbruch.js';
import { meldeVerbinderAn, raumstand, trittRaumBei, erstelleRaum, verlasseRaum } from '../src/kern/netz/raum.js';
import { onlineStand, rechneOnline, setzeSpiel } from '../src/kern/netz/sitzung.js';
import { PIXEL } from '../src/kern/pixel/bilder.js';
import { kann, textbreite } from '../src/kern/pixel/schrift.js';
import { neuesSpiel, spielSchritt } from '../src/kern/spiel.js';
import { melde } from '../src/kern/systeme.js';
import { neuerBeobachter } from '../src/klang/beobachten.js';
import { TOENE } from '../src/klang/toene.js';

const taste = (...t) => ({ ...LEER, ...Object.fromEntries(t.map((n) => [n, true])) });
let an = null, gesucht = null;
meldeVerbinderAn({
  erstelle(m) { an = m; m.code('KWTR'); },
  trittBei(code, m) { an = m; gesucht = code; },
  bleibe() {}, brichAb() {},
});

// Ein Online-Run als Spieler 1, der andere schickt nie etwas. Das Spiel steht also, sobald die Leitung weg ist.
function imRun() {
  verlasseRaum();
  schliesseTafel();
  const z = neuesSpiel(4, 'start'), leitung = { sende() {}, schliesse() {} };
  setzeSpiel(z);
  erstelleRaum();
  an.verbunden(leitung);
  spielSchritt(z, [LEER, LEER]);
  z.beitritt = true; spielSchritt(z, [LEER, LEER]);
  beginneRun(z);
  for (let i = 0; i < 40; i++) spielSchritt(z, [LEER, LEER]);
  assert.deepEqual([z.phase, z.spieler.length], ['laeuft', 2]);
  const warte = (n, e = LEER) => { for (let i = 0; i < n; i++) if (onlineStand()) { rechneOnline(1 / 60, () => ({ eingabe: e, tastatur: false })); rechneStehend(1 / 60, () => e); } };
  const druecke = (...t) => { warte(1, taste(...t)); warte(1); };
  return { z, warte, druecke, reisse: () => leitung.beiEnde(false) };
}

test('Die Tafel geht nach 5 Sekunden auf, erst eine halbe Sekunde später zählt ein Druck', () => {
  const { z, warte, druecke, reisse } = imRun();
  reisse();
  warte(240); assert.equal(tafelOffen(abbruchStand()), false);
  druecke('waehlen');
  warte(62); assert.equal(tafelOffen(abbruchStand()), true);
  assert.deepEqual(tafelpunkte(abbruchStand()).map((p) => p.text), ['Allein weiter', 'Ins Menü', 'Kopieren']);
  druecke('waehlen');
  assert.equal(abbruchStand().zustand, 'steht', 'zu früh gedrückt');
  warte(40); druecke('waehlen');
  assert.deepEqual([abbruchStand().zustand, z.spieler.length, z.alleinGespielt], ['allein', 1, true]);
});

test('Auf der Tafel kommt man überall hin, "Ins Menü" verlässt den Run', () => {
  const { z, warte, druecke, reisse } = imRun();
  reisse(); warte(350);
  const text = () => tafelpunkte(abbruchStand())[tafelwahl()].text, geh = (t) => { druecke(t); return text(); };
  assert.equal(text(), 'Allein weiter');
  assert.equal(geh('hoch'), 'Kopieren');
  assert.equal(geh('runter'), 'Ins Menü');
  assert.equal(geh('links'), 'Allein weiter');
  assert.equal(geh('rechts'), 'Ins Menü');
  merkeRun(z);
  druecke('waehlen');
  assert.deepEqual([z.phase, raumstand().zustand, abbruchStand()], ['start', 'aus', null]);
  merkeRun(z);
  assert.equal(letzterRun(), 'KWTR', 'der andere spielt vielleicht noch');
});

test('Ein Klick wählt nur, was unter der Maus liegt', () => {
  const { warte, reisse } = imRun();
  reisse(); warte(350);
  const klick = (x, y) => { const zeiger = { x: x * PIXEL, y: y * PIXEL }; warte(1, { ...LEER, zeiger, klick: true }); warte(1, { ...LEER, zeiger }); };
  klick(5, 5);
  assert.equal(abbruchStand().zustand, 'steht');
  const [allein] = tafelpunkte(abbruchStand());
  klick(allein.x + 5, allein.y + 5);
  assert.equal(abbruchStand().zustand, 'allein');
});

test('Mit zerstörtem Roboter geht es nicht allein weiter', () => {
  const { z, warte, reisse } = imRun();
  z.spieler[0].tot = true;
  reisse(); warte(350);
  assert.deepEqual(tafelpunkte(abbruchStand()).map((p) => p.text), ['Ins Menü', 'Kopieren']);
});

test('Code kopieren steht nur im Pausemenü, solange der andere fehlt', () => {
  const { z, warte, druecke, reisse } = imRun();
  const punkte = () => SEITEN.pause.punkte(z).map((p) => p.text);
  assert.equal(punkte().length, 4);
  reisse(); warte(350); druecke('waehlen');
  assert.equal(punkte().at(-1), 'Code kopieren');
  spielSchritt(z, [taste('pause'), null]); spielSchritt(z, [LEER, null]);
  spielSchritt(z, [taste('hoch'), null]);
  assert.equal(z.menue.wahl, 4);
  an.verbunden({ sende() {}, schliesse() {} });
  assert.equal(punkte().length, 4);
  spielSchritt(z, [LEER, LEER]);
  assert.equal(menueVon(z).wahl, 3, 'die Auswahl bleibt auf einem Punkt, den es gibt');
});

test('Umbau-Menü: Verschwindet der andere, geht es zu, und der Fund liegt wieder da', () => {
  const { z, warte, druecke, reisse } = imRun();
  const [, b] = z.spieler, davor = z.funde.length;
  melde(z, 'umbauen', { spieler: b, gegenstand: neuerGegenstand(z, 'raketenwerfer'), x: b.x, y: b.y });
  assert.ok(z.umbau && z.pause);
  reisse(); warte(350); druecke('waehlen');
  assert.deepEqual([z.umbau, z.pause, z.funde.length], [null, null, davor + 1]);
});

test('Zurück zum Run: nur nach einem unterbrochenen Run, und weg, wenn es den Raum nicht mehr gibt', () => {
  const { z } = imRun();
  const punkte = () => SEITEN.online.punkte(z).map((p) => p.text);
  merkeRun(z);
  // Fenster zu und wieder auf
  verlasseRaum();
  const neu = neuesSpiel(5, 'start');
  setzeSpiel(neu); merkeRun(neu);
  assert.deepEqual(punkte(), ['Zurück zum Run', 'Erstellen', 'Beitreten']);
  SEITEN.online.punkte(neu)[0].tun(neu, {});
  assert.equal(gesucht, 'KWTR');
  merkeRun(neu); assert.equal(punkte().length, 3, 'er sucht noch');
  an.fehler('keinRaum'); merkeRun(neu);
  assert.deepEqual(punkte(), ['Erstellen', 'Beitreten']);
});

test('Ein neuer Raum und das Ende des Runs vergessen den alten Code', () => {
  for (const ende of [(z) => { z.phase = 'verloren'; }, () => { verlasseRaum(); setzeSpiel(neuesSpiel(5, 'start')); erstelleRaum(); }]) {
    const { z } = imRun();
    merkeRun(z); assert.equal(letzterRun(), 'KWTR');
    ende(z); merkeRun(z.phase === 'verloren' ? z : { phase: 'start' });
    assert.equal(letzterRun(), null);
  }
});

test('Alle Texte passen, und die Schrift kennt jedes Zeichen', () => {
  const zettel = [ZEILEN.warte, ...[true, false].flatMap((s) => [ZEILEN.zurueck(s), ZEILEN.schaue(s)])].flat();
  for (const t of zettel) assert.ok(kann(t) && textbreite(t) <= 280, t);
  for (const gegangen of [true, false]) {
    const [titel, ...zeilen] = tafeltext({ gegangen });
    assert.ok(textbreite(titel, 2) <= 320);
    for (const t of [titel, ...zeilen]) assert.ok(kann(t) && textbreite(t) <= 320, t);
  }
  for (const p of SEITEN.pause.punkte({})) assert.ok(textbreite(p.text, 2) <= p.b - 4, p.text);
});

test('Countdown: drei Pieptöne und ein höherer beim Weiterspielen, bei neuem Abbruch keiner', () => {
  const gehoert = [], b = neuerBeobachter((name) => { assert.ok(TOENE[name], name); gehoert.push(name); });
  const z = { phase: 'laeuft', countdown: 0, abwesend: null };
  b.bild(z);
  for (z.countdown = 180; z.countdown > 0; z.countdown--) b.bild(z);
  b.bild(z);
  assert.deepEqual(gehoert, ['countdown', 'countdown', 'countdown', 'countdownEnde']);
  z.countdown = 100; b.bild(z); gehoert.length = 0;
  Object.assign(z, { countdown: 0, abwesend: { platz: 1 } }); b.bild(z);
  assert.deepEqual(gehoert, []);
});
